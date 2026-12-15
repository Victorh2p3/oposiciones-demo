"use strict";
/* © VicH. · autor y propietario. Todos los derechos reservados. */
/* ===== Escuchar los temas con el audio de Gemini Notebook, antes NotebookLM (app/audio.py)
   El usuario hace el audio de cada tema en la WEB de Gemini Notebook con SU cuenta de Google (la app no entra en su cuenta:
   no tiene API pública). La app móvil de Google no sirve: no acepta .txt y no deja guardar el audio como archivo.
   Asistente «Hacer el audio» (pintarAsistente): copiar apuntes → abrir la web → «Texto copiado» → Studio › Resumen de
   audio (español + instrucciones) → Descargar → «Añadir el audio descargado»: se guarda en el aparato y se escucha aquí.
   Reproducción: móvil = servicio de audio (AudioTemas.java vía window.OpoAudio: pantalla apagada, notificación y
   Android Auto); PC = <audio> del navegador. Los dos recuerdan por dónde ibas en cada tema. */

const AUDIO_MOVIL = typeof window.OpoAudio !== "undefined";
const VELOCIDADES = [0.8, 1, 1.2, 1.4, 1.6, 1.8, 2];
const NOTEBOOKLM = "https://notebooklm.google.com/";   // Gemini Notebook (antes NotebookLM); Google redirige si cambia

/* ---------------------------------------------------------------- PC: <audio> del navegador */
const oidoPC = {
  a: null, conv: "", n: 0, titulo: "", cola: [], error: "", guardado: 0,
  vel: Number(localStorage.getItem("audioVelocidad")) || 1,
  clave() { return `audioSeg-${this.conv}-${this.n}`; },
  guardar() { if (this.a && this.conv) localStorage.setItem(this.clave(), String(Math.floor(this.a.currentTime))); },

  escuchar(conv, n, titulo, cola) {
    if (!this.a) {
      this.a = new Audio();
      this.a.preload = "auto";
      this.a.ontimeupdate = () => { if (Date.now() - this.guardado > 5000) { this.guardado = Date.now(); this.guardar(); } };
      this.a.onpause = () => this.guardar();
      this.a.onended = () => { localStorage.removeItem(this.clave()); this.siguiente(); };
      this.a.onerror = () => { if (this.conv) this.error = "No se ha podido reproducir este audio."; };
    }
    this.guardar();
    Object.assign(this, { conv, n, titulo, error: "" });
    if (cola) this.cola = cola;
    this.a.src = `audio/tema-${String(n).padStart(2, "0")}.wav`;
    const seg = Number(localStorage.getItem(this.clave())) || 0;
    this.a.onloadedmetadata = () => { this.a.currentTime = Math.max(0, seg - 5); this.a.playbackRate = this.vel; };
    this.a.play().catch(() => { /* lo enseña onerror */ });
  },
  alternar() { if (!this.a) return; this.a.paused ? this.a.play() : this.a.pause(); },
  atras() { if (this.a) this.a.currentTime = Math.max(0, this.a.currentTime - 15); },
  adelante() { if (this.a) this.a.currentTime = Math.min(this.a.duration || 0, this.a.currentTime + 30); },
  ir(ms) { if (this.a) this.a.currentTime = ms / 1000; },
  saltar(d) {
    const i = this.cola.findIndex((t) => t.numero === this.n) + d;
    if (this.cola[i]) this.escuchar(this.conv, this.cola[i].numero, this.cola[i].titulo);
  },
  siguiente() { this.saltar(1); },
  anterior() { this.a && this.a.currentTime > 5 ? (this.a.currentTime = 0) : this.saltar(-1); },
  parar() { if (this.a) { this.guardar(); this.a.pause(); this.a.removeAttribute("src"); this.a.load(); } this.conv = ""; },
  velocidad(v) { this.vel = v; localStorage.setItem("audioVelocidad", v); if (this.a) this.a.playbackRate = v; },
  estado() {
    const a = this.a;
    return { activo: !!this.conv, id: this.conv ? `audio|${this.conv}|${this.n}` : "", error: this.error,
      sonando: !!a && !a.paused, cargando: !!a && this.conv && a.readyState < 2 && !this.error,
      titulo: this.titulo, pos: a ? a.currentTime * 1000 : 0, dur: a && isFinite(a.duration) ? a.duration * 1000 : 0,
      velocidad: this.vel };
  },
};

/* ---------------------------------------------------------------- móvil: servicio de audio (Java) */
const oidoMovil = {
  pedido: 0,
  escuchar(conv, n) { this.pedido = Date.now(); OpoAudio.escuchar(conv, n); },
  alternar() { OpoAudio.alternar(); }, atras() { OpoAudio.atras(); }, adelante() { OpoAudio.adelante(); },
  siguiente() { OpoAudio.siguiente(); }, anterior() { OpoAudio.anterior(); }, ir(ms) { OpoAudio.ir(ms); },
  parar() { this.pedido = 0; OpoAudio.parar(); }, velocidad(v) { OpoAudio.velocidad(v); },
  estado() {
    let e = {};
    try { e = JSON.parse(OpoAudio.estado()); } catch { /* sin estado */ }
    const id = e.id || "";
    const error = this.pedido && (id === "aviso" || e.error) ? e.error || e.titulo || "" : "";
    const esperando = this.pedido && !error && Date.now() - this.pedido < 20000 && !id.startsWith("audio|");
    return { activo: !!(id.startsWith("audio|") || esperando || error), id, error, sonando: !!e.sonando,
      cargando: esperando || !!e.cargando, titulo: e.titulo || "", pos: e.pos || 0, dur: e.dur || 0, velocidad: e.velocidad || 1 };
  },
};
const oido = AUDIO_MOVIL ? oidoMovil : oidoPC;

