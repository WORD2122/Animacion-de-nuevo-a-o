// 1. Personalizar el nombre automáticamente desde la URL (?nombre=Marta)
const params = new URLSearchParams(window.location.search);
const nombre = params.get("nombre");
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
  .to("#footer-block", { opacity: 1, y: -4, duration: 0.9 }, "-=0.3");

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

// Ocultar el panel de envío si la persona ya abrió su enlace personalizado
const senderPanel = document.getElementById("sender-panel");
if (nombre && senderPanel) {
  senderPanel.classList.add("hidden");
}

// Llenar las sugerencias del buscador con tu lista
const datalist = document.getElementById("contacts-list");
const contactInput = document.getElementById("contact-input");
const groupSelect = document.getElementById("group-select");

misContactos.forEach((c) => {
  const option = document.createElement("option");
  option.value = c.nombre;
  datalist.appendChild(option);
});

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

// Detectar automáticamente el grupo al escribir un nombre de tu lista
contactInput.addEventListener("input", () => {
  const encontrado = misContactos.find(
    (c) => c.nombre.toLowerCase() === contactInput.value.trim().toLowerCase()
  );
  if (encontrado) {
    groupSelect.value = encontrado.grupo;
  }
});

// Botón para compartir o copiar el mensaje con el enlace personalizado
document.getElementById("share-btn").addEventListener("click", async () => {
  const persona = contactInput.value.trim() || "amigo/a";
  const grupo = groupSelect.value;

  // Construye el enlace único: tusitio/?nombre=Marta
  const urlPersonalizada = new URL(window.location.href);
  urlPersonalizada.search = "";
  urlPersonalizada.hash = "";
  urlPersonalizada.searchParams.set("nombre", persona);
  const enlacePersonalizado = urlPersonalizada.toString();

  const textoFinal = `${plantillas[grupo](persona)}\n${enlacePersonalizado}`;

  // En móviles abre el menú nativo de compartir; en PC copia el mensaje
  if (navigator.share) {
    try {
      await navigator.share({
        title: "Feliz 2027",
        text: plantillas[grupo](persona),
        url: enlacePersonalizado
      });
    } catch (err) {
      if (err.name !== "AbortError") {
        try {
          await copiarTexto(textoFinal);
          const status = document.getElementById("copy-status");
          status.textContent = "¡Mensaje copiado! Solo pégalo en tu chat.";
          status.classList.remove("hidden");
          setTimeout(() => status.classList.add("hidden"), 3000);
        } catch (copyError) {
          const status = document.getElementById("copy-status");
          status.textContent = "No se pudo copiar el mensaje.";
          status.classList.remove("hidden");
          setTimeout(() => status.classList.add("hidden"), 3000);
        }
      }
    }
  } else {
    try {
      await copiarTexto(textoFinal);
      const status = document.getElementById("copy-status");
      status.textContent = "¡Mensaje copiado! Solo pégalo en tu chat.";
      status.classList.remove("hidden");
      setTimeout(() => status.classList.add("hidden"), 3000);
    } catch (copyError) {
      const status = document.getElementById("copy-status");
      status.textContent = "No se pudo copiar el mensaje.";
      status.classList.remove("hidden");
      setTimeout(() => status.classList.add("hidden"), 3000);
    }
  }
});