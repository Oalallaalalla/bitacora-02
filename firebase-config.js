import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import {
  doc,
  getFirestore,
  onSnapshot,
  setDoc
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBN4otr-Mrl1jRxbTIpM3eIVQ_n73X_Ndo",
  authDomain: "bitacora-a33f5.firebaseapp.com",
  projectId: "bitacora-a33f5",
  storageBucket: "bitacora-a33f5.firebasestorage.app",
  messagingSenderId: "1066943785201",
  appId: "1:1066943785201:web:8a6533a13c7e318e32e150",
  measurementId: "G-YBKF073NFF"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

export {
  db,
  doc,
  onSnapshot,
  setDoc
};
