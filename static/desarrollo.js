"use strict";
/* © VicH. · autor y propietario. Todos los derechos reservados. */
/* ===== Practicar › Desarrollo (app/desarrollo.py): la app pregunta, tú escribes y la IA corrige punto por punto con una
   guía sacada de tus apuntes. Lo escrito se guarda solo. La nota es orientativa y no entra en Progreso. ===== */

const _DS_ESTADOS = {
  bien: { t: "Lo has puesto", i: "check" }, incompleto: { t: "A medias", i: "reloj" }, falta: { t: "Te ha faltado", i: "cerrar" },
  mal: { t: "Mal", i: "alerta" }, dudoso: { t: "Compruébalo tú (no cuenta)", i: "ayuda" }, guia: { t: "Tenía que llevar", i: "diana" },
};
const _dsUrl = (conv, id = "") => `/api/convocatorias/${encodeURIComponent(conv)}/desarrollo${id ? "/" + encodeURIComponent(id) : ""}`;
const _dsPalabras = (t) => (t.trim() ? t.trim().split(/\s+/).length : 0);
const _dsJson = (method, datos, extra = {}) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(datos), ...extra });
let _dsEnCurso = null;   // la respuesta que se está escribiendo

function _dsAyuda() {
  return ayudaIco(`<p>La app te hace una pregunta, tú escribes la respuesta y la IA la corrige <b>punto por punto</b>.</p>
    <p><b>De dónde sale la corrección:</b> antes de que escribas, la IA saca de <b>tus apuntes</b> los puntos que tiene que llevar
    una buena respuesta. Cada uno va con la frase literal que lo dice; el que no la tiene se descarta.</p>
    <p><b>Lo que dice la IA se comprueba:</b> si asegura que has puesto algo, tiene que señalar dónde. Si no lo señala, ese punto
    queda como «compruébalo tú» y no cuenta.</p>
    <p><b>La nota es orientativa.</b> Es la parte de los puntos que has puesto (los esenciales valen doble). Un tribunal valora
    también la exposición y otras cosas que la app no puede medir: por eso no entra en Progreso.</p>`, "Preguntas de desarrollo");
}

/* Lo que va en Practicar cuando se elige «Desarrollo» (lo llama vistaPracticar) */
function opcionesDesarrollo(caja, convId, c, notaTema) {
  const cfg = JSON.parse(localStorage.getItem("cfgDesarrollo") || "{}");
  let tipo = cfg.tipo === "entero" ? "entero" : "corta", tema = null;
  const p = (c.pruebas || []).find((x) => x.tipo === "desarrollo");
  const pintar = () => {
    const t = c.temas.find((x) => x.numero === tema);
    caja.innerHTML = `
      <div class="ds-cab">${ico("lapiz")}<b>Escribe y te lo corrige la IA</b>${_dsAyuda()}</div>
      ${p ? `<div class="ds-bases small"><b>Lo que dicen tus bases de «${esc(p.nombre)}»:</b> ${esc([p.descripcion, p.puntuacion].filter(Boolean).join(" · "))}${p.duracion_minutos ? ` · ${p.duracion_minutos} min` : ""}</div>`
        : `<div class="ds-bases small">Tus bases no piden una prueba de desarrollo. Aun así, escribir un tema es buena forma de estudiarlo.</div>`}
      <div><div class="etiqueta">¿Qué quieres escribir?</div>
        <div class="segmentado"><button data-ds-tipo="corta" class="${tipo === "corta" ? "sel" : ""}">Una pregunta corta</button>
          <button data-ds-tipo="entero" class="${tipo === "entero" ? "sel" : ""}">El tema entero</button></div>
        <p class="muted small ds-nota">${tipo === "corta" ? "Sobre un apartado del tema: 10-20 minutos." : "El enunciado es el título del tema, tal como está en tus bases."}</p></div>
      <div><div class="etiqueta">Tema</div>
        <div class="selector-temas">${c.temas.map((x) => `<button data-ds-tema="${x.numero}" class="${tema === x.numero ? "sel" : ""} ${notaTema(x.numero)}"
          title="Tema ${x.numero}: ${esc(x.titulo)}">${x.numero}</button>`).join("")}</div>
        <p class="muted small ds-nota">${t ? `<b>Tema ${t.numero}.</b> ${esc(t.titulo)}` : "Sin elegir: el que menos has practicado."}</p></div>
      <div class="empezar"><button class="btn btn-primario" id="dsEmpezar">${ico("diana")}Dame la pregunta</button>
        <span class="small" id="dsAviso" aria-live="polite"></span></div>
      <div id="dsLista"></div>`;
    caja.querySelectorAll("[data-ds-tipo]").forEach((b) => (b.onclick = () => { tipo = b.dataset.dsTipo; localStorage.setItem("cfgDesarrollo", JSON.stringify({ tipo })); pintar(); }));
    caja.querySelectorAll("[data-ds-tema]").forEach((b) => (b.onclick = () => { const n = Number(b.dataset.dsTema); tema = tema === n ? null : n; pintar(); }));
    const btn = caja.querySelector("#dsEmpezar"), av = caja.querySelector("#dsAviso");
    btn.onclick = async () => {
      caja.querySelectorAll("button").forEach((b) => (b.disabled = true));
      av.innerHTML = `<span class="spinner peq"></span> Preparando la pregunta y su guía de corrección… (un minuto; más si el tema aún no tiene apuntes)`;
      const aqui = location.hash;
      try {
        const d = await api(_dsUrl(convId), _dsJson("POST", { tema, tipo }));
        if (location.hash === aqui && av.isConnected) location.hash = `#/desarrollo/${encodeURIComponent(convId)}/${d.id}`;
      } catch (e) {
        caja.querySelectorAll("button").forEach((b) => (b.disabled = false));
        av.textContent = e.message; av.classList.add("ds-mal");
      }
    };
    pintarListaDesarrollo(caja.querySelector("#dsLista"), convId);
  };
  pintar();
}

