// 1. Personalizar el nombre automáticamente desde la URL (?nombre=Marta)
const params = new URLSearchParams(window.location.search);
const nombre = params.get("nombre");
const mensajeCompartido = params.get("mensaje");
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
  .to("#year-old", { opacity: 0.25, scale: 0.85, duration: 0.8 }, "-=0.5")
  .to("#year-new", { opacity: 1, y: -8, scale: 1.05, duration: 1.2, ease: "back.out(1.4)" }, "-=0.6")
  .to("#personal-message", { opacity: 1, y: -4, duration: 1 }, "-=0.4")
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

  const enlacesValidos = [];
  for (const enlace of enlaces) {
    try {
      const url = new URL(enlace);
      if (!["http:", "https:"].includes(url.protocol) || !url.hostname) {
        throw new Error("El enlace debe usar HTTP o HTTPS");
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

function construirEnlace(persona, enlacesAlbum, mensaje, grupo) {
  const url = new URL(window.location.href);
  url.search = "";
  url.hash = "";
  url.searchParams.set("nombre", persona);
  enlacesAlbum.forEach((enlace) => url.searchParams.append("foto", enlace));
  if (mensaje) {
    url.searchParams.set("mensaje", mensaje);
  }
  url.searchParams.set("grupo", grupo);
  return url.toString();
}

function actualizarVistaPrevia() {
  const persona = contactInput.value.trim() || "amigo/a";
  if (!mensajePersonalizado) {
    messageInput.value = plantillas[groupSelect.value](persona);
  }
  const mensaje = messageInput.value.trim();
  const enlacesAlbum = obtenerEnlacesAlbum();
  const enlace = construirEnlace(persona, enlacesAlbum || [], mensaje, groupSelect.value);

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
  gsap.killTweensOf(messageInput);
  gsap.set(messageInput, { clearProps: "all" });

  const animaciones = {
    destello: () => gsap.fromTo(messageInput,
      { opacity: 0, scale: 0.82, filter: "blur(8px)" },
      { opacity: 1, scale: 1, filter: "blur(0px)", duration: 0.8, ease: "power2.out" }
    ),
    rebote: () => gsap.fromTo(messageInput,
      { opacity: 0, y: -48 },
      { opacity: 1, y: 0, duration: 1, ease: "bounce.out" }
    ),
    giro: () => gsap.fromTo(messageInput,
      { opacity: 0, rotationY: 90, transformPerspective: 700 },
      { opacity: 1, rotationY: 0, duration: 0.9, ease: "back.out(1.7)" }
    ),
    deslizar: () => gsap.fromTo(messageInput,
      { opacity: 0, x: -90 },
      { opacity: 1, x: 0, duration: 0.8, ease: "power3.out" }
    ),
    pulso: () => gsap.fromTo(messageInput,
      { opacity: 0, scale: 0.65 },
      {
        opacity: 1,
        scale: 1.08,
        duration: 0.8,
        ease: "elastic.out(1, 0.45)",
        onComplete: () => gsap.set(messageInput, { scale: 1 })
      }
    )
  };

  animaciones[animationSelect.value]();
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

animationSelect.addEventListener("change", animarVistaPrevia);
document.getElementById("replay-preview-btn").addEventListener("click", animarVistaPrevia);

messageInput.addEventListener("input", () => {
  mensajePersonalizado = true;
  messageError.classList.toggle("hidden", Boolean(messageInput.value.trim()));
  actualizarVistaPrevia();
});

actualizarVistaPrevia();
animarVistaPrevia();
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
  const enlacePersonalizado = construirEnlace(persona, enlacesAlbum, mensaje, groupSelect.value);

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