/* ---------------------------------------------------------------- barra de reproducción (abajo, en todas las pantallas) */
let relojAudio = null;
const sinTema = (titulo, n) => String(titulo || "").replace(new RegExp("^tema\\s*" + Number(n) + "\\s*[.:\\-–]?\\s*", "i"), "");
const minutos = (ms) => { const s = Math.floor((ms || 0) / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

/* Cascos bluetooth / salida de audio (solo en el APK nuevo: OpoAudio.salidaAudio). Abre el menú del sistema para
   elegir por dónde suena; si no lo hay, los ajustes de Bluetooth. */
const HAY_SALIDA = AUDIO_MOVIL && typeof window.OpoAudio?.salidaAudio === "function";
function elegirSalida(que = "") {
  let r = "nada";
  try { r = OpoAudio.salidaAudio(que); } catch { /* APK antiguo */ }
  const aviso = $("#avisoSalida");
  if (aviso) aviso.textContent = r === "bluetooth" ? "Enciende los cascos y conéctalos ahí; luego vuelve a la app."
    : r === "nada" ? "Este aparato no deja abrirlo desde la app: elige los cascos en la cortinilla de arriba (zona del reproductor)."
    : "Elige los cascos en la lista. Si no se abre nada, pulsa «Ajustes de Bluetooth».";
}
function lineaCascos() {
  return HAY_SALIDA ? `<div class="fila-cascos">${ico("auriculares")}<span class="small"><b>¿Cascos bluetooth?</b></span>
      <button class="btn btn-sec btn-peq" data-salida="">Elegir salida de audio</button>
      <button class="btn btn-fantasma btn-peq" data-salida="bluetooth">Ajustes de Bluetooth</button>
      <span class="muted small" id="avisoSalida"></span></div>` : "";
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-salida]");
  if (b) elegirSalida(b.dataset.salida);
});

function barraAudio() {
  let b = $("#reproductor");
  if (!b) {
    b = document.createElement("div");
    b.id = "reproductor"; b.className = "reproductor"; b.hidden = true;
    b.innerHTML = `
      <div class="rep-txt"><b id="repTitulo"></b><span class="muted small" id="repSub"></span></div>
      <div class="rep-linea"><span class="small muted" id="repPos">0:00</span>
        <input type="range" id="repBarra" min="0" max="1" step="1000" value="0" aria-label="Posición">
        <span class="small muted" id="repDur">0:00</span></div>
      <div class="rep-botones">
        <button class="btn btn-fantasma icono" data-a="anterior" title="Tema anterior" aria-label="Tema anterior">${ico("anterior")}</button>
        <button class="btn btn-fantasma salto" data-a="atras" title="Atrás 15 segundos" aria-label="Atrás 15 segundos">−15</button>
        <button class="btn btn-primario icono" data-a="alternar" id="repPlay" aria-label="Reproducir o pausar">${ico("play")}</button>
        <button class="btn btn-fantasma salto" data-a="adelante" title="Adelante 30 segundos" aria-label="Adelante 30 segundos">+30</button>
        <button class="btn btn-fantasma icono" data-a="siguiente" title="Tema siguiente" aria-label="Tema siguiente">${ico("siguiente")}</button>
        <select id="repVel" title="Velocidad" aria-label="Velocidad">${VELOCIDADES.map((v) => `<option value="${v}">${String(v).replace(".", ",")}×</option>`).join("")}</select>
        ${HAY_SALIDA ? `<button class="btn btn-fantasma icono" data-salida="" title="Cascos / salida de audio" aria-label="Elegir cascos o salida de audio">${ico("auriculares")}</button>` : ""}
      </div>
      <button class="btn btn-fantasma icono rep-cerrar" id="repCerrar" title="Cerrar el reproductor" aria-label="Parar y cerrar el reproductor">✕</button>`;
    document.body.appendChild(b);
    b.querySelectorAll("[data-a]").forEach((x) => (x.onclick = () => { oido[x.dataset.a](); refrescarAudio(); }));
    $("#repCerrar").onclick = cerrarReproductor;
    $("#repVel").onchange = (e) => oido.velocidad(Number(e.target.value));
    $("#repBarra").onchange = (e) => { oido.ir(Number(e.target.value)); refrescarAudio(); };
  }
  if (!relojAudio) relojAudio = setInterval(refrescarAudio, 1000);
  refrescarAudio();
}

let repCerrado = 0;   // cuándo se pulsó «Cerrar» (0 = no)

function cerrarReproductor() {
  try { oido.parar(); } catch { /* aunque falle, la barra se va */ }
  repCerrado = Date.now();
  refrescarAudio();
}

/* Al cambiar de oposición: si suena un tema de otra, se para y se cierra (su cola es de la anterior) */
function cerrarAudioDeOtra(convId) {
  const e = oido.estado();
  const conv = (e.id || "").split("|")[1];
  if (e.activo && conv && conv !== convId) cerrarReproductor();
}

function refrescarAudio() {
  const b = $("#reproductor");
  if (!b) return;
  const e = oido.estado();
  // Tras «Cerrar», la barra se esconde en el acto aunque Android tarde en contestar; si después vuelve a sonar
  // (coche, notificación), sale otra vez
  if (!e.activo) repCerrado = 0;
  if (repCerrado && (!e.sonando || Date.now() - repCerrado < 3000)) e.activo = false;
  b.hidden = !e.activo;
  document.body.classList.toggle("con-reproductor", e.activo);
  document.querySelectorAll("[data-oir]").forEach((x) => x.classList.toggle("sonando", e.sonando && e.id === `audio|${x.dataset.conv}|${x.dataset.oir}`));
  if (!e.activo) return;
  $("#repTitulo").textContent = e.error ? "No se puede escuchar" : e.cargando ? "Abriendo el audio…" : (e.titulo || "Tema");
  $("#repSub").textContent = e.error || "Repaso del tema en audio";
  $("#repPlay").innerHTML = ico(e.sonando ? "pausa" : "play");
  const barra = $("#repBarra");
  if (document.activeElement !== barra) { barra.max = String(Math.max(1, e.dur)); barra.value = String(e.pos); }
  $("#repPos").textContent = minutos(e.pos);
  $("#repDur").textContent = minutos(e.dur);
  const vel = $("#repVel");
  if (document.activeElement !== vel) vel.value = String(VELOCIDADES.reduce((a, v) => (Math.abs(v - e.velocidad) < Math.abs(a - e.velocidad) ? v : a), 1));
}

