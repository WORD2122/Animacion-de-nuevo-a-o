// 1. Personalizar el nombre automáticamente desde la URL (?nombre=Marta)
const params = new URLSearchParams(window.location.search);
const nombre = params.get("nombre");
const mensajeCompartido = params.get("mensaje");
const animacionCompartida = params.get("anim");
const nameEl = document.getElementById("person-name");

if (nombre && nameEl) {
  nameEl.textContent = nombre;
}

// 2. Generar estrellas suaves en el fondo
const starsContainer = document.getElementById("stars-container");
if (starsContainer) {
  for (let i = 0; i < 30; i++) {
    const star = document.createElement("div");
    star.className = "star absolute rounded-full bg-[#FAF9F6]";
    const size = Math.random() * 2.5 + 1;
    star.style.width = `${size}px`;
    star.style.height = `${size}px`;
    star.style.top = `${Math.random() * 100}%`;
    star.style.left = `${Math.random() * 100}%`;
    star.style.animationDelay = `${Math.random() * 3}s`;
    starsContainer.appendChild(star);
  }
}

// 3. Línea de tiempo de animación con GSAP
const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

tl.to("#intro-text", { opacity: 1, y: -5, duration: 1 })
  .to("#year-old", { opacity: 1, duration: 0.8 }, "-=0.4")
  .to("#spark", { opacity: 1, scale: 1.4, duration: 0.4 })
  .to("#light-line", { width: "260px", duration: 1.2, ease: "power2.inOut" }, "-=0.2")
  .to("#spark", { opacity: 0, scale: 0.2, duration: 0.5 }, "-=0.2")
  .to("#year-old", { opacity: 0.2, scale: 0.8, filter: "blur(3px)", duration: 0.8 }, "-=0.5")
  .fromTo("#year-new", {
    opacity: 0,
    y: 35,
    scale: 0.45,
    rotationY: -100,
    transformPerspective: 900
  }, {
    opacity: 1,
    y: -8,
    scale: 1,
    rotationY: 0,
    duration: 1.4,
    ease: "back.out(1.7)"
  }, "-=0.6")
  .fromTo("#stars-container .star", { opacity: 0, scale: 0 }, {
    opacity: 0.8,
    scale: 1,
    duration: 0.7,
    stagger: 0.025
  }, "-=1")
  .to("#footer-block", { opacity: 1, y: -4, duration: 0.9 }, "-=0.3")
  .fromTo("#recipient-section, #message-section", { opacity: 0, y: 24 }, {
    opacity: 1,
    y: 0,
    duration: 0.7,
    stagger: 0.18
  }, "-=0.2");

// 4. Botón para repetir la animación
document.getElementById("replay-btn").addEventListener("click", () => {
  tl.restart();
  animarVistaPrevia();
});

// 5. Tus contactos (puedes añadir todos los que quieras)
const misContactos = [
  { nombre: "Marta", grupo: "amigos" },
  { nombre: "Carlos", grupo: "familia" },
  { nombre: "Elena", grupo: "companeros" }
];

// Mensajes según el grupo
const plantillas = {
  familia: (n) => `¡Feliz 2027, ${n}! Gracias por otro año juntos. Te preparé este pequeño detalle:`,
  amigos: (n) => `¡Feliz Año Nuevo, ${n}! Gracias por las risas de este año. Mira esto que te hice:`,
  companeros: (n) => `¡Feliz 2027, ${n}! Gracias por el apoyo este año. Te dejo este saludo animado:`
};

// Llenar las sugerencias del buscador con tu lista
const datalist = document.getElementById("contacts-list");
const contactInput = document.getElementById("contact-input");
const groupSelect = document.getElementById("group-select");
const messageInput = document.getElementById("message-input");
const messageError = document.getElementById("message-error");
const personalMessage = document.getElementById("personal-message");
const linkPreview = document.getElementById("link-preview");
const animationSelect = document.getElementById("animation-select");
const albumInput = document.getElementById("album-input");
const albumError = document.getElementById("album-error");
const albumDisplay = document.getElementById("album-display");
const photoGallery = document.getElementById("photo-gallery");
const loadAlbumButton = document.getElementById("load-album-btn");
const galleryTransitionButton = document.getElementById("gallery-transition-btn");
const photoUploadInput = document.getElementById("photo-upload");
const uploadPhotosButton = document.getElementById("upload-photos-btn");
const uploadConfigMessage = document.getElementById("upload-config-message");
const uploadStatus = document.getElementById("upload-status");
const turnstileContainer = document.getElementById("turnstile-container");
const supabaseConfig = window.SUPABASE_CONFIG || {};
const supabaseBucket = (supabaseConfig.bucket || "feliz-2027-album").trim();
const turnstileSiteKey = typeof supabaseConfig.turnstileSiteKey === "string"
  ? supabaseConfig.turnstileSiteKey.trim()
  : "";