async function pintarListaDesarrollo(caja, convId) {
  let d;
  try { d = await api(_dsUrl(convId)); } catch { return; }
  if (!d.respuestas.length) { caja.innerHTML = ""; return; }
  caja.innerHTML = `<div class="etiqueta">Tus respuestas (${d.respuestas.length})</div>
    <div class="historial ds-lista">${d.respuestas.slice(0, 30).map((r) => `
      <div class="ds-fila"><a class="tarjeta intento" href="#/desarrollo/${encodeURIComponent(convId)}/${esc(r.id)}">
        <div class="nota-chip pend">${r.nota != null ? num(r.nota, 1) : r.corregido ? "—" : ico("lapiz")}</div>
        <div><b>Tema ${r.tema}</b> · ${r.tipo === "entero" ? "tema entero" : "pregunta corta"}${r.corregido ? (r.nota != null ? " · orientativa" : " · sin nota") : " · <b>sin terminar</b>"}
          <div class="muted small ds-enun">${esc(r.enunciado)}</div>
          <div class="muted small">${fecha(r.creado)} · ${r.palabras} palabras</div></div>${ico("flecha")}</a>
        <button class="btn btn-fantasma btn-peq" data-ds-borrar="${esc(r.id)}" title="Borrar" aria-label="Borrar esta respuesta">${ico("papelera")}</button></div>`).join("")}</div>`;
  caja.querySelectorAll("[data-ds-borrar]").forEach((b) => (b.onclick = async () => {
    if (!confirm("¿Borrar esta pregunta y lo que escribiste? No se puede deshacer.")) return;
    try { await api(_dsUrl(convId, b.dataset.dsBorrar), { method: "DELETE" }); } catch (e) { alert(e.message); }
    pintarListaDesarrollo(caja, convId);
  }));
}

/* ---------------------------------------------------------------- escribir */
function limpiarDesarrollo() {
  if (!_dsEnCurso) return;
  const x = _dsEnCurso;
  _dsEnCurso = null;
  clearInterval(x.reloj); clearTimeout(x.envio);
  document.removeEventListener("visibilitychange", x.visible);
  x.guardar(true);
}
window.addEventListener("pagehide", () => _dsEnCurso?.guardar(true));

