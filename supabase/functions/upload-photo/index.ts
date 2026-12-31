import { createClient } from "npm:@supabase/supabase-js@2";

const bucket = "feliz-2027-album";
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

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const turnstileSecret = Deno.env.get("TURNSTILE_SECRET_KEY");
  const visionApiKey = Deno.env.get("GOOGLE_VISION_API_KEY");
  if (!supabaseUrl || !serviceRoleKey || !turnstileSecret || !visionApiKey) {
    return jsonResponse({ error: "Falta configurar la revisión segura de fotos." }, 500, origin);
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
      if (!(await passesSafeSearch(bytes, visionApiKey))) {
        return jsonResponse({ error: "El filtro rechazó una foto por contenido adulto o sugerente." }, 422, origin);
      }
      reviewedFiles.push({ file, bytes });
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const uploadedPaths: string[] = [];
    const urls: string[] = [];
    for (const { file } of reviewedFiles) {
      const path = `album/${crypto.randomUUID()}.${extensions[file.type]}`;
      const { error } = await supabase.storage.from(bucket).upload(path, file, {
        cacheControl: "3600",
        contentType: file.type,
        upsert: false
      });
      if (error) {
        if (uploadedPaths.length > 0) {
          const { error: cleanupError } = await supabase.storage.from(bucket).remove(uploadedPaths);
          if (cleanupError) {
            console.error("Could not clean up partial photo upload:", cleanupError.message);
          }
        }
        return jsonResponse({ error: "No se pudieron guardar las fotos aprobadas." }, 502, origin);
      }

      uploadedPaths.push(path);
      urls.push(supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl);
    }

    return jsonResponse({ urls }, 200, origin);
  } catch (error) {
    console.error("Photo upload failed:", error instanceof Error ? error.message : String(error));
    return jsonResponse({ error: "Falló la revisión o la carga de fotos. Inténtalo de nuevo." }, 500, origin);
  }
});