const maxAlbumLinks = 600;
const maxUploadPhotos = 600;
const maxUploadSize = 5 * 1024 * 1024;
const fileExtensions = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif"
};
let supabaseProjectUrl = "";
let supabaseConfigured = false;
let turnstileToken = "";
let turnstileWidgetId = null;

try {
  const configuredUrl = new URL(supabaseConfig.url);
  if (
    configuredUrl.protocol === "https:"
    && typeof supabaseConfig.anonKey === "string"
    && supabaseConfig.anonKey.trim()
    && supabaseBucket
    && turnstileSiteKey
  ) {
    supabaseProjectUrl = configuredUrl.origin;
    supabaseConfigured = true;
  }
} catch (error) {
  supabaseConfigured = false;
}

uploadPhotosButton.disabled = true;
uploadConfigMessage.classList.toggle("hidden", supabaseConfigured);

if (Array.from(animationSelect.options).some((option) => option.value === animacionCompartida)) {
  animationSelect.value = animacionCompartida;
}

misContactos.forEach((c) => {
  const option = document.createElement("option");
  option.value = c.nombre;
  datalist.appendChild(option);
});

if (nombre) {
  contactInput.value = nombre;
}

const fotosCompartidas = params.getAll("foto");
albumInput.value = (fotosCompartidas.length > 0 ? fotosCompartidas : [params.get("album") || ""])
  .filter(Boolean)
  .join("\n");
const contactoInicial = misContactos.find(
  (contacto) => contacto.nombre.toLowerCase() === contactInput.value.trim().toLowerCase()
);
if (contactoInicial) {
  groupSelect.value = contactoInicial.grupo;
}

const grupoCompartido = params.get("grupo");
if (Object.prototype.hasOwnProperty.call(plantillas, grupoCompartido)) {
  groupSelect.value = grupoCompartido;
}

let mensajePersonalizado = mensajeCompartido !== null
  && mensajeCompartido !== plantillas[groupSelect.value](contactInput.value.trim() || "amigo/a");
if (mensajeCompartido !== null) {
  messageInput.value = mensajeCompartido;
}

function obtenerEnlacesAlbum() {
  const enlaces = albumInput.value.split(/\r?\n/).map((enlace) => enlace.trim()).filter(Boolean);
  if (enlaces.length === 0) {
    albumError.classList.add("hidden");
    return [];
  }
  if (enlaces.length > maxAlbumLinks) {
    albumError.classList.remove("hidden");
    return null;
  }

  const enlacesValidos = [];
  for (const enlace of enlaces) {
    if (enlace.length > 300) {
      albumError.classList.remove("hidden");
      return null;
    }

    try {
      const url = new URL(enlace);
      if (url.protocol !== "https:" || !url.hostname) {
        throw new Error("El enlace debe usar HTTPS");
      }
      enlacesValidos.push(url.toString());
    } catch (error) {
      albumError.classList.remove("hidden");
      return null;
    }
  }

  albumError.classList.add("hidden");
  return [...new Set(enlacesValidos)];
}

function construirEnlace(persona, enlacesAlbum, mensaje, grupo, animacion) {
  const url = new URL(window.location.href);
  url.search = "";
  url.hash = "";
  url.searchParams.set("nombre", persona);
  enlacesAlbum.forEach((enlace) => url.searchParams.append("foto", enlace));
  if (mensaje) {
    url.searchParams.set("mensaje", mensaje);
  }
  url.searchParams.set("grupo", grupo);
  url.searchParams.set("anim", animacion);
  return url.toString();
}

function actualizarVistaPrevia() {
  const persona = contactInput.value.trim() || "amigo/a";
  if (!mensajePersonalizado) {
    messageInput.value = plantillas[groupSelect.value](persona);
  }
  const mensaje = messageInput.value.trim();
  const enlacesAlbum = obtenerEnlacesAlbum();
  const enlace = construirEnlace(
    persona,
    enlacesAlbum || [],
    mensaje,
    groupSelect.value,
    animationSelect.value
  );

  nameEl.textContent = persona;
  if (mensajeCompartido !== null || mensajePersonalizado) {
    personalMessage.textContent = mensaje;
  }
  linkPreview.href = enlace;
  linkPreview.textContent = `Ver felicitación para ${persona}`;
}

