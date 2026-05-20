import { db, doc, onSnapshot, setDoc } from "./firebase-config.js";

const validCredential = "AUTONOMA";
const totalSections = 16;

const loginPage = document.getElementById("loginPage");
const adminPage = document.getElementById("adminPage");
const loginForm = document.getElementById("loginForm");
const message = document.getElementById("message");
const logoutButton = document.getElementById("logoutButton");
const sectionNav = document.getElementById("sectionNav");
const sectionForm = document.getElementById("sectionForm");
const currentBadge = document.getElementById("currentBadge");
const currentTitle = document.getElementById("currentTitle");
const learningResult = document.getElementById("learningResult");
const summary = document.getElementById("summary");
const imageInput = document.getElementById("imageInput");
const imagePreview = document.getElementById("imagePreview");
const saveMessage = document.getElementById("saveMessage");
const maxFirestoreImageLength = 900000;

let currentSection = 1;
let sections = defaultSections();
let unsubscribeSections = [];
let realtimeStarted = false;

function defaultSections() {
  return Array.from({ length: totalSections }, (_, index) => ({
    id: index + 1,
    learningResult: "",
    summary: "",
    image: ""
  }));
}

function sectionRef(id) {
  return doc(db, "sections", String(id));
}

function startRealtimeSections() {
  if (realtimeStarted) return;
  realtimeStarted = true;
  unsubscribeSections.forEach((unsubscribe) => unsubscribe());
  unsubscribeSections = [];

  sections.forEach((section) => {
    const unsubscribe = onSnapshot(sectionRef(section.id), (snapshot) => {
      if (snapshot.exists()) {
        const index = sections.findIndex((item) => item.id === section.id);
        sections[index] = { ...sections[index], ...snapshot.data(), id: section.id };
        if (section.id === currentSection) renderEditor(false);
        renderNav();
      }
    }, (error) => {
      saveMessage.textContent = "No se pudo conectar con Firestore. Revisa las reglas de la base de datos.";
      console.error(error);
    });
    unsubscribeSections.push(unsubscribe);
  });
}

function renderNav() {
  sectionNav.innerHTML = sections
    .map((section) => `
      <button class="section-tab ${section.id === currentSection ? "active" : ""}" type="button" data-id="${section.id}">
        <span>${section.id}</span>
        <strong>Seccion ${section.id}</strong>
      </button>
    `)
    .join("");
}

function renderEditor(clearMessage = true) {
  const section = sections.find((item) => item.id === currentSection);
  currentBadge.textContent = `Seccion ${section.id}`;
  currentTitle.textContent = `Seccion ${section.id}`;
  learningResult.value = section.learningResult || "";
  summary.value = section.summary || "";
  imageInput.value = "";
  if (clearMessage) saveMessage.textContent = "";
  renderImage(section.image);
  renderNav();
}

function renderImage(image) {
  if (!image) {
    imagePreview.className = "image-preview empty";
    imagePreview.textContent = "Sin imagen cargada";
    return;
  }

  imagePreview.className = "image-preview";
  imagePreview.innerHTML = `<img src="${image}" alt="Imagen cargada de la seccion">`;
}

function setSaveMessage(text, type = "success") {
  saveMessage.textContent = text;
  saveMessage.className = `save-message ${type}`;
}

function readImage(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        const canvas = document.createElement("canvas");
        const maxWidth = 520;
        const scale = Math.min(1, maxWidth / image.width);
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        const context = canvas.getContext("2d");
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const compressedImage = canvas.toDataURL("image/jpeg", 0.45);
        resolve(compressedImage);
      };
      image.onerror = () => resolve("");
      image.src = reader.result;
    };
    reader.onerror = () => resolve("");
    reader.readAsDataURL(file);
  });
}

loginForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value.trim();

  if (username === validCredential && password === validCredential) {
    loginPage.classList.add("hidden");
    adminPage.classList.remove("hidden");
    renderEditor();
    startRealtimeSections();
    return;
  }

  message.textContent = "Usuario o contrasena incorrectos.";
  message.className = "message error";
});

sectionNav.addEventListener("click", (event) => {
  const button = event.target.closest(".section-tab");
  if (!button) return;
  currentSection = Number(button.dataset.id);
  renderEditor();
});

imageInput.addEventListener("change", async () => {
  const file = imageInput.files[0];
  if (!file) return;
  const image = await readImage(file);
  if (!image || image.length > maxFirestoreImageLength) {
    setSaveMessage("La imagen es demasiado grande. Usa una imagen mas pequena.", "error");
    imageInput.value = "";
    return;
  }
  renderImage(image);
});

sectionForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  setSaveMessage("Guardando en Firebase...");

  const section = sections.find((item) => item.id === currentSection);
  const file = imageInput.files[0];
  const image = file ? await readImage(file) : section.image;

  if (image && image.length > maxFirestoreImageLength) {
    setSaveMessage("La imagen es demasiado grande para guardarse online.", "error");
    return;
  }

  const updatedSection = {
    id: currentSection,
    learningResult: learningResult.value.trim(),
    summary: summary.value.trim(),
    image: image || "",
    updatedAt: new Date().toISOString()
  };

  try {
    await setDoc(sectionRef(currentSection), updatedSection);
    const index = sections.findIndex((item) => item.id === currentSection);
    sections[index] = updatedSection;
    renderImage(updatedSection.image);
    setSaveMessage("Seccion guardada online. Ya se ve en visualizacion.");
  } catch (error) {
    setSaveMessage("No se pudo guardar. Revisa que Firestore este habilitado en modo de prueba.", "error");
    console.error(error);
  }
});

logoutButton.addEventListener("click", () => {
  adminPage.classList.add("hidden");
  loginPage.classList.remove("hidden");
  loginForm.reset();
});