async function vistaDesarrollo(convId, id) {
  pintarNav("practicar");
  cabecera(`<a href="#/practicar">Practicar</a>${ico("flecha")}<b>Desarrollo</b>`);
  const d = await api(_dsUrl(convId, id));
  if (d.corregido) return _dsResultado(convId, d);
  const min = d.tipo === "entero" && d.prueba?.duracion_minutos;
  $("#vista").innerHTML = `
    <section class="tarjeta ds-pregunta">
      <div class="ds-chips"><span class="chip">Tema ${d.tema}</span><span class="chip">${d.tipo === "entero" ? "El tema entero" : "Pregunta corta"}</span>
        ${d.por_que_tema ? `<span class="chip">${esc(d.por_que_tema)}</span>` : ""}${d.repetida ? `<span class="chip">repetida</span>` : ""}</div>
      <h1>${esc(d.enunciado)}</h1>
      ${d.tipo === "corta" ? `<p class="muted small">Del tema: ${esc(d.titulo)}</p>` : ""}
      <p class="small">La guía de corrección tiene <b>${d.num_puntos} puntos</b>. Los verás al terminar.${d.parcial && d.tipo === "entero" ? " Con tu IA gratuita, la guía sale solo de la primera parte de los apuntes del tema." : ""}</p>
    </section>
    <section class="tarjeta ds-hoja">
      <textarea id="dsTexto" maxlength="30000" spellcheck="true" placeholder="Escribe aquí tu respuesta…${matchMedia("(pointer: coarse)").matches ? " (también puedes dictarla con el micrófono del teclado)" : ""}" aria-label="Tu respuesta">${esc(d.respuesta || "")}</textarea>
      <div class="ds-pie small"><span id="dsCuenta"></span><span>${ico("reloj")}<b id="dsReloj">0:00</b>${min ? ` de ${min} min` : ""}</span><span id="dsGuardado" class="muted" aria-live="polite"></span></div>
      <div class="ds-botones"><button class="btn btn-primario" id="dsCorregir">${ico("check")}Corregir</button>
        <button class="btn btn-sec" id="dsGuia" title="Sin nota: te corriges tú">${ico("diana")}Ver la guía y corregirme yo</button></div>
      <p class="small" id="dsAviso" aria-live="polite"></p>
    </section>`;
  const area = $("#dsTexto"), av = $("#dsAviso");
  const x = { base: d.segundos || 0, desde: Date.now(), ultimo: d.respuesta || "" };
  _dsEnCurso = x;
  const segundos = () => x.base + (x.desde ? (Date.now() - x.desde) / 1000 : 0);
  const contar = () => {
    $("#dsCuenta").textContent = `${_dsPalabras(area.value)} palabras`;
    area.style.height = "auto"; area.style.height = Math.max(260, area.scrollHeight + 4) + "px";
  };
  x.guardar = async (salir = false) => {
    if (x.cerrado || (area.value === x.ultimo && !salir)) return;
    const texto = area.value;
    const g = document.getElementById("dsGuardado");
    try {
      // keepalive solo admite 64 KB: con textos muy largos se envía normal
      await api(_dsUrl(convId, id), _dsJson("PUT", { respuesta: texto, segundos: segundos() }, { keepalive: salir && texto.length < 20000 }));
      x.ultimo = texto;
      if (g) g.textContent = "Guardado";
    } catch { if (g) g.textContent = "Sin guardar: lo intento otra vez"; clearTimeout(x.envio); if (!salir) x.envio = setTimeout(() => x.guardar(), 5000); }
  };
  area.oninput = () => { contar(); $("#dsGuardado").textContent = ""; clearTimeout(x.envio); x.envio = setTimeout(() => x.guardar(), 900); };
  x.reloj = setInterval(() => { const r = $("#dsReloj"); if (r) r.textContent = mmss(segundos()); }, 1000);
  x.visible = () => {   // con la app en segundo plano el tiempo se para
    if (document.hidden) { x.base = segundos(); x.desde = 0; x.guardar(true); } else if (!x.desde) x.desde = Date.now();
  };
  document.addEventListener("visibilitychange", x.visible);
  contar();
  const acabar = async (ruta, espera) => {
    const botones = [$("#dsCorregir"), $("#dsGuia")];
    botones.forEach((b) => (b.disabled = true)); area.readOnly = true; clearTimeout(x.envio);
    av.classList.remove("ds-mal"); av.innerHTML = `<span class="spinner peq"></span> ${espera}`;
    try {
      const r = await api(`${_dsUrl(convId, id)}/${ruta}`, _dsJson("POST", { respuesta: area.value, segundos: segundos() }));
      x.cerrado = true;
      if (_dsEnCurso === x) { limpiarDesarrollo(); _dsResultado(convId, r); window.scrollTo(0, 0); }
    } catch (e) {
      botones.forEach((b) => (b.disabled = false)); area.readOnly = false;
      av.textContent = `${e.message} Tu respuesta está guardada.`; av.classList.add("ds-mal");
    }
  };
  $("#dsCorregir").onclick = () => acabar("corregir", "Corrigiendo punto por punto… (hasta un minuto)");
  $("#dsGuia").onclick = () => { if (confirm("Verás los puntos que tenía que llevar y ya no la corregirá la IA. ¿Seguir?")) acabar("guia", "Abriendo la guía…"); };
}