function crearTarjetaAlbum(enlace, index) {
  const tarjeta = document.createElement("article");
  tarjeta.className = "album-card overflow-hidden rounded-xl border border-[#F4D35E]/20 bg-white/5";
  tarjeta.setAttribute("role", "listitem");

  const enlaceVisual = document.createElement("a");
  enlaceVisual.href = enlace;
  enlaceVisual.target = "_blank";
  enlaceVisual.rel = "noopener noreferrer";
  enlaceVisual.className = "block";

  const visual = document.createElement("div");
  visual.className = "album-visual relative aspect-[4/3] overflow-hidden bg-[#0B132B]";

  const imagen = document.createElement("img");
  imagen.src = enlace;
  imagen.alt = `Recuerdo ${index + 1} de 2026`;
  imagen.loading = "lazy";
  imagen.decoding = "async";
  imagen.className = "h-full w-full object-cover";
  imagen.addEventListener("error", () => {
    visual.replaceChildren();
    const fallback = document.createElement("span");
    fallback.className = "flex h-full min-h-24 items-center justify-center px-3 text-center text-xs text-[#F4D35E]";
    fallback.textContent = `Abrir enlace ${new URL(enlace).hostname}`;
    visual.appendChild(fallback);
  }, { once: true });
  visual.appendChild(imagen);
  enlaceVisual.appendChild(visual);
  tarjeta.appendChild(enlaceVisual);

  const pie = document.createElement("p");
  pie.className = "album-caption px-2 py-2 text-xs text-[#FAF9F6]/80";
  pie.textContent = `Recuerdo ${index + 1} · 2026`;
  tarjeta.appendChild(pie);
  return tarjeta;
}

function cargarAlbum(enlaces) {
  photoGallery.replaceChildren();
  albumDisplay.classList.toggle("hidden", enlaces.length === 0);
  if (enlaces.length === 0) {
    return;
  }

  galleryTransitionButton.dataset.mode = "2026";
  galleryTransitionButton.textContent = "Dar paso a 2027 ✨";
  enlaces.forEach((enlace, index) => {
    photoGallery.appendChild(crearTarjetaAlbum(enlace, index));
  });
  const tarjetas = photoGallery.querySelectorAll(".album-card");
  gsap.set(photoGallery.querySelectorAll(".album-visual"), {
    filter: "grayscale(1) saturate(0.65)"
  });
  gsap.fromTo(tarjetas, { opacity: 0, y: 18 }, {
    opacity: 1,
    y: 0,
    duration: 0.6,
    stagger: 0.08,
    ease: "power2.out"
  });
}

function lanzarConfeti() {
  const capa = document.createElement("div");
  capa.className = "pointer-events-none absolute inset-0 overflow-hidden";
  photoGallery.appendChild(capa);

  const colores = ["#F4D35E", "#FAF9F6", "#5BC0BE", "#EE964B"];
  const piezas = Array.from({ length: 24 }, () => {
    const pieza = document.createElement("span");
    pieza.className = "absolute block h-2 w-2 rounded-sm";
    pieza.style.left = `${Math.random() * 100}%`;
    pieza.style.top = `${Math.random() * 20}%`;
    pieza.style.backgroundColor = colores[Math.floor(Math.random() * colores.length)];
    capa.appendChild(pieza);
    return pieza;
  });

  gsap.fromTo(piezas, { y: -12, opacity: 0, rotation: 0 }, {
    y: () => 90 + Math.random() * 100,
    x: () => Math.random() * 60 - 30,
    opacity: 0,
    rotation: () => Math.random() * 360,
    duration: 1.5,
    stagger: 0.025,
    ease: "power1.out",
    onComplete: () => capa.remove()
  });
}

