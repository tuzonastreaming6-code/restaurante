import { auth, database } from "./firebase.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { ref, onValue, update } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";

const restauranteId = sessionStorage.getItem("restauranteId");

const infoRestaurante = document.getElementById("infoRestaurante");
const listaSolicitudes = document.getElementById("listaSolicitudes");
const cantidadPendientes = document.getElementById("cantidadPendientes");
const cantidadAtendidas = document.getElementById("cantidadAtendidas");
const btnSalir = document.getElementById("btnSalir");
const btnActivarAudio = document.getElementById("btnActivarAudio");

let sonidoHabilitado = false;
let estadoNotificaciones = {};
let datosActuales = null;

if (!restauranteId) {
  window.location.href = "login.html";
}

infoRestaurante.textContent = `Restaurante: ${restauranteId}`;

btnActivarAudio.addEventListener("click", () => {
  sonidoHabilitado = !sonidoHabilitado;
  btnActivarAudio.textContent = sonidoHabilitado ? "🔕 Desactivar sonido" : "🔔 Activar sonido";

  if (sonidoHabilitado) {
    reproducirSonido();
  }
});

btnSalir.addEventListener("click", async () => {
  try {
    await signOut(auth);
    sessionStorage.removeItem("restauranteId");
    window.location.href = "login.html";
  } catch (error) {
    console.error("Error al cerrar sesión:", error);
  }
});

onAuthStateChanged(auth, (user) => {
  if (!user) {
    window.location.href = "login.html";
  }
});

// ─── Audio ────────────────────────────────────────────────

function reproducirSonido() {
  if (!sonidoHabilitado) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 2);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 2);
  } catch (e) {
    console.error("Error de audio:", e);
  }
}

// ─── Vibración ────────────────────────────────────────────

// Patrones de vibración por tipo (milisegundos: vibrar, pausa, vibrar, ...)
const VIBRACION = {
  carta:   [100],                        // un toque suave
  pedido:  [150, 80, 150],               // dos toques medios
  cuenta:  [200, 80, 200, 80, 200],      // tres toques
  urgente: [400, 100, 400, 100, 400, 100, 400], // alarma larga
};

function vibrar(tipo, esUrgente) {
  if (!("vibrate" in navigator)) return;
  const patron = esUrgente ? VIBRACION.urgente : (VIBRACION[tipo] || [200]);
  navigator.vibrate(patron);
}

// ─── Helpers ─────────────────────────────────────────────

function formatearFecha(timestamp) {
  if (!timestamp) return "-";
  return new Date(timestamp).toLocaleString();
}

function calcularTiempoEspera(createdAt) {
  if (!createdAt) return "-";
  const seg = Math.floor((Date.now() - createdAt) / 1000);
  const m = Math.floor(seg / 60);
  const s = seg % 60;
  return m === 0 ? `${s} seg` : `${m} min ${s} seg`;
}

async function marcarAtendido(id) {
  try {
    const solicitudRef = ref(database, `restaurantes/${restauranteId}/solicitudes/${id}`);
    await update(solicitudRef, { estado: "atendido" });
  } catch (error) {
    console.error("Error al marcar atendido:", error);
  }
}

function activarParpadeo(div, esUrgente) {
  const clase = esUrgente ? "urgencia-parpadeo" : "pedido-nuevo-parpadeo";
  const duracion = esUrgente ? 3800 : 2500;

  div.classList.remove(clase);
  void div.offsetWidth;
  div.classList.add(clase);
  setTimeout(() => div.classList.remove(clase), duracion);
}

// ─── Render ───────────────────────────────────────────────

function renderizarSolicitudes(data) {
  listaSolicitudes.innerHTML = "";

  if (!data) {
    cantidadPendientes.textContent = "0";
    cantidadAtendidas.textContent = "0";
    document.body.classList.remove("pantalla-roja-parpadeando");
    listaSolicitudes.innerHTML = `<div class="tarjeta vacio">No hay solicitudes pendientes.</div>`;
    return;
  }

  const items = Object.entries(data).map(([id, s]) => ({ id, ...s }));

  const pendientes = items
    .filter(i => i.estado === "pendiente")
    .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));

  const atendidas = items.filter(i => i.estado === "atendido");

  cantidadPendientes.textContent = pendientes.length;
  cantidadAtendidas.textContent = atendidas.length;

  if (pendientes.length > 3) {
    document.body.classList.add("pantalla-roja-parpadeando");
  } else {
    document.body.classList.remove("pantalla-roja-parpadeando");
  }

  if (pendientes.length === 0) {
    listaSolicitudes.innerHTML = `<div class="tarjeta vacio">No hay solicitudes pendientes.</div>`;
    return;
  }

  pendientes.forEach((solicitud) => {
    const total = solicitud.totalPedidos || 0;
    const esUrgente = total >= 3;
    const tipo = solicitud.ultimoTipo || "pedido";

    const div = document.createElement("div");
    div.className = esUrgente ? "solicitud solicitud-urgente" : "solicitud";

    div.innerHTML = `
      <span class="badge ${esUrgente ? "badge-urgente" : "badge-pendiente"}">
        ${esUrgente ? "🚨 URGENTE" : "⏳ Pendiente"}
      </span>

      <h3>Mesa ${solicitud.mesa}</h3>

      <p><strong>Tiempo de espera:</strong> ${calcularTiempoEspera(solicitud.createdAt)}</p>
      <p><strong>Total de pedidos:</strong> ${total}</p>
      <p><strong>📋 Carta:</strong> ${solicitud.carta || 0}</p>
      <p><strong>🍴 Quiero pedir:</strong> ${solicitud.pedido || 0}</p>
      <p><strong>💳 Quiero pagar:</strong> ${solicitud.cuenta || 0}</p>
      <p><strong>Primera vez:</strong> ${formatearFecha(solicitud.createdAt)}</p>
      <p><strong>Última actualización:</strong> ${formatearFecha(solicitud.ultimaActualizacion)}</p>

      <button class="boton-secundario" data-id="${solicitud.id}">✓ ATENDIDO</button>
    `;

    listaSolicitudes.appendChild(div);

    const firma = `${total}_${solicitud.ultimaActualizacion || 0}`;

    if (estadoNotificaciones[solicitud.id] !== firma) {
      estadoNotificaciones[solicitud.id] = firma;

      reproducirSonido();
      vibrar(tipo, esUrgente);
      activarParpadeo(div, esUrgente);
    }
  });

  document.querySelectorAll("[data-id]").forEach((boton) => {
    boton.addEventListener("click", async () => {
      await marcarAtendido(boton.getAttribute("data-id"));
    });
  });
}

// ─── Firebase listener ────────────────────────────────────

const solicitudesRef = ref(database, `restaurantes/${restauranteId}/solicitudes`);

onValue(
  solicitudesRef,
  (snapshot) => {
    datosActuales = snapshot.val();
    renderizarSolicitudes(datosActuales);
  },
  (error) => console.error("Error leyendo solicitudes:", error)
);

setInterval(() => {
  if (datosActuales) renderizarSolicitudes(datosActuales);
}, 1000);