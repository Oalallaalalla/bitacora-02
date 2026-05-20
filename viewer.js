import { db, doc, onSnapshot } from "./firebase-config.js";

const validCredential = "AUTONOMA";
const totalSections = 16;
const viewerLoginPage = document.getElementById("viewerLoginPage");
const viewerPage = document.getElementById("viewerPage");
const viewerLoginForm = document.getElementById("viewerLoginForm");
const viewerUsername = document.getElementById("viewerUsername");
const viewerPassword = document.getElementById("viewerPassword");
const viewerMessage = document.getElementById("viewerMessage");
const viewerLogoutButton = document.getElementById("viewerLogoutButton");
const viewerGrid = document.getElementById("viewerGrid");
const viewerSearch = document.getElementById("viewerSearch");

let sections = defaultSections();
let listening = false;
let lastFirebaseError = "";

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

function escapeHtml(text) {
  return String(text || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function renderViewer(list) {
  const errorCard = lastFirebaseError
    ? `
      <article class="viewer-card draft">
        <div class="viewer-body">
          <span class="pill">Firebase</span>
          <h2>Error de conexion</h2>
          <p>${escapeHtml(lastFirebaseError)}</p>
        </div>
      </article>
    `
    : "";

  viewerGrid.innerHTML = list
    .map((section) => {
      const hasContent = section.learningResult || section.summary || section.image;
      return `
        <article class="viewer-card ${hasContent ? "" : "draft"}">
          <div class="viewer-image">
            ${section.image ? `<img src="${section.image}" alt="Imagen de la seccion ${section.id}">` : `<span>Seccion ${section.id}</span>`}
          </div>
          <div class="viewer-body">
            <span class="pill">Seccion ${section.id}</span>
            <h2>Seccion ${section.id}</h2>
            <h3>Resultados de aprendizaje</h3>
            <p>${section.learningResult ? escapeHtml(section.learningResult) : "Pendiente de publicar."}</p>
            <h3>Resumen</h3>
            <p>${section.summary ? escapeHtml(section.summary) : "Pendiente de publicar."}</p>
          </div>
        </article>
      `;
    })
    .join("") + errorCard;
}

function getFilteredSections() {
  const search = viewerSearch.value.trim().toLowerCase();
  return sections.filter((section) => {
    const text = `seccion ${section.id} ${section.learningResult} ${section.summary}`.toLowerCase();
    return text.includes(search);
  });
}

function refreshViewer() {
  renderViewer(getFilteredSections());
}

function startRealtimeViewer() {
  if (listening) return;
  listening = true;

  sections.forEach((section) => {
    onSnapshot(sectionRef(section.id), (snapshot) => {
      if (snapshot.exists()) {
        const index = sections.findIndex((item) => item.id === section.id);
        sections[index] = { ...sections[index], ...snapshot.data(), id: section.id };
      }
      refreshViewer();
    }, (error) => {
      lastFirebaseError = "No se pudo leer Firestore. Revisa que la base de datos exista y este en modo de prueba.";
      refreshViewer();
      console.error(error);
    });
  });
}

viewerLoginForm.addEventListener("submit", (event) => {
  event.preventDefault();

  if (viewerUsername.value.trim() === validCredential && viewerPassword.value.trim() === validCredential) {
    viewerLoginPage.classList.add("hidden");
    viewerPage.classList.remove("hidden");
    viewerLoginForm.reset();
    viewerMessage.textContent = "";
    refreshViewer();
    startRealtimeViewer();
    return;
  }

  viewerMessage.textContent = "Usuario o contrasena incorrectos.";
  viewerMessage.className = "message error";
});

viewerLogoutButton.addEventListener("click", () => {
  viewerPage.classList.add("hidden");
  viewerLoginPage.classList.remove("hidden");
  viewerSearch.value = "";
});

viewerSearch.addEventListener("input", refreshViewer);
