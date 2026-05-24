import { auth } from "./firebase.js";
import { signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const restauranteInput = document.getElementById("restaurante");
const btnLogin = document.getElementById("btnLogin");
const mensaje = document.getElementById("mensaje");

btnLogin.addEventListener("click", async () => {
  const email = emailInput.value.trim();
  const password = passwordInput.value.trim();
  const restaurante = restauranteInput.value.trim();

  if (!email || !password || !restaurante) {
    mensaje.textContent = "Completá correo, contraseña y restaurante.";
    return;
  }

  try {
    await signInWithEmailAndPassword(auth, email, password);
    sessionStorage.setItem("restauranteId", restaurante);
    window.location.href = "admin.html";
  } catch (error) {
    console.error("Error login:", error);
    mensaje.textContent = "Error: " + error.code;
  }
});