/* ---------------------------------------------------------------- pestaña «Escuchar» */
async function vistaEscuchar() {
  pintarNav("escuchar");
  cabecera(`<b>Escuchar</b>`);
  const lista = await api("/api/convocatorias");
  if (!lista.length) {
    $("#vista").innerHTML = `<div class="saludo"><h1>Escuchar los temas</h1></div>
      <div class="tarjeta vacio seccion"><div class="ico">${ico("archivo")}</div>
      <b>Primero necesitas una convocatoria</b>Sube las bases en <a href="#/">Inicio</a>.</div>`;
    return;
  }
  let convId = await oposicionActiva();
  if (!lista.some((c) => c.id === convId)) convId = lista[0].id;
  $("#vista").innerHTML = `<div class="saludo"><h1>Escuchar los temas</h1></div>
    ${barraActiva(lista.find((c) => c.id === convId), lista)}
    <section class="seccion tarjeta pad en-pestana" id="escuchar" data-no-plegar><p class="muted">Cargando los temas…</p></section>`;
  activarBarra(() => vistaEscuchar());
  await pintarEscuchar(convId);
}

/* ---------------------------------------------------------------- lista de temas (pestaña y ficha) */
function subirAudio(convId, n, archivo, alAvanzar) {
  return new Promise((ok, mal) => {
    const fd = new FormData(); fd.append("archivo", archivo);
    const x = new XMLHttpRequest();
    x.open("POST", `/api/convocatorias/${encodeURIComponent(convId)}/temas/${n}/audio`);
    x.upload.onprogress = (e) => e.lengthComputable && alAvanzar(Math.round((100 * e.loaded) / e.total));
    x.onload = () => {
      let d = {}; try { d = JSON.parse(x.responseText); } catch { /* sin cuerpo */ }
      x.status < 300 ? ok(d) : mal(new Error(d.detail || (x.status === 413 ? "El audio es demasiado grande (máximo 400 MB)." : `Error ${x.status}`)));
    };
    x.onerror = () => mal(new Error("No se ha podido subir el audio."));
    x.send(fd);
  });
}

/* Copiar texto: en el móvil con el portapapeles de Android (OpoAudio.copiar), en el PC con el del navegador */
async function copiarTexto(texto) {
  if (AUDIO_MOVIL && OpoAudio.copiar) { OpoAudio.copiar(texto); return; }
  try { await navigator.clipboard.writeText(texto); return; } catch { /* navegador sin permiso: plan B */ }
  const t = document.createElement("textarea");
  t.value = texto; t.style.position = "fixed"; t.style.opacity = "0";
  document.body.appendChild(t); t.select();
  const ok = document.execCommand("copy");
  t.remove();
  if (!ok) throw new Error("No se ha podido copiar");
}

/* Asistente «Hacer el audio» de un tema: un botón por paso, con los nombres de los botones de Gemini Notebook */
function pintarAsistente(caja, convId, t, instrucciones, alAnadir) {
  const base = `/api/convocatorias/${encodeURIComponent(convId)}/temas/${t.numero}`;
  localStorage.setItem(TEMA_ASIS, `${convId}|${t.numero}|${Date.now()}`);   // el audio que llegue después, para este tema
  caja.innerHTML = `
    <div class="asistente">
      <div class="asis-cab"><b>Hacer el audio del tema ${t.numero}</b><button class="btn btn-fantasma icono" data-cerrar aria-label="Cerrar">✕</button></div>
      <p class="small aviso-asis">${ico("info")}<span>Hazlo en el <b>navegador</b> (Chrome), no en la app de NotebookLM del móvil: la app no deja guardar el audio como archivo.</span></p>
      <ol class="pasos-asis">
        <li data-paso="1"><span class="num">1</span><div><b>Copia los apuntes del tema.</b>
          <div class="fila-asis"><button class="btn btn-sec" data-copiar-apuntes>${ico("check")}Copiar apuntes</button>
          ${AUDIO_MOVIL ? `<button class="btn btn-fantasma" data-enviar-nlm>${ico("subir")}o envíalos a la app NotebookLM</button>`
            : `<a class="btn btn-fantasma" href="${base}/notebooklm" download>o descárgalos (.txt)</a>`}</div>
          ${AUDIO_MOVIL ? `<span class="muted small">Si los envías a la app, el notebook se crea solo y aparece también en la web: sigue en el paso 3 desde Chrome.</span>` : ""}</div></li>
        <li data-paso="2"><span class="num">2</span><div><b>Abre Gemini Notebook</b> (antes NotebookLM) y entra con tu cuenta de Google.
          Pulsa <b>Crear un notebook nuevo</b> › <b>Texto copiado</b> › pega los apuntes › <b>Insertar</b>.
          <div class="fila-asis"><a class="btn btn-sec" href="${NOTEBOOKLM}" target="_blank" rel="noopener" data-abrir>Abrir Gemini Notebook</a></div></div></li>
        <li data-paso="3"><span class="num">3</span><div><b>Pide el audio.</b> A la derecha (o abajo, en <b>Studio</b>), pulsa el lápiz ✎ de
          <b>Resumen de audio</b>. En idioma elige <b>Español (España)</b>, pega estas instrucciones en el cuadro de la petición y pulsa <b>Generar</b>.
          <div class="fila-asis"><button class="btn btn-sec" data-copiar-instr>${ico("check")}Copiar instrucciones</button></div>
          <span class="muted small instr-nlm">${esc(instrucciones)}</span></div></li>
        <li data-paso="4"><span class="num">4</span><div><b>Descárgalo.</b> Tarda unos minutos. Cuando esté, pulsa el menú ⋮ del audio › <b>Descargar</b>.
          ${AUDIO_MOVIL ? `Al terminar, toca <b>Abrir</b> en el aviso de la descarga (o en Descargas, mantén pulsado el audio › <b>Compartir</b>) y elige <b>SimulaOpo</b>: el audio llega solo y se pone en este tema.`
            : `Se guarda en <b>Descargas</b> y <b>la app lo ve sola</b>: vuelve aquí y aparecerá arriba «Audio nuevo en Descargas» para añadirlo con un toque.`}</div></li>
        <li data-paso="5"><span class="num">5</span><div><b>¿No aparece?</b> Añádelo a mano:
          <div class="fila-asis"><button class="btn btn-sec" data-anadir="${t.numero}">${ico("subir")}Elegir el audio descargado</button></div></div></li>
      </ol>
      <p class="small" data-estado-asis></p>
      <p class="small muted">Lo que pegas en Gemini Notebook queda en tu cuenta de Google y se rige por sus condiciones: la app no envía nada, lo haces tú.
        El audio se guarda solo en este ${AUDIO_MOVIL ? "móvil" : "ordenador"}.</p>
    </div>`;
  const estado = (txt, error) => { const e = caja.querySelector("[data-estado-asis]"); e.style.color = error ? "var(--danger)" : ""; e.textContent = txt; };
  const hecho = (n) => caja.querySelector(`[data-paso="${n}"]`)?.classList.add("hecho");
  caja.querySelector("[data-cerrar]").onclick = () => { caja.innerHTML = ""; };
  caja.querySelector("[data-copiar-apuntes]").onclick = async () => {
    try {
      const r = await fetch(`${base}/notebooklm`);
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).detail || "No se han podido leer los apuntes");
      await copiarTexto(await r.text());
      hecho(1); estado("Apuntes copiados. Ahora el paso 2.");
    } catch (e) { estado(e.message, true); }
  };
  caja.querySelector("[data-abrir]").addEventListener("click", () => hecho(2));
  caja.querySelector("[data-enviar-nlm]")?.addEventListener("click", async (ev) => {   // móvil: Compartir › NotebookLM (como en Gemini Notebook)
    const b = ev.currentTarget;
    b.disabled = true;
    try {
      const r = await api(`${base}/enviar-notebook`, { method: "POST" });
      if (!window.OpoAudio?.compartir) throw new Error("Actualiza la app para poder compartir archivos (Ajustes › Buscar actualizaciones).");
      OpoAudio.compartir(JSON.stringify(r.archivos));
      hecho(1); hecho(2);
      estado("En el menú que aparece, toca NotebookLM. Luego abre Gemini Notebook en Chrome (paso 2) y sigue en el paso 3.");
    } catch (e) { estado(e.message, true); }
    b.disabled = false;
  });
  caja.querySelector("[data-copiar-instr]").onclick = async () => {
    try { await copiarTexto(instrucciones); hecho(3); estado("Instrucciones copiadas: pégalas en el cuadro de la petición del resumen de audio."); }
    catch { estado("No se han podido copiar: mantén pulsado el texto y cópialo.", true); }
  };
  caja.querySelector("[data-anadir]").onclick = () => { hecho(4); alAnadir(t.numero); };
  caja.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