/* ---------------------------------------------------------------- resultado */
function _dsResultado(convId, d) {
  const c = d.corregido, js = c.juicios || [], cuenta = (e) => js.filter((j) => j.estado === e).length;
  const partes = [["bien", "puesto", "puestos"], ["incompleto", "a medias", "a medias"], ["falta", "te ha faltado", "te han faltado"], ["mal", "mal", "mal"], ["dudoso", "sin comprobar", "sin comprobar"]]
    .map(([e, uno, varios]) => [e, cuenta(e), cuenta(e) === 1 ? uno : varios]).filter((x) => x[1]);
  const puntos = d.puntos.map((p, i) => {
    const j = js[i], e = j ? j.estado : "guia", E = _DS_ESTADOS[e];
    return `<div class="ds-punto ds-${e}">
      <div class="ds-et">${ico(E.i)}<b>${E.t}</b>${p.esencial ? `<span class="chip ds-esencial">esencial</span>` : ""}</div>
      <p class="ds-que">${esc(p.punto)}</p>
      ${j?.frase ? `<p class="ds-tuya small"><b>Tú:</b> «${esc(j.frase)}»</p>` : ""}
      ${j?.comentario ? `<p class="small">${esc(j.comentario)}</p>` : ""}
      <details ${["falta", "mal", "incompleto"].includes(e) ? "open" : ""}><summary class="small">Lo dice el texto</summary>
        <p class="ds-cita small">«${esc(p.cita)}»</p><p class="muted small">${esc(p.origen)}</p></details></div>`;
  }).join("");
  $("#vista").innerHTML = `
    <section class="tarjeta ds-pregunta">
      <div class="ds-chips"><span class="chip">Tema ${d.tema}</span><span class="chip">${mmss(d.segundos || 0)}</span><span class="chip">${_dsPalabras(d.respuesta)} palabras</span></div>
      <h1>${esc(d.enunciado)}</h1>
      ${c.nota != null ? `<div class="ds-nota-caja"><div class="ds-nota-num">${num(c.nota, 1)}</div><div><b>Nota orientativa</b> ${_dsAyuda()}
          <p class="muted small">Puntos de la guía que has puesto; los esenciales valen doble. No entra en Progreso.</p></div></div>`
        : c.sin_ia ? `<p class="small">Compara tu respuesta con los puntos de la guía. Sin nota: te corriges tú.</p>`
        : `<p class="small">La IA no ha podido señalar nada seguro en tu respuesta, así que no hay nota. Compárala tú con la guía.</p>`}
      ${partes.length ? `<div class="ds-barra">${partes.map(([e, n]) => `<i class="ds-${e}" style="flex:${n}"></i>`).join("")}</div>
        <p class="ds-leyenda small">${partes.map(([e, n, t]) => `<span><i class="ds-${e}"></i><b>${n}</b> ${t}</span>`).join("")}</p>` : ""}
      ${d.prueba?.puntuacion ? `<p class="muted small">Tus bases, sobre la nota de «${esc(d.prueba.nombre)}»: ${esc(d.prueba.puntuacion)}</p>` : ""}
    </section>
    ${c.errores.length ? `<section class="seccion" data-abierto><div class="titulo"><h2>Errores en lo que has escrito</h2></div>
      ${c.errores.map((e) => `<div class="tarjeta ds-punto ds-mal"><p class="ds-tuya small"><b>Tú:</b> «${esc(e.frase)}»</p>
        <p class="ds-que">${esc(e.correccion)}</p><p class="ds-cita small">«${esc(e.cita)}»</p><p class="muted small">${esc(e.origen)}</p></div>`).join("")}</section>` : ""}
    <section class="seccion" data-abierto><div class="titulo"><h2>Punto por punto</h2><span class="muted">${d.puntos.length}</span></div><div class="ds-puntos">${puntos}</div></section>
    ${c.consejos.length ? `<section class="seccion tarjeta ds-consejos"><h2>${ico("trofeo")}Para la próxima</h2><ul>${c.consejos.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></section>` : ""}
    <section class="seccion tarjeta ds-tu"><details><summary><b>Tu respuesta</b></summary><p class="ds-mia">${esc(d.respuesta) || "(en blanco)"}</p></details></section>
    <div class="ds-botones seccion"><button class="btn btn-primario" id="dsRepetir">${ico("atras")}Repetir esta pregunta</button>
      <a class="btn btn-sec" href="#/practicar">Volver a Practicar</a></div>
    <p class="small" id="dsAviso"></p>`;
  $("#dsRepetir").onclick = async () => {
    try { const r = await api(`${_dsUrl(convId, d.id)}/repetir`, { method: "POST" }); location.hash = `#/desarrollo/${encodeURIComponent(convId)}/${r.id}`; }
    catch (e) { $("#dsAviso").textContent = e.message; }
  };
}
