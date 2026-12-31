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
const albumLink = document.getElementById("album-link");
const albumError = document.getElementById("album-error");

misContactos.forEach((c) => {
  const option = document.createElement("option");
  option.value = c.nombre;
  datalist.appendChild(option);
});

if (nombre) {
  contactInput.value = nombre;
}

albumInput.value = params.get("album") || "";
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

function obtenerEnlaceAlbum() {
  const enlace = albumInput.value.trim();
  if (!enlace) {
    albumError.classList.add("hidden");
    return "";
  }

  try {
    const url = new URL(enlace);
    const dominiosPermitidos = ["photos.app.goo.gl", "photos.google.com"];
    if (url.protocol !== "https:" || !dominiosPermitidos.includes(url.hostname)) {
      throw new Error("Enlace de Google Fotos inválido");
    }
    albumError.classList.add("hidden");
    return url.toString();
  } catch (error) {
    albumError.classList.remove("hidden");
    return null;
  }
}

function construirEnlace(persona, enlaceAlbum, mensaje, grupo) {
  const url = new URL(window.location.href);
  url.search = "";
  url.hash = "";
  url.searchParams.set("nombre", persona);
  if (enlaceAlbum) {
    url.searchParams.set("album", enlaceAlbum);
  }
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
  const enlaceAlbum = obtenerEnlaceAlbum();
  const enlace = construirEnlace(persona, enlaceAlbum || "", mensaje, groupSelect.value);

  nameEl.textContent = persona;
  if (mensajeCompartido !== null || mensajePersonalizado) {
    personalMessage.textContent = mensaje;
  }
  linkPreview.href = enlace;
  linkPreview.textContent = `Ver felicitación para ${persona}`;

  if (enlaceAlbum) {
    albumLink.href = enlaceAlbum;
    albumLink.classList.remove("hidden");
  } else {
    albumLink.removeAttribute("href");
    albumLink.classList.add("hidden");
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

animationSelect.addEventListener("change", animarVistaPrevia);
document.getElementById("replay-preview-btn").addEventListener("click", animarVistaPrevia);

messageInput.addEventListener("input", () => {
  mensajePersonalizado = true;
  messageError.classList.toggle("hidden", Boolean(messageInput.value.trim()));
  actualizarVistaPrevia();
});

actualizarVistaPrevia();
animarVistaPrevia();

// Botón para compartir o copiar el mensaje con el enlace personalizado
document.getElementById("share-btn").addEventListener("click", async () => {
  const persona = contactInput.value.trim() || "amigo/a";
  const mensaje = messageInput.value.trim();
  if (!mensaje) {
    messageError.classList.remove("hidden");
    messageInput.focus();
    return;
  }

  const enlaceAlbum = obtenerEnlaceAlbum();
  if (enlaceAlbum === null) {
    return;
  }

  const enlacePersonalizado = construirEnlace(persona, enlaceAlbum, mensaje, groupSelect.value);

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