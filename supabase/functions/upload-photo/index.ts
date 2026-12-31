const cloudinaryFolder = "feliz-2027-album";
const maxBatchSize = 5 * 1024 * 1024;
const maxFilesPerRequest = 600;
const extensions: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif"
};
const likelihoodRank: Record<string, number> = {
  UNKNOWN: 0,
  VERY_UNLIKELY: 1,
  UNLIKELY: 2,
  POSSIBLE: 3,
  LIKELY: 4,
  VERY_LIKELY: 5
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function corsHeaders(origin: string) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Headers": "authorization, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin"
  };
}

function jsonResponse(body: Record<string, unknown>, status: number, origin: string) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(origin), "Content-Type": "application/json" }
  });
}

function startsWithAscii(bytes: Uint8Array, offset: number, text: string) {
  return [...text].every((character, index) => bytes[offset + index] === character.charCodeAt(0));
}

function imageSignatureMatches(file: File, bytes: Uint8Array) {
  switch (file.type) {
    case "image/jpeg":
      return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    case "image/png":
      return bytes.length >= 8
        && bytes[0] === 0x89
        && startsWithAscii(bytes, 1, "PNG\r\n\x1a\n");
    case "image/webp":
      return bytes.length >= 12
        && startsWithAscii(bytes, 0, "RIFF")
        && startsWithAscii(bytes, 8, "WEBP");
    case "image/gif":
      return bytes.length >= 6
        && (startsWithAscii(bytes, 0, "GIF87a") || startsWithAscii(bytes, 0, "GIF89a"));
    default:
      return false;
  }
}

function encodeBase64(bytes: Uint8Array) {
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return btoa(binary);
}

async function mapConcurrently<T, R>(
  items: T[],
  concurrency: number,
  mapper: (item: T, index: number) => Promise<R>
) {
  const results = new Array<R>(items.length);
  let nextIndex = 0;
  const worker = async () => {
    while (nextIndex < items.length) {
      const index = nextIndex++;
      results[index] = await mapper(items[index], index);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker));
  return results;
}

async function firmarParametrosCloudinary(params: Record<string, string>, apiSecret: string) {
  const canonicalParams = Object.entries(params)
    .sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0)
    .map(([key, value]) => `${key}=${value}`)
    .join("&");
  const digest = await crypto.subtle.digest(
    "SHA-1",
    new TextEncoder().encode(`${canonicalParams}${apiSecret}`)
  );
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function subirACloudinary(
  file: File,
  cloudName: string,
  apiKey: string,
  apiSecret: string
) {
  const publicId = `${cloudinaryFolder}/${crypto.randomUUID()}`;
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signature = await firmarParametrosCloudinary({ public_id: publicId, timestamp }, apiSecret);
  const formData = new FormData();
  formData.append("file", file, file.name);
  formData.append("api_key", apiKey);
  formData.append("public_id", publicId);
  formData.append("timestamp", timestamp);
  formData.append("signature", signature);

  const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`, {
    method: "POST",
    body: formData
  });
  let result: unknown;
  try {
    result = await response.json();
  } catch (error) {
    throw new Error("Cloudinary devolvió una respuesta inválida.");
  }

  if (
    !response.ok
    || !isRecord(result)
    || typeof result.public_id !== "string"
    || typeof result.secure_url !== "string"
  ) {
    throw new Error(`Cloudinary no pudo guardar una foto (HTTP ${response.status}).`);
  }

  const secureUrl = new URL(result.secure_url);
  if (secureUrl.protocol !== "https:" || secureUrl.hostname !== "res.cloudinary.com") {
    throw new Error("Cloudinary devolvió una dirección de foto inválida.");
  }
  return { publicId: result.public_id, url: secureUrl.toString() };
}

async function eliminarDeCloudinary(
  publicId: string,
  cloudName: string,
  apiKey: string,
  apiSecret: string
) {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signature = await firmarParametrosCloudinary({ public_id: publicId, timestamp }, apiSecret);
  const formData = new FormData();
  formData.append("public_id", publicId);
  formData.append("api_key", apiKey);
  formData.append("timestamp", timestamp);
  formData.append("signature", signature);

  const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/destroy`, {
    method: "POST",
    body: formData
  });
  if (!response.ok) {
    throw new Error(`Cloudinary no pudo limpiar una carga parcial (HTTP ${response.status}).`);
  }
  const result: unknown = await response.json();
  if (!isRecord(result) || result.result !== "ok") {
    throw new Error("Cloudinary no confirmó la limpieza de una carga parcial.");
  }
}

async function verifyTurnstile(token: string, secret: string) {
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ secret, response: token })
  });
  if (!response.ok) {
    return null;
  }
  return await response.json();
}

async function passesSafeSearch(bytes: Uint8Array, apiKey: string) {
  const endpoint = new URL("https://vision.googleapis.com/v1/images:annotate");
  endpoint.searchParams.set("key", apiKey);
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      requests: [{
        image: { content: encodeBase64(bytes) },
        features: [{ type: "SAFE_SEARCH_DETECTION" }]
      }]
    })
  });
  if (!response.ok) {
    throw new Error(`SafeSearch respondió con HTTP ${response.status}.`);
  }

  const result = await response.json();
  const annotation = result.responses?.[0]?.safeSearchAnnotation;
  if (!annotation || result.responses?.[0]?.error) {
    throw new Error("SafeSearch no pudo analizar una de las fotos.");
  }

  return likelihoodRank[annotation.adult] < likelihoodRank.POSSIBLE
    && likelihoodRank[annotation.racy] < likelihoodRank.LIKELY;
}