function cambiarEpocaDelAlbum() {
  const festejando = galleryTransitionButton.dataset.mode !== "2027";
  galleryTransitionButton.dataset.mode = festejando ? "2027" : "2026";
  galleryTransitionButton.textContent = festejando
    ? "Volver a la nostalgia de 2026"
    : "Dar paso a 2027 ✨";

  const visuales = photoGallery.querySelectorAll(".album-visual");
  gsap.to(visuales, {
    filter: festejando ? "grayscale(0) saturate(1.2)" : "grayscale(1) saturate(0.65)",
    scale: festejando ? 1.03 : 1,
    duration: 1,
    stagger: 0.08,
    ease: "power2.inOut"
  });
  photoGallery.querySelectorAll(".album-caption").forEach((caption, index) => {
    caption.textContent = festejando
      ? `¡Bienvenido 2027! · Recuerdo ${index + 1}`
      : `Recuerdo ${index + 1} · 2026`;
  });

  if (festejando) {
    lanzarConfeti();
  }
}

function mostrarEstadoCarga(mensaje, error = false) {
  uploadStatus.textContent = mensaje;
  uploadStatus.classList.toggle("hidden", !mensaje);
  uploadStatus.classList.toggle("text-red-300", error);
  uploadStatus.classList.toggle("text-[#F4D35E]", !error);
}

function inicializarTurnstile() {
  if (!supabaseConfigured) {
    return;
  }

  const script = document.createElement("script");
  script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
  script.async = true;
  script.defer = true;
  script.addEventListener("load", () => {
    if (!window.turnstile) {
      mostrarEstadoCarga("No se pudo iniciar la verificación de seguridad.", true);
      return;
    }

    try {
      turnstileWidgetId = window.turnstile.render(turnstileContainer, {
        sitekey: turnstileSiteKey,
        action: "upload_photo",
        callback: (token) => {
          turnstileToken = token;
          uploadPhotosButton.disabled = false;
          mostrarEstadoCarga("");
        },
        "expired-callback": () => {
          turnstileToken = "";
          uploadPhotosButton.disabled = true;
        },
        "error-callback": () => {
          turnstileToken = "";
          uploadPhotosButton.disabled = true;
          mostrarEstadoCarga("No se pudo verificar el CAPTCHA. Inténtalo otra vez.", true);
        }
      });
    } catch (error) {
      mostrarEstadoCarga("No se pudo iniciar la verificación de seguridad.", true);
    }
  });
  script.addEventListener("error", () => {
    mostrarEstadoCarga("No se pudo cargar Cloudflare Turnstile.", true);
  });
  document.head.appendChild(script);
}

async function subirFotos(files) {
  const formData = new FormData();
  files.forEach((file) => formData.append("images", file, file.name));
  formData.append("turnstileToken", turnstileToken);

  const response = await fetch(`${supabaseProjectUrl}/functions/v1/upload-photo`, {
    method: "POST",
    headers: {
      apikey: supabaseConfig.anonKey,
      Authorization: `Bearer ${supabaseConfig.anonKey}`
    },
    body: formData
  });

  let result;
  try {
    result = await response.json();
  } catch (error) {
    throw new Error("Supabase devolvió una respuesta inválida.");
  }

  if (!response.ok) {
    throw new Error(result.error || `Falló la carga (HTTP ${response.status}).`);
  }
  if (!Array.isArray(result.urls) || result.urls.length !== files.length) {
    throw new Error("La respuesta de Supabase no incluyó todas las fotos.");
  }
  return result.urls;
}