async function pintarEscuchar(convId) {
  const caja = $("#escuchar");
  if (!caja) return;
  let d;
  try { d = await api(`/api/convocatorias/${encodeURIComponent(convId)}/audio`); } catch { caja.remove(); return; }
  const ai = await api("/api/audio-ia").catch(() => null);
  if (!$("#escuchar")) return;
  const auto = !ai || ai.modo !== "notebook";
  const enCola = {};   // tema → su entrada en la cola de audios con IA (de esta oposición)
  (ai?.cola || []).filter((x) => x.conv === convId).forEach((x) => (enCola[x.n] = x));
  const conAudio = d.temas.filter((t) => t.audio);
  // En modo Gemini Notebook, lo que esperaba a las voces de Gemini queda parado (no cuenta como en marcha)
  const enMarchaX = (x) => !["hecho", "error"].includes(x.fase) && (auto || x.fase !== "voz");
  const activo = (n) => enCola[n] && enMarchaX(enCola[n]);
  const enMarcha = (ai?.cola || []).filter(enMarchaX).length;
  const faltan = d.temas.filter((t) => (!t.audio || (auto && t.provisional)) && !activo(t.numero));
  const sinNada = d.temas.filter((t) => !t.audio && !activo(t.numero));
  const cid = esc(convId);
  const VL = ai?.voz_local ? (ai.nombre_voz_local || "la voz del aparato") : "";   // «la voz del móvil» / «del ordenador»
  const FASE = { espera: "En cola", apuntes: "Preparando apuntes…", guion: "Escribiendo el guion…",
    movil: `Leyendo con ${VL || "la voz del aparato"}…`, voz: "Poniendo las voces de Gemini…" };
  const chipCola = (x) => x.fase === "error"
    ? `<span class="chip ambar">${d.temas.find((t) => t.numero === x.n)?.provisional ? "Gemini no pudo mejorarlo" : "No se pudo hacer"}</span>`
    : ai?.ahora && ai.ahora.conv === convId && ai.ahora.n === x.n
    ? `<span class="chip azul trabajando"><span class="girando" aria-hidden="true"></span>${x.fase === "voz" && d.temas.find((t) => t.numero === x.n)?.provisional ? "Mejorando con Gemini…" : FASE[x.fase] || "Preparando…"}${x.fase === "voz" && x.total ? ` ${x.hechos}/${x.total}` : ""}</span>`
    : `<span class="chip">${ico("reloj")}En cola${x.fase === "voz" && x.total ? ` · voces ${x.hechos}/${x.total}` : x.fase !== "espera" ? " · a medias" : ""}</span>`;
  const chipProv = `<span class="chip" title="Audio provisional: se sustituye por uno mejor">${ico("auriculares")}${VL ? VL[0].toUpperCase() + VL.slice(1) : "Voz del aparato"}</span>`;
  // De dónde salió cada audio (app/audio.py: marca .ia = lo hizo la app con la IA; sin marca = lo añadiste tú, p. ej. de Gemini Notebook)
  const chipOrigen = (t) => t.ia ? `<span class="chip azul" title="Lo hizo la app con la IA">Hecho con IA</span>`
    : `<span class="chip verde" title="Audio que añadiste tú (normalmente el de Gemini Notebook)">Gemini Notebook</span>`;
  const nNotebook = conAudio.filter((t) => !t.ia && !t.provisional).length, nIA = conAudio.filter((t) => t.ia && !t.provisional).length;
  const nProv = conAudio.filter((t) => t.provisional).length;
  const resumenAudios = `<p class="small resumen-audios"><b>Con audio: ${conAudio.length} de ${d.temas.length} temas</b>${conAudio.length
    ? ` · <span class="chip verde">Gemini Notebook: ${nNotebook}</span>${nIA ? ` <span class="chip azul">Hecho con IA: ${nIA}</span>` : ""}${nProv ? ` <span class="chip">Provisional: ${nProv}</span>` : ""}`
    : ""}</p>`;
  // El porqué, a la vista (en la tablet no hay «pasar el ratón por encima»)
  const motivoCola = (x) => !x || !x.error || x.fase === "hecho" || (!auto && /voces de Gemini/.test(x.error)) ? ""
    : `<p class="small motivo-ia${x.fase === "error" ? " mal" : ""}">${ico("alerta")}<span>${esc(x.error)}${x.fase === "error" ? ""
        : ` <b>Lo intentará otra vez en unos minutos (intento ${(x.fallos || 0) + 1} de 3).</b>`}</span></p>`;
  // Nivel de los apuntes y audios (Ajustes; app/niveles.py): el elegido y el de cada audio hecho por la app
  const NIV = ai?.niveles || { boe: "Texto del BOE", esquema: "Esquema", fiel: "Resumen fiel", explicado: "Explicado" };
  const lineaNivel = `<p class="small">Nivel: <b>${esc(NIV[ai?.nivel] || NIV.explicado)}</b>
      <span class="muted">(del texto literal del BOE a la explicación completa; <a href="#/ajustes">cámbialo en Ajustes</a>)</span></p>`;
  const chipNivel = (t) => t.nivel && t.nivel !== "explicado" ? `<span class="chip" title="Nivel de este audio">${esc(NIV[t.nivel] || t.nivel)}</span>` : "";
  const hora = (ms) => (ms ? new Date(ms).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }) : "");
  const horaVuelta = hora(ai?.espera_hasta), horaVoz = hora(ai?.espera_voz_hasta);
  // Qué está haciendo la cola EN ESTE MOMENTO (app/audio_ia.py: «ahora» y «proximo»), con barra
  const trab = ai?.ahora, trabAqui = trab && trab.conv === convId ? enCola[trab.n] : null;
  const hace = (ms) => { const s = Math.max(0, Math.round((Date.now() - ms) / 1000)); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`; };
  const quedan = (ms) => Math.max(1, Math.round((ms - Date.now()) / 1000));
  const barraTrabajo = !(auto ? ai?.pendientes : enMarcha) ? ""
    : trab ? (() => {
        const x = trabAqui || {}, pct = x.fase === "voz" && x.total ? Math.round((100 * x.hechos) / x.total) : null;
        const tit = trabAqui ? `Trabajando ahora en el tema ${trab.n}` : "Trabajando ahora en un tema de otra oposición";
        const que = trabAqui ? (x.fase === "voz" && d.temas.find((t) => t.numero === x.n)?.provisional ? "Mejorando con Gemini" : (FASE[x.fase] || "Preparando…").replace(/…$/, "")) : "";
        return `<div class="trabajo-ia" role="status"><div class="trabajo-txt"><span class="girando" aria-hidden="true"></span>
          <span><b>${tit}</b>${que ? ` · ${esc(que)}${x.fase === "voz" && x.total ? ` (trozo ${x.hechos + 1} de ${x.total})` : ""}` : ""}
          <span class="muted"> · desde hace ${hace(trab.desde)}</span></span></div>
          <div class="barra-trabajo${pct === null ? " indet" : ""}"><i style="width:${pct === null ? 35 : Math.max(4, pct)}%"></i></div></div>`;
      })()
    : (auto ? ai.esperando && (ai.esperando_voz || !(ai.cola || []).some((x) => x.fase === "voz")) : ai.esperando)
      ? `<div class="trabajo-ia pausa" role="status"><div class="trabajo-txt">${ico("reloj")}<span><b>En pausa</b> hasta las ${hora(Math.min(...[ai.espera_hasta, ai.espera_voz_hasta].filter(Boolean)))}: ahora no está trabajando en ningún tema. Seguirá sola.</span></div>
          <div class="barra-trabajo parada"><i style="width:100%"></i></div></div>`
      : `<div class="trabajo-ia espera" role="status"><div class="trabajo-txt">${ico("reloj")}<span><b>Entre un paso y otro</b>${ai?.proximo ? ` · el siguiente empieza en unos ${quedan(ai.proximo)} s` : ""} <span class="muted">(la IA gratuita admite pocas peticiones por minuto)</span></span></div>
          <div class="barra-trabajo indet lenta"><i style="width:20%"></i></div></div>`;
  caja.innerHTML = `
    <h2 class="tit-ex h-ico" style="--h:#8b6cf0">${ico("auriculares")}Escuchar los temas</h2>
    ${lineaCascos()}
    <div id="audiosListos"></div>
    ${auto ? `
    <p class="small con-ayuda">Cada tema, explicado como un pódcast. ${ayudaIco(`<p>Cada tema, explicado como un pódcast con dos voces. <b>La app los hace sola con la IA gratuita</b>, tema a tema, y los guarda:
      cada audio se hace una sola vez y luego se escucha sin internet${AUDIO_MOVIL ? ", con la pantalla apagada y en el coche (Android Auto)" : ""}.</p>
      ${VL ? `<p><b>Primero</b> lo lee ${VL} (listo en un par de minutos, gratis y sin límite) y <b>después</b>, cuando haya cupo, Gemini lo cambia por voces mucho más naturales.</p>` : ""}
      <p>Recuerda por dónde ibas. <a href="#/ajustes">¿Prefieres hacerlos tú con Gemini Notebook? Cámbialo en Ajustes.</a></p>`, "Cómo se hacen los audios")}</p>
    <div class="panel-ia-audio">
      ${lineaNivel}
      ${!ai?.clave ? `<p class="small aviso-asis">${ico("alerta")}<span>Para las voces buenas falta tu clave de <b>Gemini</b> (gratis): ponla en <a href="#/ajustes">Ajustes</a>.${VL ? ` Mientras, se hacen con ${VL}.` : ""}</span></p>` : ""}
      ${ai?.pendientes ? `<p class="small"><b>${ai.esperando ? `En pausa hasta las ${horaVuelta}` : "Haciendo audios"}</b> · ${ai.pendientes} ${ai.pendientes === 1 ? "tema" : "temas"} en cola.
          ${ai.esperando ? esc(ai.motivo || "") + " Seguirá sola." : "Puedes seguir usando la app; la cola avanza mientras la app esté abierta o en segundo plano."}</p>` : ""}
      ${barraTrabajo}
      ${ai?.esperando_voz ? `<p class="small"><b>Voces de Gemini en pausa hasta las ${horaVoz}.</b> ${esc(ai.motivo_voz || "")}
          ${VL ? `Mientras, los temas se escuchan con ${VL}; luego se mejoran solos.` : "Seguirá sola."}</p>` : ""}
      <div class="fila-asis">
        ${faltan.length ? `<button class="btn btn-primario" data-ia-todos>${ico("auriculares")}Hacer ${faltan.length === d.temas.length ? "todos los audios" : `los ${faltan.length} audios que faltan`}</button>` : ""}
        ${ai?.pendientes ? `<button class="btn btn-fantasma" data-ia-parar>Parar la cola</button>` : ""}
      </div>
    </div>` : `
    <p class="small con-ayuda">Cada tema, explicado como un pódcast: pulsa <b>Hacer el audio</b> en un tema. ${ayudaIco(`<p>El audio lo haces tú con <b>Gemini Notebook</b> (antes NotebookLM, de Google,
      gratis con tu cuenta) a partir de tus apuntes, y aquí lo escuchas${AUDIO_MOVIL ? " también con la pantalla apagada y en el coche (Android Auto)" : ""}.</p>
      <p>Pulsa <b>Hacer el audio</b> en un tema y sigue los pasos. Recuerda por dónde ibas en cada tema.</p>
      <p><a href="#/ajustes">¿Prefieres que la app los haga sola? Cámbialo en Ajustes.</a></p>`, "Cómo se hacen los audios")}</p>
    ${lineaNivel}
    ${VL ? `<div class="panel-ia-audio">
      <p class="small">¿Lo quieres escuchar ya? La app puede leer cada tema con <b>${VL}</b> (gratis, en un par de minutos).
        Es provisional: cuando añadas el audio de Gemini Notebook, lo sustituye.</p>
      ${enMarcha ? `<p class="small"><b>${ai.esperando ? `En pausa hasta las ${horaVuelta}` : "Haciendo audios"}</b> · ${enMarcha} en cola. ${ai.esperando ? esc(ai.motivo || "") : ""}</p>` : ""}
      ${barraTrabajo}
      <div class="fila-asis">
        ${sinNada.length ? `<button class="btn btn-sec" data-ia-todos>${ico("auriculares")}Leer ${sinNada.length === d.temas.length ? "todos" : `los ${sinNada.length} que faltan`} con ${VL}</button>` : ""}
        ${enMarcha ? `<button class="btn btn-fantasma" data-ia-parar>Parar</button>` : ""}
      </div>
    </div>` : ""}`}
    ${ayudaLinea(`<a href="#/notebook">Ve a Gemini Notebook</a> (también en el menú): un asistente te guía paso a paso y los tests sacarán preguntas también de ahí.`, "¿Quieres guías de estudio y resúmenes?")}
    ${resumenAudios}
    <div class="lista-esc">${d.temas.map((t) => `
      <div class="item-esc${trab && trab.conv === convId && trab.n === t.numero ? " trabajando" : ""}" data-item="${t.numero}">
        <div><b>Tema ${t.numero}</b> <span class="muted">${esc(sinTema(t.titulo, t.numero))}</span></div>
        <span class="acciones-esc">
        ${t.audio ? `<button class="btn btn-sec" data-oir="${t.numero}" data-conv="${cid}" data-tit="${esc(sinTema(t.titulo, t.numero))}">${ico("play")}Escuchar</button>
            ${t.provisional ? chipProv : chipOrigen(t)}${chipNivel(t)}
            ${activo(t.numero) ? chipCola(enCola[t.numero])
              : auto && t.provisional ? (enCola[t.numero]?.fase === "error" ? chipCola(enCola[t.numero]) : "") + ` <button class="btn btn-fantasma" data-ia-mejorar="${t.numero}" title="Cambiar la voz del aparato por las voces de Gemini">Mejorar con Gemini</button>`
              : t.provisional ? `<button class="btn btn-fantasma" data-hacer="${t.numero}" title="Hacer el audio bueno con Gemini Notebook">Hacer con Notebook</button>`
              : auto ? `<button class="btn btn-fantasma" data-ia-rehacer="${t.numero}" title="Volver a hacer este audio con la IA">Rehacer</button>` : ""}
            <button class="btn btn-fantasma icono" data-quitar="${t.numero}" title="Quitar el audio (${t.mb} MB)" aria-label="Quitar el audio">${ico("papelera")}</button>`
          : auto ? (enCola[t.numero] ? chipCola(enCola[t.numero]) + (enCola[t.numero].fase === "error" ? ` <button class="btn btn-fantasma" data-ia="${t.numero}">Reintentar</button>` : "")
              : `<button class="btn btn-sec" data-ia="${t.numero}">${ico("auriculares")}Hacer con IA</button>`)
          : activo(t.numero) ? chipCola(enCola[t.numero])
          : t.apuntes ? `<button class="btn btn-sec" data-hacer="${t.numero}">${ico("auriculares")}Hacer el audio</button>
            ${VL ? `<button class="btn btn-fantasma" data-ia="${t.numero}" title="Lo lee ${VL}: gratis, en un par de minutos; el de Notebook lo sustituye">Escuchar ya (provisional)</button>` : ""}
            <button class="btn btn-fantasma" data-anadir="${t.numero}">${ico("subir")}Añadir audio</button>`
          : `<button class="btn btn-fantasma" data-prep="${t.numero}">Preparar apuntes</button>
            ${VL ? `<button class="btn btn-fantasma" data-ia="${t.numero}" title="Lo lee ${VL}: gratis, en un par de minutos; el de Notebook lo sustituye">Escuchar ya (provisional)</button>` : ""}`}
        </span>
      </div>
      ${t.audio ? `<p class="small cob-audio${coberturaAudio(t).completo ? " completo" : ""}">${ico("info")}<span>${esc(coberturaAudio(t).largo)}</span></p>` : ""}
      ${motivoCola(enCola[t.numero])}
      <div class="hueco-asis" data-asis="${t.numero}"></div>`).join("")}</div>
    <input type="file" id="archivoAudio" accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac,.flac,.webm" hidden>
    <p id="escEstado" class="small"></p>
    ${AUDIO_MOVIL ? `<details class="ayuda-coche"><summary>${ico("info")}Escucharlo en el coche (Android Auto)</summary>
      <ol class="small">
        <li>Conecta el móvil al coche y abre <b>SimulaOpo</b> en la pantalla del coche, entre las apps de audio. Ahí salen los temas con audio de la oposición que estás preparando.</li>
        <li>Si no aparece: esta app no se instala desde Google Play y Android Auto la esconde. En el móvil abre <b>Ajustes › Android Auto</b>, toca 10 veces <b>Versión</b> (abajo del todo) y acepta; luego en el menú ⋮ › <b>Ajustes para desarrolladores</b> activa <b>Fuentes desconocidas</b>. Solo hay que hacerlo una vez.</li>
        <li>Mientras conduces, usa solo los mandos del coche o del volante.</li>
      </ol></details>` : ""}`;

  const estado = (txt, error) => { const e = $("#escEstado"); if (e) { e.style.color = error ? "var(--danger)" : ""; e.textContent = txt; } };
  const input = $("#archivoAudio");
  let temaSubida = 0;
  const elegirAudio = (n) => { temaSubida = n; input.value = ""; input.click(); };
  input.onchange = async () => {
    const f = input.files[0];
    if (!f || !temaSubida) return;
    caja.querySelectorAll("button").forEach((x) => (x.disabled = true));
    const enAsis = caja.querySelector(`[data-asis="${temaSubida}"] [data-estado-asis]`);
    const avisar = (txt, error) => { if (enAsis) { enAsis.style.color = error ? "var(--danger)" : ""; enAsis.textContent = txt; } estado(txt, error); };
    try {
      await subirAudio(convId, temaSubida, f, (p) => avisar(`Guardando el audio del tema ${temaSubida}… ${p} %`));
      await pintarEscuchar(convId);
      estado(`Audio del tema ${temaSubida} guardado. Pulsa «Escuchar».`);
    } catch (e) {
      avisar(e.message, true);
      caja.querySelectorAll("button").forEach((x) => (x.disabled = false));
    }
  };
  caja.querySelectorAll("[data-oir]").forEach((b) => (b.onclick = () => {
    barraAudio();
    oido.escuchar(convId, Number(b.dataset.oir), `Tema ${b.dataset.oir} · ${b.dataset.tit}`,
      conAudio.map((t) => ({ numero: t.numero, titulo: `Tema ${t.numero} · ${sinTema(t.titulo, t.numero)}` })));
    refrescarAudio();
  }));
  caja.querySelectorAll("[data-hacer]").forEach((b) => (b.onclick = () => {
    caja.querySelectorAll("[data-asis]").forEach((h) => (h.innerHTML = ""));   // un asistente abierto a la vez
    const t = d.temas.find((x) => x.numero === Number(b.dataset.hacer));
    pintarAsistente(caja.querySelector(`[data-asis="${t.numero}"]`), convId, t, d.instrucciones || "", elegirAudio);
  }));
  caja.querySelectorAll(".item-esc [data-anadir]").forEach((b) => (b.onclick = () => elegirAudio(Number(b.dataset.anadir))));
  caja.querySelectorAll("[data-quitar]").forEach((b) => (b.onclick = async () => {
    if (!confirm(`¿Quitar el audio del tema ${b.dataset.quitar}? Podrás volver a añadirlo.`)) return;
    if (oido.estado().id === `audio|${convId}|${b.dataset.quitar}`) oido.parar();
    try {
      await api(`/api/convocatorias/${encodeURIComponent(convId)}/temas/${b.dataset.quitar}/audio`, { method: "DELETE" });
      await pintarEscuchar(convId);
    } catch (e) { estado(e.message, true); }
  }));
  // Audios con IA (modo automático): encolar, rehacer, parar; y la lista se refresca sola mientras haya cola
  const encolar = async (temas, rehacer = false) => {
    try {
      const r = await api(`/api/convocatorias/${encodeURIComponent(convId)}/audio-ia`, { method: "POST",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ temas, rehacer }) });
      await pintarEscuchar(convId);
      estado(r.anadidos ? `Añadidos ${r.anadidos} ${r.anadidos === 1 ? "tema" : "temas"} a la cola. Se irán haciendo solos; cada uno tarda unos minutos.` : "Esos temas ya estaban en la cola.");
    } catch (e) { estado(e.message, true); }
  };
  caja.querySelector("[data-ia-todos]")?.addEventListener("click", () => encolar([]));
  caja.querySelectorAll("[data-ia]").forEach((b) => (b.onclick = () => encolar([Number(b.dataset.ia)])));
  caja.querySelectorAll("[data-ia-mejorar]").forEach((b) => (b.onclick = () => encolar([Number(b.dataset.iaMejorar)])));   // reutiliza el guion
  caja.querySelectorAll("[data-ia-rehacer]").forEach((b) => (b.onclick = () => {
    if (confirm(`¿Volver a hacer el audio del tema ${b.dataset.iaRehacer}? El actual se sustituye cuando el nuevo esté listo.`)) encolar([Number(b.dataset.iaRehacer)], true);
  }));
  caja.querySelector("[data-ia-parar]")?.addEventListener("click", async () => {
    if (!confirm("¿Parar la cola? Los audios ya hechos se quedan; los pendientes no se harán.")) return;
    try { await api("/api/audio-ia", { method: "DELETE" }); await pintarEscuchar(convId); } catch (e) { estado(e.message, true); }
  });
  clearTimeout(window._relojAudioIA);
  if (enMarcha) {
    window._relojAudioIA = setTimeout(() => { if (caja.isConnected && !caja.querySelector(".asistente")) pintarEscuchar(convId); }, trab || ai?.proximo ? 4000 : 20000);
  }
  caja.querySelectorAll("[data-prep]").forEach((b) => (b.onclick = async () => {
    caja.querySelectorAll("[data-prep]").forEach((x) => (x.disabled = true));
    estado(`Preparando los apuntes del tema ${b.dataset.prep} con la IA… Puede tardar 1–2 minutos; no cierres la app.`);
    try {
      await api(`/api/convocatorias/${encodeURIComponent(convId)}/temas/${b.dataset.prep}/apuntes`, { method: "POST" });
      await pintarEscuchar(convId);
    } catch (e) {
      estado(e.message, true);
      caja.querySelectorAll("[data-prep]").forEach((x) => (x.disabled = false));
    }
  }));
  LISTOS_CTX = { convId, temas: d.temas };
  pintarListos();
  barraAudio();
}

/* ===== Recoger el audio solo (7-dic-2026; app/audio.py: listos)
   PC: el audio que acabas de descargar de Gemini Notebook en Descargas aparece aquí para añadirlo con un toque.
   Móvil: «Abrir» en el aviso de descarga de Chrome (o Compartir) › SimulaOpo; MainActivity lo copia y llama a audioRecibido(). */
let LISTOS_CTX = null;
const TEMA_ASIS = "opoAudioTema";   // el tema del último asistente «Hacer el audio» abierto: «conv|n|hora»
function temaAsistente(convId) {
  const [c, n, h] = (localStorage.getItem(TEMA_ASIS) || "").split("|");
  return c === convId && Date.now() - Number(h) < 6 * 3600 * 1000 ? Number(n) : 0;
}
async function pintarListos() {
  const caja = $("#audiosListos");
  clearTimeout(window._relojListos);
  if (!caja || !LISTOS_CTX) return;
  const { convId, temas } = LISTOS_CTX;
  let r;
  try { r = await api("/api/audio-listos"); } catch { return; }
  if (!$("#audiosListos") || LISTOS_CTX.convId !== convId) return;
  const lista = r.listos || [];
  const firma = JSON.stringify(lista.map((x) => x.id));
  if (caja.dataset.firma !== firma || !lista.length) {   // no se repinta si no cambia (no perder lo elegido)
    caja.dataset.firma = firma;
    const cuando = (m) => (m < 1 ? "ahora mismo" : m < 60 ? `hace ${m} min` : `hace ${Math.floor(m / 60)} h`);
    caja.innerHTML = lista.map((x) => {
      const sug = temas.some((t) => t.numero === x.tema) ? x.tema : temaAsistente(convId);
      return `<div class="aviso info audio-listo" data-listo="${esc(x.id)}">${ico("auriculares")}<div>
        <b>${x.id === "recibido" ? "Audio recibido" : "Audio nuevo en Descargas"}</b>: «${esc(x.nombre)}»
        <span class="muted small">· ${x.mb} MB · ${cuando(x.hace_min)}</span>
        <div class="fila-asis"><label class="small">Es del
          <select data-tema-listo>${sug ? "" : `<option value="">elige el tema…</option>`}${temas.map((t) =>
            `<option value="${t.numero}"${t.numero === sug ? " selected" : ""}>Tema ${t.numero}${t.audio && !t.provisional ? " (ya tiene audio)" : ""} · ${esc(sinTema(t.titulo, t.numero)).slice(0, 50)}</option>`).join("")}</select></label>
          <button class="btn btn-primario" data-poner-listo>${ico("check")}Añadirlo</button>
          <button class="btn btn-fantasma" data-quitar-listo>${x.id === "recibido" ? "Descartar" : "No es de la app"}</button></div>
        <p class="small" data-estado-listo></p></div></div>`;
    }).join("");
    caja.querySelectorAll("[data-listo]").forEach((el) => {
      const id = el.dataset.listo;
      const aviso = (t, mal) => { const e = el.querySelector("[data-estado-listo]"); e.style.color = mal ? "var(--danger)" : ""; e.textContent = t; };
      el.querySelector("[data-poner-listo]").onclick = async () => {
        const n = Number(el.querySelector("[data-tema-listo]").value);
        if (!n) { aviso("Elige primero de qué tema es.", true); return; }
        const t = temas.find((x) => x.numero === n);
        if (t?.audio && !t.provisional && !confirm(`El tema ${n} ya tiene audio. ¿Cambiarlo por este?`)) return;
        el.querySelectorAll("button,select").forEach((b) => (b.disabled = true));
        aviso("Guardando el audio… (los largos tardan unos segundos)");
        try {
          const res = await api(`/api/convocatorias/${encodeURIComponent(convId)}/temas/${n}/audio-listo?id=${encodeURIComponent(id)}`, { method: "POST" });
          localStorage.removeItem(TEMA_ASIS);
          await pintarEscuchar(convId);
          const e = $("#escEstado");
          if (e) { e.style.color = ""; e.textContent = `Audio del tema ${n} añadido (${res.mb} MB). Pulsa «Escuchar».`; }
        } catch (e) { aviso(e.message, true); el.querySelectorAll("button,select").forEach((b) => (b.disabled = false)); }
      };
      el.querySelector("[data-quitar-listo]").onclick = async () => {
        try { await api(`/api/audio-listos?id=${encodeURIComponent(id)}`, { method: "DELETE" }); caja.dataset.firma = ""; pintarListos(); }
        catch (e) { aviso(e.message, true); }
      };
    });
  }
  // En el PC se mira Descargas cada 8 s mientras se ve esta pantalla (el audio llega solo al terminar la descarga)
  if (!AUDIO_MOVIL) window._relojListos = setTimeout(() => { if (!document.hidden) pintarListos(); else pintarListosLuego(); }, 8000);
}
function pintarListosLuego() {
  const volver = () => { document.removeEventListener("visibilitychange", volver); if (!document.hidden) pintarListos(); };
  document.addEventListener("visibilitychange", volver);
}
window.audioRecibido = () => { if ($("#audiosListos")) { $("#audiosListos").dataset.firma = ""; pintarListos(); } else setTimeout(window.audioRecibido, 1500); };
document.addEventListener("visibilitychange", () => { if (!document.hidden && $("#audiosListos")) pintarListos(); });