Deno.serve(async (request) => {
  const expectedHostname = Deno.env.get("TURNSTILE_HOSTNAME")?.toLowerCase() || "";
  const origin = request.headers.get("origin") || "";
  let originHostname = "";
  try {
    originHostname = new URL(origin).hostname.toLowerCase();
  } catch (error) {
    return jsonResponse({ error: "Origen no permitido." }, 403, "");
  }

  if (!expectedHostname || originHostname !== expectedHostname) {
    return jsonResponse({ error: "Origen no permitido." }, 403, "");
  }

  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders(origin) });
  }
  if (request.method !== "POST") {
    return jsonResponse({ error: "Método no permitido." }, 405, origin);
  }

  const cloudinaryCloudName = Deno.env.get("CLOUDINARY_CLOUD_NAME");
  const cloudinaryApiKey = Deno.env.get("CLOUDINARY_API_KEY");
  const cloudinaryApiSecret = Deno.env.get("CLOUDINARY_API_SECRET");
  const turnstileSecret = Deno.env.get("TURNSTILE_SECRET_KEY");
  const visionApiKey = Deno.env.get("GOOGLE_VISION_API_KEY");
  if (!cloudinaryCloudName || !cloudinaryApiKey || !cloudinaryApiSecret || !turnstileSecret || !visionApiKey) {
    return jsonResponse({ error: "Faltan las credenciales de Cloudinary o de la revisión segura." }, 500, origin);
  }

  try {
    const formData = await request.formData();
    const token = formData.get("turnstileToken");
    const entries = formData.getAll("images");
    if (typeof token !== "string" || entries.length === 0 || entries.length > maxFilesPerRequest) {
      return jsonResponse({ error: "Selecciona entre 1 y 600 fotos." }, 400, origin);
    }

    const files = entries.filter((entry): entry is File => entry instanceof File);
    if (files.length !== entries.length) {
      return jsonResponse({ error: "La solicitud contiene un archivo inválido." }, 400, origin);
    }
    const totalSize = files.reduce((sum, file) => sum + file.size, 0);
    if (totalSize > maxBatchSize) {
      return jsonResponse({ error: "El máximo es 5 MB por envío." }, 413, origin);
    }

    const verification = await verifyTurnstile(token, turnstileSecret);
    if (
      !verification?.success
      || verification.hostname?.toLowerCase() !== expectedHostname
      || verification.action !== "upload_photo"
    ) {
      return jsonResponse({ error: "No se pudo verificar que la carga venga de la página." }, 403, origin);
    }

    const reviewedFiles: Array<{ file: File; bytes: Uint8Array }> = [];
    for (const file of files) {
      if (!Object.prototype.hasOwnProperty.call(extensions, file.type) || file.size === 0) {
        return jsonResponse({ error: "Solo se aceptan imágenes JPG, PNG, WebP o GIF." }, 415, origin);
      }
      if (file.size > maxBatchSize) {
        return jsonResponse({ error: "Cada foto debe pesar como máximo 5 MB." }, 413, origin);
      }

      const bytes = new Uint8Array(await file.arrayBuffer());
      if (!imageSignatureMatches(file, bytes)) {
        return jsonResponse({ error: "El archivo no coincide con su formato de imagen." }, 415, origin);
      }
      reviewedFiles.push({ file, bytes });
    }

    const safetyResults = await mapConcurrently(reviewedFiles, 8, ({ bytes }) =>
      passesSafeSearch(bytes, visionApiKey)
    );
    if (safetyResults.some((passed) => !passed)) {
      return jsonResponse({ error: "El filtro rechazó una foto por contenido adulto o sugerente." }, 422, origin);
    }

    const uploadedPublicIds: string[] = [];
    const uploadResults = await mapConcurrently(reviewedFiles, 8, async ({ file }) => {
      try {
        const uploaded = await subirACloudinary(
          file,
          cloudinaryCloudName,
          cloudinaryApiKey,
          cloudinaryApiSecret
        );
        return { uploaded };
      } catch (error) {
        return { error };
      }
    });
    const uploadedAssets = uploadResults.flatMap((result) => {
      if (!("uploaded" in result)) {
        return [];
      }
      uploadedPublicIds.push(result.uploaded.publicId);
      return [result.uploaded];
    });
    const uploadFailure = uploadResults.find((result) => "error" in result);
    if (uploadFailure && "error" in uploadFailure) {
      for (const publicId of uploadedPublicIds) {
        try {
          await eliminarDeCloudinary(
            publicId,
            cloudinaryCloudName,
            cloudinaryApiKey,
            cloudinaryApiSecret
          );
        } catch (cleanupError) {
          console.error(
            "Could not clean up partial photo upload:",
            cleanupError instanceof Error ? cleanupError.message : String(cleanupError)
          );
        }
      }
      const error = uploadFailure.error;
      console.error("Cloudinary photo upload failed:", error instanceof Error ? error.message : String(error));
      return jsonResponse({ error: "No se pudieron guardar las fotos aprobadas en Cloudinary." }, 502, origin);
    }

    const urls = uploadedAssets.map((asset) => asset.url);
    return jsonResponse({ urls }, 200, origin);
  } catch (error) {
    console.error("Photo upload failed:", error instanceof Error ? error.message : String(error));
    return jsonResponse({ error: "Falló la revisión o la carga de fotos. Inténtalo de nuevo." }, 500, origin);
  }
});