async function procesarCargaFotos() {
  const files = Array.from(photoUploadInput.files || []);
  if (files.length === 0) {
    mostrarEstadoCarga("Selecciona una o más fotos primero.", true);
    return;
  }
  if (files.length > maxUploadPhotos) {
    mostrarEstadoCarga(`Puedes subir hasta ${maxUploadPhotos} fotos por envío.`, true);
    return;
  }
  const enlacesActuales = albumInput.value.split(/\r?\n/).map((url) => url.trim()).filter(Boolean);
  if (enlacesActuales.length + files.length > maxAlbumLinks) {
    mostrarEstadoCarga(`El álbum admite hasta ${maxAlbumLinks} enlaces en total.`, true);
    return;
  }
  if (!turnstileToken) {
    mostrarEstadoCarga("Completa la verificación de seguridad antes de subir.", true);
    return;
  }

  let totalSize = 0;
  for (const file of files) {
    if (!Object.prototype.hasOwnProperty.call(fileExtensions, file.type)) {
      mostrarEstadoCarga(`"${file.name}" no es JPG, PNG, WebP ni GIF.`, true);
      return;
    }
    if (file.size > maxUploadSize) {
      mostrarEstadoCarga(`"${file.name}" supera el máximo de 5 MB.`, true);
      return;
    }
    totalSize += file.size;
  }
  if (totalSize > maxUploadSize) {
    mostrarEstadoCarga("El conjunto de fotos supera el máximo de 5 MB por envío.", true);
    return;
  }

  uploadPhotosButton.disabled = true;
  mostrarEstadoCarga("Analizando las fotos y subiéndolas si son seguras…");
  try {
    const urls = await subirFotos(files);
    const enlacesActuales = albumInput.value.split(/\r?\n/).map((url) => url.trim()).filter(Boolean);
    albumInput.value = [...new Set([...enlacesActuales, ...urls])].join("\n");
    albumInput.dispatchEvent(new Event("input", { bubbles: true }));

    const enlacesAlbum = obtenerEnlacesAlbum();
    if (enlacesAlbum === null) {
      throw new Error("Las fotos se subieron, pero no se pudieron añadir al álbum.");
    }
    cargarAlbum(enlacesAlbum);
    photoUploadInput.value = "";
    mostrarEstadoCarga(`Se subieron ${urls.length} foto(s) aprobadas.`);
  } catch (error) {
    mostrarEstadoCarga(error.message, true);
  } finally {
    turnstileToken = "";
    if (window.turnstile && turnstileWidgetId !== null) {
      window.turnstile.reset(turnstileWidgetId);
    }
    uploadPhotosButton.disabled = true;
  }
}

async function copiarTexto(texto) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(texto);
    return;
  }

  const textarea = document.createElement("textarea");
  textarea.value = texto;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  const copiado = document.execCommand("copy");
  textarea.remove();

  if (!copiado) {
    throw new Error("No se pudo copiar el mensaje");
  }
}

let statusTimeout;

function mostrarEstado(mensaje) {
  const status = document.getElementById("copy-status");
  status.textContent = mensaje;
  status.classList.remove("hidden");
  clearTimeout(statusTimeout);
  statusTimeout = setTimeout(() => status.classList.add("hidden"), 3000);
}

async function copiarYMostrar(texto) {
  try {
    await copiarTexto(texto);
    mostrarEstado("¡Mensaje copiado! Solo pégalo en tu chat.");
  } catch (error) {
    mostrarEstado("No se pudo copiar el mensaje.");
  }
}

function animarVistaPrevia() {
  const objetivos = [messageInput, personalMessage];
  gsap.killTweensOf(objetivos);
  gsap.set(objetivos, { clearProps: "all" });

  const animaciones = {
    destello: () => gsap.fromTo(objetivos,
      { opacity: 0, scale: 0.82, filter: "blur(8px)" },
      { opacity: 1, scale: 1, filter: "blur(0px)", duration: 0.8, ease: "power2.out" }
    ),
    rebote: () => gsap.fromTo(objetivos,
      { opacity: 0, y: -48 },
      { opacity: 1, y: 0, duration: 1, ease: "bounce.out" }
    ),
    giro: () => gsap.fromTo(objetivos,
      { opacity: 0, rotationY: 90, transformPerspective: 700 },
      { opacity: 1, rotationY: 0, duration: 0.9, ease: "back.out(1.7)" }
    ),
    deslizar: () => gsap.fromTo(objetivos,
      { opacity: 0, x: -90 },
      { opacity: 1, x: 0, duration: 0.8, ease: "power3.out" }
    ),
    pulso: () => gsap.timeline()
      .fromTo(objetivos,
      { opacity: 0, scale: 0.65 },
      {
        opacity: 1,
        scale: 1.08,
        duration: 0.8,
        ease: "elastic.out(1, 0.45)",
        onComplete: () => gsap.set(objetivos, { scale: 1 })
      }
      ),
    zoom: () => gsap.fromTo(objetivos,
      { opacity: 0, scale: 0.2, rotation: -12 },
      { opacity: 1, scale: 1, rotation: 0, duration: 0.9, ease: "back.out(2)" }
    ),
    caida: () => gsap.fromTo(objetivos,
      { opacity: 0, y: -110, rotation: 8 },
      { opacity: 1, y: 0, rotation: 0, duration: 1.2, ease: "bounce.out" }
    ),
    voltereta: () => gsap.fromTo(objetivos,
      { opacity: 0, rotationX: -180, transformPerspective: 800 },
      { opacity: 1, rotationX: 0, duration: 1.1, ease: "back.out(1.6)" }
    ),
    sacudida: () => gsap.timeline()
      .fromTo(objetivos, { opacity: 0, scale: 0.94 }, {
        opacity: 1,
        scale: 1,
        duration: 0.25,
        ease: "power1.out"
      })
      .to(objetivos, { x: -16, duration: 0.07 })
      .to(objetivos, { x: 16, duration: 0.07 })
      .to(objetivos, { x: -9, duration: 0.07 })
      .to(objetivos, { x: 9, duration: 0.07 })
      .to(objetivos, { x: 0, duration: 0.08 }),
    latido: () => gsap.timeline()
      .fromTo(objetivos, { opacity: 0, scale: 0.72 }, {
        opacity: 1,
        scale: 1,
        duration: 0.3,
        ease: "power2.out"
      })
      .to(objetivos, { scale: 1.12, duration: 0.22, ease: "power1.out" })
      .to(objetivos, { scale: 1, duration: 0.3, ease: "power1.inOut" }),
    dorado: () => gsap.fromTo(objetivos,
      { opacity: 0, scale: 0.9, filter: "brightness(3) blur(5px)" },
      { opacity: 1, scale: 1, filter: "brightness(1) blur(0px)", duration: 1.1, ease: "power2.out" }
    )
  };

  (animaciones[animationSelect.value] || animaciones.destello)();
}

