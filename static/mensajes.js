/* ===== Mensajes con el autor, en los dos sentidos (app/licencia.py › conversacion; panel del autor › Mensajes).
   Lo usan la app (#/mensajes) y la pantalla de registro (activar.html), que solo tiene $, esc y api: no usar aquí nada más
   de app.js sin comprobar antes que existe.
   © VicH. · autor y propietario. Todos los derechos reservados. */
const RUTA_MSG = "/api/licencia/mensajes";
const _icoMsg = (n) => (typeof ico === "function" ? ico(n) : "");

/* Monta la conversación en `caja`. Mientras esté en pantalla se renueva sola cada 30 s; lo que se está escribiendo no se toca. */
function montarChat(caja, { vacio = "Aún no os habéis escrito.", hueco = "Escribe al autor…" } = {}) {
  caja.innerHTML = `
    <div class="chat-lista" role="log" aria-live="polite" aria-label="Mensajes con el autor"><p class="muted small">Cargando…</p></div>
    <div class="chat-escribir">
      <textarea rows="2" maxlength="3000" aria-label="Tu mensaje para el autor" placeholder="${esc(hueco)}"></textarea>
      <button type="button" class="btn btn-primario">${_icoMsg("carta")}Enviar</button></div>
    <p class="chat-estado small" role="status"></p>`;
  const lista = caja.querySelector(".chat-lista"), txt = caja.querySelector("textarea"),
    boton = caja.querySelector("button"), estado = caja.querySelector(".chat-estado");
  let ultimo = null, reloj = null;
  try { txt.value = sessionStorage.getItem("borradorMsg") || ""; } catch { /* sin almacenamiento */ }
  const crecer = () => { txt.style.height = "auto"; txt.style.height = Math.min(txt.scrollHeight + 2, 220) + "px"; };
  txt.oninput = () => { crecer(); try { sessionStorage.setItem("borradorMsg", txt.value); } catch { /* igual */ } };
  crecer();
  // Al salir el teclado la lista encoge: si estabas en el último mensaje, se sigue viendo
  let alFinal = true;
  lista.onscroll = () => { alFinal = lista.scrollHeight - lista.scrollTop - lista.clientHeight < 80; };
  if (window.ResizeObserver) new ResizeObserver(() => { if (alFinal) lista.scrollTop = lista.scrollHeight; }).observe(lista);
  const decir = (t, mal = false) => { estado.textContent = t; estado.classList.toggle("mal", mal); };

  const dia = (ms) => {
    const d = new Date(ms), hoy = new Date(), ayer = new Date(); ayer.setDate(hoy.getDate() - 1);
    return d.toDateString() === hoy.toDateString() ? "Hoy" : d.toDateString() === ayer.toDateString() ? "Ayer"
      : d.toLocaleDateString("es-ES", { day: "numeric", month: "long", ...(d.getFullYear() === hoy.getFullYear() ? {} : { year: "numeric" }) });
  };
  function pintar(l) {
    const firma = JSON.stringify(l);
    if (firma === ultimo) return;
    const abajo = ultimo === null || lista.scrollHeight - lista.scrollTop - lista.clientHeight < 80;
    ultimo = firma;
    let previo = "";
    lista.innerHTML = l.length ? l.map((m) => {
      const d = m.creado ? dia(m.creado) : "", corte = d && d !== previo ? `<div class="chat-dia">${esc(d)}</div>` : "";
      previo = d || previo;
      const hora = m.creado ? new Date(m.creado).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }) : "";
      return `${corte}<div class="chat-glo ${m.de === "autor" ? "autor" : "yo"}${m.nuevo ? " nuevo" : ""}">
        ${m.de === "autor" ? `<b>${m.todos ? "El autor, a todos" : "El autor"}</b>` : ""}<span>${esc(m.texto)}</span>
        <small>${hora}${m.de === "yo" ? ` · ${m.leido ? "Leído" : "Enviado"}` : ""}</small></div>`;
    }).join("") : `<p class="muted chat-vacio">${esc(vacio)}</p>`;
    if (abajo) lista.scrollTop = lista.scrollHeight;
  }
  async function cargarMsg() {
    clearTimeout(reloj);
    if (!caja.isConnected) return;                       // se ha ido a otra pantalla
    if (document.visibilityState === "visible") {
      try {
        const r = await api(RUTA_MSG + "?visto=1");
        if (!caja.isConnected) return;
        pintar(r.mensajes);
        if (typeof ponerMensajesNuevos === "function") ponerMensajesNuevos(0);
        if (estado.classList.contains("mal")) decir("");
      } catch (e) {
        if (ultimo === null) lista.innerHTML = "";
        decir(e.message, true);
      }
    }
    reloj = setTimeout(cargarMsg, 30000);
  }
  boton.onclick = async () => {
    const texto = txt.value.trim();
    if (texto.length < 2) { decir("Escribe el mensaje.", true); txt.focus(); return; }
    boton.disabled = true; decir("Enviando…");
    try {
      await api(RUTA_MSG, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tipo: "otra", texto }) });
      txt.value = ""; txt.oninput(); decir("");
      lista.scrollTop = lista.scrollHeight;
      await cargarMsg();
    } catch (e) { decir(e.message, true); }              // el texto se queda escrito
    boton.disabled = false;
  };
  cargarMsg();
}

/* Pantalla «Mensajes con el autor» (menú › La app) */
async function vistaMensajes() {
  pintarNav("autor");
  cabecera("<b>Mensajes con el autor</b>");
  $("#vista").innerHTML = `
    <div class="saludo"><h1>Mensajes con el autor</h1>
      <p>¿Un fallo, una mejora, una duda? Escríbeselo. Te contesta aquí mismo.</p></div>
    <section class="tarjeta pad chat-tarjeta" id="chatAutor"></section>
    <p class="muted small chat-nota" id="chatNota">No pongas contraseñas ni tu clave de la IA.</p>`;
  montarChat($("#chatAutor"));
  try {
    const d = await api("/api/licencia");
    if (d.numero && $("#chatNota")) $("#chatNota").innerHTML = `Para el autor eres el <b>usuario nº ${Number(d.numero)}</b>: no se te piden nombre ni correo.
      Si quieres que sepa quién eres, díselo tú. No pongas contraseñas ni tu clave de la IA.`;
  } catch { /* se queda la nota corta */ }
}
