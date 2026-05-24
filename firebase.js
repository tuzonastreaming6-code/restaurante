// IMPORTACIONES CORRECTAS PARA NAVEGADOR
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";

// CONFIG (dejá el tuyo)
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDVujxrlhEdnjdVazyILyMXXTi1qq7ZROw",
  authDomain: "sistema-mozos.firebaseapp.com",
  projectId: "sistema-mozos",
  storageBucket: "sistema-mozos.firebasestorage.app",
  messagingSenderId: "106427144719",
  appId: "1:106427144719:web:6e9854fcc786b8e02fa17a",
  measurementId: "G-26C7MKFEJG"
};

// INICIALIZAR
const app = initializeApp(firebaseConfig);

// EXPORTAR BIEN
export const auth = getAuth(app);
export const database = getDatabase(app);