// Detectar automáticamente el grupo al escribir un nombre de tu lista
contactInput.addEventListener("input", () => {
  const encontrado = misContactos.find(
    (c) => c.nombre.toLowerCase() === contactInput.value.trim().toLowerCase()
  );
  if (encontrado) {
    groupSelect.value = encontrado.grupo;
  }
  actualizarVistaPrevia();
  animarVistaPrevia();
});

groupSelect.addEventListener("change", () => {
  actualizarVistaPrevia();
  animarVistaPrevia();
});

albumInput.addEventListener("input", actualizarVistaPrevia);
loadAlbumButton.addEventListener("click", () => {
  const enlacesAlbum = obtenerEnlacesAlbum();
  if (enlacesAlbum === null) {
    return;
  }

  albumInput.value = enlacesAlbum.join("\n");
  actualizarVistaPrevia();
  cargarAlbum(enlacesAlbum);
});
galleryTransitionButton.addEventListener("click", cambiarEpocaDelAlbum);
uploadPhotosButton.addEventListener("click", procesarCargaFotos);

animationSelect.addEventListener("change", () => {
  actualizarVistaPrevia();
  animarVistaPrevia();
});
document.getElementById("replay-preview-btn").addEventListener("click", animarVistaPrevia);

messageInput.addEventListener("input", () => {
  mensajePersonalizado = true;
  messageError.classList.toggle("hidden", Boolean(messageInput.value.trim()));
  actualizarVistaPrevia();
});

actualizarVistaPrevia();
animarVistaPrevia();
inicializarTurnstile();
const enlacesAlbumIniciales = obtenerEnlacesAlbum();
if (enlacesAlbumIniciales) {
  cargarAlbum(enlacesAlbumIniciales);
}

// Botón para compartir o copiar el mensaje con el enlace personalizado
document.getElementById("share-btn").addEventListener("click", async () => {
  const persona = contactInput.value.trim() || "amigo/a";
  const mensaje = messageInput.value.trim();
  if (!mensaje) {
    messageError.classList.remove("hidden");
    messageInput.focus();
    return;
  }

  const enlacesAlbum = obtenerEnlacesAlbum();
  if (enlacesAlbum === null) {
    return;
  }

  cargarAlbum(enlacesAlbum);
  const enlacePersonalizado = construirEnlace(
    persona,
    enlacesAlbum,
    mensaje,
    groupSelect.value,
    animationSelect.value
  );

  const textoFinal = `${mensaje}\n${enlacePersonalizado}`;

  // En móviles abre el menú nativo de compartir; en PC copia el mensaje
  if (navigator.share) {
    try {
      await navigator.share({
        title: "Feliz 2027",
        text: mensaje,
        url: enlacePersonalizado
      });
      mostrarEstado("¡Mensaje compartido!");
    } catch (error) {
      if (error.name === "AbortError") {
        mostrarEstado("No se compartió el mensaje.");
      } else {
        await copiarYMostrar(textoFinal);
      }
    }
  } else {
    await copiarYMostrar(textoFinal);
  }
});