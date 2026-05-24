import { database } from "./firebase.js";
import { ref, push, get, update } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";

const params = new URLSearchParams(window.location.search);
const restauranteId = params.get("rest");
const mesa = params.get("mesa");

const infoMesa = document.getElementById("infoMesa");
const mensaje = document.getElementById("mensaje");

const btnCarta = document.getElementById("btnCarta");
const btnPedido = document.getElementById("btnPedido");
const btnCuenta = document.getElementById("btnCuenta");

const TIEMPO_ESPERA = 30000;

function setMensaje(texto, tipo = "") {
  mensaje.textContent = texto;
  mensaje.className = "mensaje";
  if (tipo) mensaje.classList.add(tipo);
}

if (!restauranteId || !mesa) {
  infoMesa.textContent = "⚠️ Faltan datos en la URL";
  setMensaje("Usá una URL como: cliente.html?rest=rest1&mesa=1", "error");
} else {
  infoMesa.textContent = `📍 Mesa ${mesa} — ${restauranteId}`;
}

function claveCooldown() {
  return `ultimoPedido_${restauranteId}_${mesa}`;
}

function tiempoRestante() {
  const ultimo = localStorage.getItem(claveCooldown());
  if (!ultimo) return 0;
  const pasado = Date.now() - Number(ultimo);
  const restante = TIEMPO_ESPERA - pasado;
  return restante > 0 ? restante : 0;
}

function botonesHabilitados(habilitar) {
  [btnCarta, btnPedido, btnCuenta].forEach((btn) => {
    btn.disabled = !habilitar;
    btn.style.opacity = habilitar ? "1" : "0.5";
    btn.style.cursor = habilitar ? "pointer" : "not-allowed";
  });
}

function iniciarCuentaRegresiva() {
  const restante = tiempoRestante();

  if (restante <= 0) {
    botonesHabilitados(true);
    return;
  }

  botonesHabilitados(false);

  const intervalo = setInterval(() => {
    const falta = tiempoRestante();

    if (falta <= 0) {
      clearInterval(intervalo);
      botonesHabilitados(true);
      setMensaje("Ya podés volver a solicitar atención.", "ok");
      return;
    }

    const segundos = Math.ceil(falta / 1000);
    setMensaje(`⏳ Esperá ${segundos} segundos para volver a solicitar.`, "espera");
  }, 500);
}

async function buscarSolicitudPendienteDeMesa() {
  const solicitudesRef = ref(database, `restaurantes/${restauranteId}/solicitudes`);
  const snapshot = await get(solicitudesRef);

  if (!snapshot.exists()) return null;

  const data = snapshot.val();

  for (const id in data) {
    const solicitud = data[id];
    if (solicitud.mesa === Number(mesa) && solicitud.estado === "pendiente") {
      return { id, ...solicitud };
    }
  }

  return null;
}

function crearContadoresIniciales(tipo) {
  return {
    carta: tipo === "carta" ? 1 : 0,
    pedido: tipo === "pedido" ? 1 : 0,
    cuenta: tipo === "cuenta" ? 1 : 0
  };
}

async function enviarSolicitud(tipo) {
  if (!restauranteId || !mesa) return;

  const restante = tiempoRestante();
  if (restante > 0) {
    const segundos = Math.ceil(restante / 1000);
    setMensaje(`⏳ Esperá ${segundos} segundos para volver a solicitar.`, "espera");
    botonesHabilitados(false);
    return;
  }

  try {
    const solicitudPendiente = await buscarSolicitudPendienteDeMesa();

    if (solicitudPendiente) {
      const solicitudRef = ref(
        database,
        `restaurantes/${restauranteId}/solicitudes/${solicitudPendiente.id}`
      );

      const contadores = {
        carta: solicitudPendiente.carta || 0,
        pedido: solicitudPendiente.pedido || 0,
        cuenta: solicitudPendiente.cuenta || 0
      };

      contadores[tipo] += 1;

      await update(solicitudRef, {
        ...contadores,
        ultimoTipo: tipo,
        ultimaActualizacion: Date.now(),
        totalPedidos: contadores.carta + contadores.pedido + contadores.cuenta
      });

      setMensaje("✓ Solicitud actualizada — el mozo fue notificado.", "ok");
    } else {
      const solicitudesRef = ref(database, `restaurantes/${restauranteId}/solicitudes`);
      const contadores = crearContadoresIniciales(tipo);

      await push(solicitudesRef, {
        mesa: Number(mesa),
        estado: "pendiente",
        createdAt: Date.now(),
        ultimaActualizacion: Date.now(),
        ultimoTipo: tipo,
        carta: contadores.carta,
        pedido: contadores.pedido,
        cuenta: contadores.cuenta,
        totalPedidos: contadores.carta + contadores.pedido + contadores.cuenta
      });

      setMensaje("✓ Solicitud enviada — el mozo está en camino.", "ok");
    }

    localStorage.setItem(claveCooldown(), Date.now().toString());
    iniciarCuentaRegresiva();
  } catch (error) {
    console.error("Error al enviar solicitud:", error);
    setMensaje("Error al enviar la solicitud. Intentá de nuevo.", "error");
  }
}

btnCarta.addEventListener("click", () => enviarSolicitud("carta"));
btnPedido.addEventListener("click", () => enviarSolicitud("pedido"));
btnCuenta.addEventListener("click", () => enviarSolicitud("cuenta"));

iniciarCuentaRegresiva();