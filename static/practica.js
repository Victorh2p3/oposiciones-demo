"use strict";
/* © VicH. · autor y propietario. Todos los derechos reservados. */
/* ===== Practicar: configuración, examen, corrección y revisión =====
   Usa las utilidades de app.js ($, esc, ico, api, pintarNav, cabecera). */

const MODOS = {
  temas: { nombre: "Test por temas", icono: "diana" },
  simulacro: { nombre: "Simulacro de examen", icono: "reloj" },
  supuesto: { nombre: "Supuesto práctico", icono: "libro" },
  completo: { nombre: "Examen completo", icono: "trofeo" },
  desarrollo: { nombre: "Desarrollo", icono: "lapiz" },   // escribir la respuesta (desarrollo.js)
  real: { nombre: "Examen real", icono: "archivo" },   // exámenes de otros años (se lanzan desde la ficha)
};
const DIFICULTADES = {
  auto: { nombre: "Automática", texto: "Según tu nivel en cada tema: empieza en Normal y sube a Difícil y a Máxima cuando aciertas el 75 % o más (y baja si fallas mucho)." },
  normal: { nombre: "Normal", texto: "Mezcla preguntas fáciles, medias y difíciles." },
  dificil: { nombre: "Difícil", texto: "Plazos, cifras, excepciones y matices, con opciones muy parecidas entre sí." },
  maxima: { nombre: "Máxima", texto: "Preguntas que combinan varias normas y casos que obligan a razonar. Para cuando ya vas bien preparado." },
};
const num = (x, d = 2) => Number(x).toLocaleString("es-ES", { maximumFractionDigits: d });
const fecha = (iso) => new Date(iso).toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

let examen = null; // estado del test en curso

/* Al salir de un test sin entregar se guarda en la app (respuestas, pregunta y tiempo) y el reloj se para:
   se sigue después desde «Tests sin terminar». */
function limpiarExamen() {
  if (examen?.t && !examen.entregado) guardarExamen(true, true);
  if (examen?.reloj) clearInterval(examen.reloj);
  if (examen?.autoguardado) clearInterval(examen.autoguardado);
  if (examen?.envio) clearTimeout(examen.envio);
  if (examen?.sondeo) clearTimeout(examen.sondeo);
  if (examen?.visibilidad) document.removeEventListener("visibilitychange", examen.visibilidad);
  examen = null;
  document.onkeydown = null;
}
window.addEventListener("pagehide", () => { if (examen?.t && !examen.entregado) guardarExamen(true, true); });

/* ---------------------------------------------------------------- configuración */
async function vistaPracticar() {
  pintarNav("practicar");
  cabecera(`<b>Practicar</b>`);
  const lista = await api("/api/convocatorias");
  if (!lista.length) {
    $("#vista").innerHTML = `<div class="saludo"><h1>Practicar</h1></div>
      <div class="tarjeta vacio seccion"><div class="ico">${ico("archivo")}</div>
      <b>Primero necesitas una convocatoria</b>Sube las bases en <a href="#/">Inicio</a>.</div>`;
    return;
  }
  let convId = await oposicionActiva();
  if (!lista.some((c) => c.id === convId)) convId = lista[0].id;

  const cfg = JSON.parse(localStorage.getItem("cfgPractica") || "{}");
  const estado = { modo: cfg.modo || "temas", temas: new Set(cfg.temas || []), num: cfg.num || 20, dificultad: cfg.dificultad || "auto", origen: cfg.origen || "mixto" };

  const pintar = async () => {
    const [c, res, prog, fmt] = await Promise.all([api("/api/convocatorias/" + convId), api(`/api/convocatorias/${convId}/resultados`),
      api(`/api/convocatorias/${encodeURIComponent(convId)}/progreso`).catch(() => null),
      api(`/api/convocatorias/${encodeURIComponent(convId)}/formato`).catch(() => null)]);
    const validos = new Set(c.temas.map((t) => t.numero));
    estado.temas = new Set([...estado.temas].filter((n) => validos.has(n)));
    const listos = new Set(res.apuntes);
    const pTest = c.pruebas.find((p) => p.tipo === "test") || c.pruebas[0] || {};
    const pSup = c.pruebas.find((p) => p.tipo === "supuesto_practico");
    // Formato de cada prueba (de las bases o puesto por ti) y lo que falta preguntar: /formato (practica.regla_de_prueba)
    const fT = fmt?.test || { faltan: [], opciones: pTest.opciones_por_pregunta || 4, penal_num: 0, nota_minima: 5 };
    const fS = fmt?.supuesto || fT;
    const minutos = (r) => (r.sin_tiempo ? "sin límite de tiempo" : r.duracion_min ? `${r.duracion_min} min` : "");
    const datosFmt = (r) => ({ total: r.num_preguntas, reserva_duda: r.reserva_duda });
    const deReserva = (r) => (r.num_reserva ? ` (sin las ${r.num_reserva} de reserva)` : "");
    const desc = {
      temas: "Elige temas y número de preguntas. Ideal para estudiar.",
      simulacro: `${fT.num_preguntas || "¿?"} preguntas de todo el temario${deReserva(fT)}${minutos(fT) ? ` · ${minutos(fT)}` : ""}, como el día del examen.`,
      supuesto: `Un caso práctico con ${fS.num_preguntas || "¿?"} preguntas${minutos(fS) ? ` · ${minutos(fS)}` : ""}.`,
      completo: `Todas las partes seguidas, como el día real: ${[fT, ...(fmt?.supuesto ? [fS] : [])].map((r) => `${r.num_preguntas || "¿?"} preg. · ${minutos(r) || "¿? min"}`).join(" + ")}. Nota final y si apruebas cada parte.`,
      desarrollo: "Escribe la respuesta y la IA te la corrige punto por punto con tus apuntes.",
    };
    const modos = Object.entries(MODOS).filter(([k]) => k !== "real" && (k !== "completo" || pSup));
    if (estado.modo === "completo" && !pSup) estado.modo = "simulacro";
    // Lo que tus bases no dicen y hace falta para este modo: se pregunta aquí (nunca se supone)
    const escribir = estado.modo === "desarrollo";
    const pedir = escribir ? [] : (estado.modo === "completo" ? [[fT, "simulacro"], ...(fmt?.supuesto ? [[fS, "supuesto"]] : [])]
      : [[estado.modo === "supuesto" ? fS : fT, estado.modo]])
      .map(([r, m]) => ({ r, campos: faltanModo(r, m) })).filter((x) => x.campos.length);
    const formatoTxt = [`<b>${fT.faltan.includes("opciones") ? "¿?" : fT.opciones} opciones por pregunta</b>`,
      `<b>${fT.faltan.includes("penalizacion") ? "¿cuánto resta cada fallo?" : textoPenal(fT.penal_num, fT.penal_den)}</b>${fT.penal_de === "tú" ? " (lo pusiste tú)" : ""}`,
      `<b>${fT.faltan.includes("nota_minima") ? "¿nota para aprobar?" : `se aprueba con un ${num(fT.nota_minima, 2)}`}</b>${fT.nota_de === "tú" ? " (lo pusiste tú)" : ""}`].join(" · ");
    const nuevos = ["simulacro", "completo"].includes(estado.modo) ? c.temas.filter((t) => !listos.has(t.numero)).length
      : estado.modo === "temas" ? (estado.temas.size ? [...estado.temas] : [...validos]).filter((n) => !listos.has(n)).length : 0;

    // Color de cada tema según su nota (la misma de Progreso, con la penalización de las bases) y atajos para elegir los flojos o los nuevos
    const notaTema = {};
    (prog?.temas || []).forEach((t) => (notaTema[t.numero] = t.nota));
    const claseAcierto = (n) => { const x = notaTema[n]; return x == null ? "ac-sin" : x >= 7 ? "ac-bien" : x >= 5 ? "ac-medio" : "ac-mal"; };
    const flojos = c.temas.filter((t) => claseAcierto(t.numero) === "ac-mal").map((t) => t.numero);
    const sinPracticar = c.temas.filter((t) => claseAcierto(t.numero) === "ac-sin").map((t) => t.numero);
    const banco = res.banco || { total: 0 };
    const sugs = res.sugerencias || [];
    const NIV = { normal: "Normal", dificil: "Difícil", maxima: "Máxima" };
    $("#vista").innerHTML = `
      <div class="saludo"><h1>Practicar</h1>
        <p>Tests con el formato de tu examen: ${formatoTxt}.
          <a href="#/c/${encodeURIComponent(convId)}" class="enlace-corregir" data-ir-corregir>¿No es así? Corrígelo</a></p></div>
      ${barraActiva(c, lista)}

      ${sugs.length ? `<section class="seccion"><div class="titulo"><h2>Sugerencias</h2></div>
        <div class="sugerencias">${sugs.map((s, i) => `
          <div class="tarjeta sugerencia">${ico("trofeo")}<div><b>Tema ${s.tema}: aciertas el ${s.porcentaje} % en ${NIV[s.nivel] || s.nivel}</b>
            <div class="muted small">${esc(s.titulo.slice(0, 110))}${s.titulo.length > 110 ? "…" : ""}</div></div>
            <button class="btn btn-primario" data-sug="${i}">${s.siguiente !== s.nivel ? `Subir a ${NIV[s.siguiente]}` : "Preguntas nuevas"}</button></div>`).join("")}</div>
      </section>` : ""}

      <section class="seccion">
        <div class="modos">${modos.map(([k, m]) => `
          <button class="tarjeta modo modo-${k} ${estado.modo === k ? "sel" : ""}" data-modo="${k}">
            <div class="ico">${ico(m.icono)}</div><div><b>${m.nombre}</b><br><span>${desc[k]}</span></div>
          </button>`).join("")}</div>
      </section>

      ${pedir.length ? `<section class="seccion tarjeta formato-falta" id="formatoFalta">
        <div class="ff-cab">${ico("alerta")}<div><h2>Antes de practicar: ¿cómo es tu examen?</h2>
          <p>Tus bases no dejan claros estos datos y no quiero inventármelos. Dímelos y los tests saldrán como tu examen.</p></div></div>
        ${pedir.map((x, k) => `<div class="ff-prueba" data-ff="${k}">${pedir.length > 1 ? `<h3>${esc(x.r.nombre)}</h3>` : ""}
          ${formularioFormato(x.campos, datosFmt(x.r), { penalizacion: x.r.penal_texto, nota_minima: x.r.puntuacion, reserva: x.r.descripcion })}</div>`).join("")}
        <p class="muted small">¿No lo sabes? Míralo en exámenes de otros años o pregunta en tu academia. Mientras, elige lo que te parezca:
          lo puedes cambiar cuando quieras en la ficha › Cómo es el examen › Corregir.</p>
        <div class="ff-pie"><button class="btn btn-primario" id="guardarFormato" disabled>${ico("check")}Guardar y seguir</button><span class="small" id="estadoFormato"></span></div>
      </section>` : ""}

      ${escribir ? `<section class="seccion tarjeta opciones-test ds-opciones" id="dsOpciones"></section>` : `
      <section class="seccion tarjeta opciones-test">
        ${!["simulacro", "completo"].includes(estado.modo) ? `
        <div>
          <div class="etiqueta">${estado.modo === "supuesto" ? "Temas del caso (opcional)" : "Temas"}
            <button class="btn btn-fantasma" id="todos">Todos</button><button class="btn btn-fantasma" id="ninguno">Ninguno</button>
            ${flojos.length ? `<button class="btn btn-fantasma atajo-flojos" id="flojos">${ico("alerta")}Mis puntos débiles (${flojos.length})</button>` : ""}
            ${sinPracticar.length && sinPracticar.length < c.temas.length ? `<button class="btn btn-fantasma atajo-nuevos" id="sinPracticar">Sin practicar (${sinPracticar.length})</button>` : ""}</div>
          <div class="selector-temas">${c.temas.map((t) => `
            <button class="${estado.temas.has(t.numero) ? "sel" : ""} ${listos.has(t.numero) ? "listo" : ""} ${claseAcierto(t.numero)}" data-tema="${t.numero}"
              title="Tema ${t.numero}: ${esc(t.titulo)}${notaTema[t.numero] != null ? ` · nota ${num(notaTema[t.numero], 1)}` : " · sin practicar"}${listos.has(t.numero) ? " (apuntes listos)" : ""}">${t.numero}</button>`).join("")}</div>
          <p class="muted small" style="margin-top:8px">${estado.temas.size ? `${estado.temas.size} tema(s) elegidos.` : estado.modo === "supuesto" ? "Sin elegir: un tema de los que menos has practicado y los que tratan de lo mismo (misma ley o mismo bloque)." : "Sin elegir: se usarán todos los temas."}
</p>
          <p class="leyenda-temas small"><span><i class="ac-bien"></i>nota 7 o más</span><span><i class="ac-medio"></i>entre 5 y 7</span>
            <span><i class="ac-mal"></i>menos de 5</span><span><i class="ac-sin"></i>sin practicar</span><span><i class="ac-apuntes"></i>apuntes listos</span></p>
        </div>` : ""}
        ${estado.modo === "temas" ? `
        <div><div class="etiqueta">Número de preguntas</div>
          <div class="segmentado">${[10, 20, 30, 40].map((n) => `<button data-num="${n}" class="${estado.num === n ? "sel" : ""}">${n}</button>`).join("")}</div></div>` : ""}
        <div><div class="etiqueta">Dificultad</div>
          <div class="segmentado">${Object.entries(DIFICULTADES).map(([k, v]) => `<button data-dif="${k}" class="${estado.dificultad === k ? "sel" : ""}">${v.nombre}</button>`).join("")}</div>
          <p class="muted small" style="margin-top:8px">${(DIFICULTADES[estado.dificultad] || DIFICULTADES.normal).texto}</p></div>
        ${estado.modo !== "supuesto" ? `
        <div><div class="etiqueta">Preguntas ${ayudaIco("<p><b>Repaso + nuevas</b>: primero las de tu banco que fallaste, las que aún no has visto y las que hace más tiempo que no ves; la IA solo redacta las que falten (gasta mucha menos IA).</p><p><b>Solo nuevas</b>: todas redactadas ahora por la IA (gasta más). Se guardan también en tu banco.</p>", "Preguntas")}</div>
          <div class="segmentado"><button data-origen="mixto" class="${estado.origen === "mixto" ? "sel" : ""}">Repaso + nuevas</button><button data-origen="nuevas" class="${estado.origen === "nuevas" ? "sel" : ""}">Solo nuevas</button></div>
          <p class="muted small" style="margin-top:8px">${estado.origen === "mixto" ? "Primero tu banco; la IA solo redacta las que falten." : "Todas nuevas de la IA."}
            ${banco.total ? `Tienes <b>${banco.total}</b> preguntas guardadas${banco.dominadas ? ` (${banco.dominadas} ya dominadas)` : ""}. ${quienLasHizo(banco.por_ia)}` : "Tu banco se llena con cada test."}</p></div>` : ""}
        <div class="empezar">
          <button class="btn btn-primario" id="empezar" ${pedir.length ? "disabled" : ""}>${ico("diana")}Empezar</button>
          ${pedir.length ? `<span class="small ff-falta">${ico("alerta")}Primero dime cómo es tu examen (recuadro naranja de arriba).</span>` : ""}
          ${nuevos ? `<span class="muted small">${nuevos} tema(s) se preparan por primera vez: la IA escribirá sus apuntes (puede tardar unos minutos más).</span>` : ""}
        </div>
      </section>`}

      <section class="seccion" id="pendientes" data-abierto></section>

      <section class="seccion">
        <div class="titulo"><h2>Historial</h2><span class="muted">${res.intentos.length || ""}</span></div>
        ${res.intentos.length ? `<div class="historial">${res.intentos.slice(0, 15).map((i) => `
          <a class="tarjeta intento" href="#/practicar/${esc(i.test)}">
            <div class="nota-chip ${i.orientativa ? "pend" : i.aprobado ? "ok" : "ko"}">${num(i.nota, 1)}</div>
            <div><b>${MODOS[i.modo]?.nombre || i.modo}</b>${i.orientativa ? " · <b>orientativa</b>" : ""} · ${i.preguntas} preguntas${DIFICULTADES[i.dificultad] && i.dificultad !== "normal" ? ` · ${DIFICULTADES[i.dificultad].nombre}` : ""}
              <div class="muted small">${fecha(i.fecha)} · ${i.aciertos} aciertos, ${i.fallos} fallos, ${i.blancos} en blanco</div></div>
            ${ico("flecha")}
          </a>`).join("")}</div>` : `<div class="tarjeta vacio"><b>Aún no has hecho ningún test</b>Tus resultados aparecerán aquí.</div>`}
      </section>`;
    $("[data-ir-corregir]")?.addEventListener("click", () => sessionStorage.setItem("corregirPrueba", "1"));

    const guardar = () => localStorage.setItem("cfgPractica", JSON.stringify({ modo: estado.modo, temas: [...estado.temas], num: estado.num, dificultad: estado.dificultad, origen: estado.origen }));
    activarBarra((id) => { convId = id; estado.temas.clear(); pintar(); });
    pintarPendientes(convId, "#pendientes");
    document.querySelectorAll("[data-modo]").forEach((b) => (b.onclick = () => { estado.modo = b.dataset.modo; guardar(); pintar(); }));
    document.querySelectorAll("[data-tema]").forEach((b) => (b.onclick = () => {
      const n = Number(b.dataset.tema);
      estado.temas.has(n) ? estado.temas.delete(n) : estado.temas.add(n);
      guardar(); pintar();
    }));
    document.querySelectorAll("[data-num]").forEach((b) => (b.onclick = () => { estado.num = Number(b.dataset.num); guardar(); pintar(); }));
    document.querySelectorAll("[data-dif]").forEach((b) => (b.onclick = () => { estado.dificultad = b.dataset.dif; guardar(); pintar(); }));
    document.querySelectorAll("[data-origen]").forEach((b) => (b.onclick = () => { estado.origen = b.dataset.origen; guardar(); pintar(); }));
    document.querySelectorAll("[data-sug]").forEach((b) => (b.onclick = async () => {
      const s = sugs[Number(b.dataset.sug)];
      b.disabled = true;
      try {
        const d = await api("/api/practica", { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ convocatoria: convId, modo: "temas", temas: [s.tema], num: 20, dificultad: s.siguiente, origen: "nuevas" }) });
        location.hash = "#/practicar/" + d.id;
      } catch (e) { b.disabled = false; alertaEn("#vista", e.message); }
    }));
    $("#todos") && ($("#todos").onclick = () => { c.temas.forEach((t) => estado.temas.add(t.numero)); guardar(); pintar(); });
    $("#ninguno") && ($("#ninguno").onclick = () => { estado.temas.clear(); guardar(); pintar(); });
    $("#flojos") && ($("#flojos").onclick = () => { estado.temas = new Set(flojos); guardar(); pintar(); });
    $("#sinPracticar") && ($("#sinPracticar").onclick = () => { estado.temas = new Set(sinPracticar); guardar(); pintar(); });
    if (pedir.length) {
      const btn = $("#guardarFormato");
      const forms = pedir.map((x, k) => activarFormato($(`[data-ff="${k}"]`), x.campos, datosFmt(x.r), () => (btn.disabled = !forms.every((f) => f.listo()))));
      btn.onclick = async () => {
        btn.disabled = true;
        try {
          for (const [k, x] of pedir.entries()) await guardarFormato(convId, x.r.indice, forms[k].cambios());
          await pintar();
          $("#empezar")?.scrollIntoView({ block: "center", behavior: "smooth" });
        } catch (e) { btn.disabled = false; $("#estadoFormato").textContent = e.message; }
      };
    }
    if (escribir) { opcionesDesarrollo($("#dsOpciones"), convId, c, claseAcierto); return; }
    $("#empezar").onclick = async () => {
      $("#empezar").disabled = true;
      try { window.OpoAudio?.avisarTest?.(); } catch { /* APK antiguo */ }   // Android: permiso para avisar cuando esté listo
      try {
        if (estado.modo === "completo") {
          const ex = await api("/api/examen", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ convocatoria: convId, dificultad: estado.dificultad }) });
          location.hash = "#/practicar/" + ex.partes[0];
          return;
        }
        const d = await api("/api/practica", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ convocatoria: convId, modo: estado.modo, temas: [...estado.temas], num: estado.num, dificultad: estado.dificultad, origen: estado.origen }),
        });
        location.hash = "#/practicar/" + d.id;
      } catch (e) { $("#empezar").disabled = false; alertaEn("#vista", e.message); }
    };
  };
  await pintar();
}

function alertaEn(sel, msg) {
  const d = document.createElement("div");
  d.className = "aviso error"; d.innerHTML = `${ico("alerta")}<div>${esc(msg)}</div>`;
  $(sel).prepend(d);
}

/* ---------------------------------------------------------------- preparación y examen */
async function vistaTest(id) {
  pintarNav("practicar");
  cabecera(`<a href="#/practicar">Practicar</a>${ico("flecha")}<b>Test</b>`);
  const est = await api(`/api/practica/${id}/estado`);
  if (est.estado === "preparando") return pintarPreparando(id, est);
  if (est.estado === "error") {
    $("#vista").innerHTML = `<div class="tarjeta preparando"><div class="vacio"><div class="ico">${ico("alerta")}</div>
      <b>No se ha podido preparar el test</b>${esc(est.fase)}</div>
      <a class="btn btn-primario" href="#/practicar">Volver</a></div>`;
    return;
  }
  const t = await api(`/api/practica/${id}`);
  if (t.entrega && t.examen) {
    const ex = await api(`/api/examen/${t.examen.id}`);
    if (!ex.final) { location.replace("#/examen/" + t.examen.id); return; }
  }
  if (t.entrega) return pintarResultado(t);
  iniciarExamen(t);
}

function pintarPreparando(id, est) {
  const pct = est.total ? Math.round((100 * est.hecho) / est.total) : 0;
  $("#vista").innerHTML = `
    <div class="tarjeta preparando">
      <div class="spinner"></div>
      <h2>Preparando tu test</h2>
      <p id="fase">${esc(est.fase)}</p>
      <div class="barra ${est.total ? "determinada" : ""}"><i style="${est.total ? `width:${Math.max(pct, 4)}%` : ""}"></i></div>
      <p class="small">${typeof window.OpoAudio?.avisarTest === "function"
    ? "Puedes salir de la app o apagar la pantalla: sigue sola y te avisa cuando el test esté listo."
    : "Puedes dejar esta pantalla abierta; el test se abrirá solo cuando esté listo."}</p>
    </div>`;
  examen = { sondeo: setTimeout(async () => {
    if (!location.hash.endsWith(id)) return;
    try {
      const e = await api(`/api/practica/${id}/estado`);
      if (e.estado === "preparando") pintarPreparando(id, e); else vistaTest(id);
    } catch (e) { alertaEn("#vista", e.message); }
  }, 2000) };
}

function iniciarExamen(t) {
  const clave = "examen-" + t.id, n = t.preguntas.length;
  // Copia local (cambios aún sin llegar a la app) o, si no la hay, lo guardado en la app
  let local = null;
  try { local = JSON.parse(localStorage.getItem(clave) || "null"); } catch { /* copia dañada */ }
  if (!Array.isArray(local?.respuestas) || local.respuestas.length !== n) local = null;
  const srv = t.progreso || null;
  const segLocal = local ? (local.segundos ?? (local.inicio ? (Date.now() - local.inicio) / 1000 : 0)) : 0;  // copias antiguas: «inicio»
  const desde = local || srv;
  examen = {
    t, clave, actual: Math.min(Math.max(desde?.actual || 0, 0), n - 1),
    respuestas: desde?.respuestas?.length === n ? desde.respuestas : Array(n).fill(null),
    base: Math.max(segLocal, srv?.segundos || 0), desde: document.hidden ? null : Date.now(), version: 0,
  };
  guardarExamen(true);
  if (t.duracion_min) examen.reloj = setInterval(actualizarReloj, 1000);
  examen.autoguardado = setInterval(() => { if (examen?.desde) guardarExamen(true); }, 20000);
  examen.visibilidad = () => {   // con la app en segundo plano el reloj se para
    if (!examen) return;
    if (document.hidden) { examen.base = usados(); examen.desde = null; guardarExamen(true, true); }
    else if (!examen.desde) examen.desde = Date.now();
  };
  document.addEventListener("visibilitychange", examen.visibilidad);
  document.onkeydown = (e) => {
    if (!examen || e.target.tagName === "INPUT") return;
    const k = e.key.toLowerCase(), idx = "abcdefgh".indexOf(k);
    if (idx >= 0 && idx < t.opciones) elegir(idx);
    else if (/^[1-8]$/.test(k) && Number(k) <= t.opciones) elegir(Number(k) - 1);
    else if (e.key === "ArrowRight") ir(examen.actual + 1);
    else if (e.key === "ArrowLeft") ir(examen.actual - 1);
  };
  pintarExamen();
}

/* Segundos usados en el test (sin contar el tiempo fuera de él) */
function usados() {
  return examen.base + (examen.desde ? (Date.now() - examen.desde) / 1000 : 0);
}

/* Copia local al instante y envío a la app (agrupado; inmediato al salir). Si la app lo confirma, sobra la copia local. */
function guardarExamen(inmediato = false, salir = false) {
  const e = examen;
  if (!e?.t || e.entregado) return;
  const datos = { respuestas: e.respuestas, actual: e.actual, segundos: Math.round(usados()) };
  const version = ++e.version;
  localStorage.setItem(e.clave, JSON.stringify({ ...datos, guardado: Date.now() }));
  clearTimeout(e.envio);
  const enviar = () => fetch(`/api/practica/${encodeURIComponent(e.t.id)}/progreso`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(datos), keepalive: salir,
  }).then((r) => { if (r.ok && e.version === version) localStorage.removeItem(e.clave); }).catch(() => { /* queda la copia local */ });
  if (inmediato) enviar(); else e.envio = setTimeout(enviar, 600);
}

function restante() {
  return examen.t.duracion_min * 60 - usados();
}

function actualizarReloj() {
  const r = restante(), el = $("#reloj");
  if (el) { el.textContent = mmss(Math.max(0, r)); el.classList.toggle("poco", r < 300); }
  if (r <= 0) { clearInterval(examen.reloj); entregar(true); }
}

function pintarExamen() {
  const { t, actual, respuestas } = examen;
  const p = t.preguntas[actual], n = t.preguntas.length, hechas = respuestas.filter((r) => r !== null).length;
  cabecera(`<a href="#/practicar">Practicar</a>${ico("flecha")}<b>${t.examen ? `Examen completo · parte ${t.examen.parte} de ${t.examen.de}` : MODOS[t.modo]?.nombre || "Test"}</b>`,
    `${t.duracion_min ? `<span class="chip reloj" id="reloj">${mmss(Math.max(0, restante()))}</span>` : ""}
     <button class="btn btn-primario" id="btnEntregar">Entregar</button>`);
  $("#vista").innerHTML = `
    <div class="progreso-test"><i style="width:${(100 * hechas) / n}%"></i></div>
    ${t.aviso && actual === 0 ? `<div class="aviso info">${ico("info")}<div>${esc(t.aviso)}</div></div>` : ""}
    ${t.caso ? `<details class="tarjeta caso" ${actual === 0 ? "open" : ""}><summary>${ico("libro")}Caso práctico: ${esc(t.titulo_caso)}</summary><p>${esc(t.caso)}</p>${porQueTemas(t)}</details>` : ""}
    <div class="tarjeta pregunta">
      <div class="meta"><b>Pregunta ${actual + 1} de ${n}</b><span class="chip">${p.tema ? `Tema ${p.tema}` : "Fuera del temario"}</span>
        <span class="muted">${hechas} respondidas</span></div>
      <div class="enun">${esc(p.enunciado)}</div>
      ${p.opciones.map((o, i) => `
        <button class="opcion ${respuestas[actual] === i ? "sel" : ""}" data-op="${i}">
          <span class="letra">${"ABCDEFGH"[i]}</span><span>${esc(o)}</span></button>`).join("")}
      <div class="controles">
        <button class="btn btn-fantasma" id="blanco" ${respuestas[actual] === null ? "disabled" : ""}>Dejar en blanco</button>
        <div class="der">
          <button class="btn btn-sec" id="ant" ${actual === 0 ? "disabled" : ""}>Anterior</button>
          <button class="btn ${actual === n - 1 ? "btn-primario" : "btn-sec"}" id="sig">${actual === n - 1 ? "Terminar" : "Siguiente"}</button>
        </div>
      </div>
    </div>
    <div class="tarjeta mapa">${t.preguntas.map((_, i) => `<button data-ir="${i}" class="${respuestas[i] !== null ? "resp" : ""} ${i === actual ? "actual" : ""}">${i + 1}</button>`).join("")}</div>
    ${ayudaLinea("Teclas A/B/C (o 1/2/3) para responder y ← → para moverte. Tocar de nuevo una opción la desmarca.", "Atajos y trucos")}`;
  document.querySelectorAll("[data-op]").forEach((b) => (b.onclick = () => elegir(Number(b.dataset.op))));
  document.querySelectorAll("[data-ir]").forEach((b) => (b.onclick = () => ir(Number(b.dataset.ir))));
  $("#ant").onclick = () => ir(actual - 1);
  $("#sig").onclick = () => (actual === n - 1 ? confirmarEntrega() : ir(actual + 1));
  $("#blanco").onclick = () => elegir(null);
  $("#btnEntregar").onclick = confirmarEntrega;
}

function elegir(i) {
  const a = examen.actual;
  examen.respuestas[a] = i === null || examen.respuestas[a] === i ? null : i;
  guardarExamen(); pintarExamen();
}

function ir(i) {
  if (i < 0 || i >= examen.t.preguntas.length) return;
  examen.actual = i; guardarExamen(); pintarExamen(); window.scrollTo(0, 0);
}

function confirmarEntrega() {
  const blancos = examen.respuestas.filter((r) => r === null).length;
  $("#capa").innerHTML = `
    <div class="capa" id="fondo"><div class="tarjeta modal" role="dialog" aria-modal="true">
      <h2>${ico("check")}¿Entregar el test?</h2>
      <p class="muted" style="margin-top:10px">${blancos ? `Te quedan <b>${blancos}</b> pregunta(s) en blanco. Las preguntas en blanco no restan.` : "Has respondido todas las preguntas."}</p>
      <div class="fin"><button class="btn btn-sec" id="seguir">Seguir respondiendo</button><button class="btn btn-primario" id="siEntregar">Entregar</button></div>
    </div></div>`;
  const cerrar = () => ($("#capa").innerHTML = "");
  $("#seguir").onclick = cerrar;
  $("#fondo").onclick = (e) => e.target.id === "fondo" && cerrar();
  $("#siEntregar").onclick = () => { cerrar(); entregar(false); };
}

async function entregar(porTiempo) {
  const e = examen;
  if (!e || e.entregado) return;
  const { t, respuestas, clave } = e;
  if (e.reloj) clearInterval(e.reloj);
  clearTimeout(e.envio);
  e.entregado = true;   // ya no se guarda como pendiente
  try {
    const res = await api(`/api/practica/${t.id}/entregar`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ respuestas, segundos: Math.round(usados()) }),
    });
    localStorage.removeItem(clave);
    limpiarExamen();
    if (res.examen) { location.hash = "#/examen/" + res.examen.id + (porTiempo ? "?tiempo" : ""); return; }
    pintarResultado(res, porTiempo);
    window.scrollTo(0, 0);
  } catch (err) {
    e.entregado = false; guardarExamen(true);
    alertaEn("#vista", "No se pudo entregar: " + err.message);
  }
}

/* Por qué el caso práctico va de esos temas (app/practica.temas_de_supuesto) */
const porQueTemas = (t) => t.por_que_temas ? `<p class="muted small por-que">${ico("info")}<span>${esc(t.por_que_temas)}</span></p>` : "";

/* Qué IA hizo cada pregunta (se guarda en el banco desde el 24-12-2026) */
const IA_CORTO = { gemini: "Gemini", groq: "Groq", claude: "Claude", openrouter: "OpenRouter" };
const hechaPor = (p) => p.ia ? `${IA_CORTO[p.ia] || esc(p.ia)}${p.modelo ? ` · ${esc(p.modelo.split("/").pop().replace(/:free$/, ""))}` : ""}` : "";
function quienLasHizo(por) {
  const filas = Object.entries(por || {}).filter(([, v]) => v.total || v.malas).sort((a, b) => (a[0] === "") - (b[0] === "") || b[1].total - a[1].total);
  if (!filas.length) return "";
  return ayudaIco(`<ul>${filas.map(([k, v]) => `<li><b>${k ? IA_CORTO[k] || esc(k) : "Sin apuntar"}</b>: ${v.total}${v.malas
    ? ` y ${v.malas} que marcaste como mala${v.malas > 1 ? "s" : ""}` : ""}${k ? "" : " (son de antes de guardar este dato)"}</li>`).join("")}</ul>
    <p>En la corrección de cada test, debajo de la pregunta, ves qué IA la redactó. Los modelos pequeños no se usan para redactar preguntas: se equivocan más.</p>`,
    "Quién ha hecho tus preguntas", "¿Quién las hizo?");
}

/* ---------------------------------------------------------------- resultado y revisión */
function pintarResultado(t, porTiempo = false, filtroInicial = null) {
  limpiarExamen();
  const e = t.entrega, n = t.preguntas.length;
  // No cuentan en la nota: las anuladas («Esta pregunta está mal») y, en un examen de otro año, las que no tienen
  // respuesta oficial (sinPl). Si ninguna la tiene (e.orientativa), cuentan todas pero la nota es solo orientativa.
  const validas = e.validas ?? n, sinPl = e.sin_plantilla || 0, anuladas = n - validas - sinPl;
  const anul = (p) => !!p.anulada, fuera = (p) => anul(p) || (p.oficial === false && !e.orientativa);
  const plural = (k) => k > 1 ? "n" : "";
  const penal = t.penal_num ? `${t.penal_num}/${t.penal_den}` : "0";
  cabecera(`<a href="#/practicar">Practicar</a>${ico("flecha")}<b>Resultado</b>`,
    `<a class="btn btn-primario" href="#/practicar">Nuevo test</a>`);
  const color = e.orientativa ? "var(--warn)" : e.aprobado ? "var(--ok)" : "var(--danger)";
  $("#vista").innerHTML = `
    ${e.orientativa ? `<div class="aviso aviso-ambar">${ico("alerta")}<div><b>Nota orientativa.</b> Este examen se subió sin plantilla oficial: las respuestas las propuso la IA y alguna puede estar mal. No cuenta para saber si estás preparado. Si encuentras la plantilla, vuelve a subir el examen con ella.</div></div>` : ""}
    ${porTiempo ? `<div class="aviso info">${ico("reloj")}<div>Se acabó el tiempo: el test se ha entregado automáticamente.</div></div>` : ""}
    ${t.examen ? `<a class="aviso info" href="#/examen/${esc(t.examen.id)}">${ico("trofeo")}<div>Parte ${t.examen.parte} de ${t.examen.de} de un examen completo · <b>ver el resultado final</b></div></a>` : ""}
    <section class="tarjeta resultado seccion" style="margin-top:8px">
      <div class="nota-anillo" style="--p:${e.nota * 10};--c:${color}"><div><b>${num(e.nota, 2)}</b><span>sobre 10</span></div></div>
      <div>
        ${e.orientativa ? `<span class="chip chip-orienta">Nota orientativa</span>` : `<span class="chip ${e.aprobado ? "verde" : ""}" style="${e.aprobado ? "" : "background:var(--danger-soft);color:var(--danger);border-color:transparent"}">
          ${e.aprobado ? "Aprobado" : "No aprobado"} · mínimo ${num(e.nota_minima ?? 5, 2)}</span>`}
        <h1 style="margin-top:10px">${MODOS[t.modo]?.nombre || "Test"}</h1>
        ${e.orientativa ? "" : `<p class="animo-nota">${mensajeNota(e.nota, e.nota_minima ?? 5)}</p>`}
        <div class="muted small">${n} preguntas${anuladas ? ` · <b>${anuladas} anulada${anuladas > 1 ? "s" : ""}</b> (no cuenta${plural(anuladas)})` : ""}${sinPl ? ` · <b>${sinPl} sin respuesta oficial</b> (no cuenta${plural(sinPl)})` : ""} · ${mmss(e.segundos)} min empleados · ${fecha(e.fecha)}</div>
        <div class="cifras">
          <div class="ok"><b>${e.aciertos}</b><span>aciertos</span></div>
          <div class="ko"><b>${e.fallos}</b><span>fallos</span></div>
          <div><b>${e.blancos}</b><span>en blanco</span></div>
        </div>
        <p class="formula">Cálculo: ${e.aciertos} − ${e.fallos} × ${penal} = <b>${num(e.neto, 2)}</b> netas → ${num(e.neto, 2)} ÷ ${validas} × 10 = <b>${num(e.nota, 2)}</b>${t.penal_de ? `<br><span class="muted small">${t.penal_de === "bases"
          ? "Con lo que resta cada fallo en tus bases: el de aquel examen no se sabe." : "Con lo que restaba cada fallo en aquel examen."}</span>` : ""}</p>
      </div>
    </section>

    <section class="seccion">
      <div class="titulo"><h2>Por tema</h2></div>
      <div class="tarjeta barras-tema">${Object.entries(e.por_tema).map(([k, v]) => {
        const tot = v.aciertos + v.fallos + v.blancos;
        return `<div class="barra-tema"><b>${Number(k) ? `Tema ${k}` : "Otros"}</b>
          <div class="pista"><i style="width:${(100 * v.aciertos) / tot}%;background:var(--ok)"></i><i style="width:${(100 * v.fallos) / tot}%;background:var(--danger)"></i></div>
          <span class="muted">${v.aciertos}/${tot}</span></div>`;
      }).join("")}</div>
    </section>

    ${t.origen && t.origen.banco ? `<p class="muted small seccion">${t.origen.banco} de ${t.preguntas.length} preguntas salieron de tu banco${t.origen.nuevas ? `; ${t.origen.nuevas} nuevas de la IA` : " (sin gastar IA)"}.</p>` : ""}
    ${t.caso ? `<details class="tarjeta caso seccion"><summary>${ico("libro")}Caso práctico: ${esc(t.titulo_caso)}</summary><p>${esc(t.caso)}</p>${porQueTemas(t)}</details>` : ""}

    <section class="seccion" data-abierto>
      <div class="titulo"><h2>Revisión</h2></div>
      <div class="pestanas" id="filtros">
        ${[["todas", `Todas (${n})`], ["fallos", `Falladas (${e.fallos})`], ["blancos", `En blanco (${e.blancos})`], ["aciertos", `Acertadas (${e.aciertos})`],
          ...(sinPl ? [["sinpl", `Sin respuesta oficial (${sinPl})`]] : []),
          ...(anuladas ? [["anuladas", `Anuladas (${anuladas})`]] : [])]
          .map(([k, l]) => `<button data-f="${k}" class="${k === (filtroInicial || (e.fallos ? "fallos" : "todas")) ? "sel" : ""}">${l}</button>`).join("")}
      </div>
      <div class="revision" id="revision"></div>
    </section>`;

  // Botón «Ver en el BOE» de cada pregunta: el servidor localiza la norma y el artículo (la primera vez tarda unos segundos)
  let refs = [], filtro = filtroInicial || (e.fallos ? "fallos" : "todas");
  const botonLey = (x, i) => !x?.url ? "" : x.ancla
    ? `<button class="btn btn-primario btn-ley" data-leer="${i}" title="${esc(x.norma)}">${ico("libro")}Leer art. ${esc(x.articulo)}${x.apartado ? `.${esc(x.apartado)}` : ""}</button>`
    : `<a class="btn btn-fantasma btn-ley" href="${esc(x.url)}" target="_blank" rel="noopener"
    title="${esc(x.norma || "Buscar el texto oficial")}">${x.boe ? "Ver la norma en el BOE" : "Buscar la norma"} ↗</a>`;
  // La frase del material que respalda la respuesta correcta (comprobada al crear la pregunta: app/practica.Respaldo)
  const respaldo = (p) => p.cita
    ? `<blockquote class="respaldo"><div class="resp-cab">${ico("libro")}<b>Lo dice el texto</b><span class="resp-origen">${esc(p.cita_origen || "Tus apuntes")}</span></div>
        <p>«${esc(p.cita)}»</p></blockquote>`
    : t.modo === "real" ? ""
      : `<div class="respaldo sin small">${ico("info")}Sin frase de respaldo comprobada: es una pregunta de antes de esta comprobación. Si no te convence, márcala como mal.</div>`;
  const pintarRevision = (f) => {
    filtro = f;
    setTimeout(() => {
      document.querySelectorAll("[data-leer]").forEach((b) => (b.onclick = () => leerArticulo(refs[Number(b.dataset.leer)])));
      document.querySelectorAll("[data-mal]").forEach((b) => (b.onclick = async () => {
        const av = b.parentElement.querySelector(".mal-aviso");
        b.disabled = true;
        try {
          const nuevo = await api(`/api/practica/${encodeURIComponent(t.id)}/anular`, { method: "POST",
            headers: { "Content-Type": "application/json" }, body: JSON.stringify({ i: Number(b.dataset.mal), anulada: b.dataset.quitar === "1" }) });
          const y = window.scrollY;
          pintarResultado(nuevo, false, filtro);
          window.scrollTo(0, y);
        } catch (err) { b.disabled = false; av.textContent = err.message; }
      }));
    });
    const items = t.preguntas.map((p, i) => ({ p, i, r: e.respuestas[i] })).filter(({ p, r }) => f === "todas"
      || (f === "anuladas" ? anul(p) : f === "sinpl" ? fuera(p) && !anul(p) : !fuera(p) && ((f === "fallos" && r !== null && r !== p.correcta) || (f === "blancos" && r === null) || (f === "aciertos" && r === p.correcta))));
    $("#revision").innerHTML = items.length ? items.map(({ p, i, r }) => `
      <div class="tarjeta pregunta${anul(p) ? " anulada" : ""}">
        <div class="meta"><b>Pregunta ${i + 1}</b><span class="chip">${p.tema ? `Tema ${p.tema}` : "Fuera del temario"}</span>
          ${anul(p) ? `<span class="chip chip-anulada">${ico("cerrar")}Anulada</span>` : fuera(p) ? `<span class="chip chip-orienta">No cuenta</span>` : r === null ? `<span class="chip">En blanco</span>` : r === p.correcta ? `<span class="chip verde">Acierto</span>` : `<span class="chip" style="background:var(--danger-soft);color:var(--danger);border-color:transparent">Fallo</span>`}</div>
        <div class="enun">${esc(p.enunciado)}</div>
        ${p.opciones.map((o, j) => `<button class="opcion ${j === p.correcta ? "correcta" : j === r ? "erronea" : ""}" disabled>
          <span class="letra">${"ABCDEFGH"[j]}</span><span>${esc(o)}${j === r ? ' <small class="muted">(tu respuesta)</small>' : ""}</span></button>`).join("")}
        ${p.oficial === false ? `<div class="respaldo sin small sin-oficial">${ico("alerta")}<span><b>Respuesta propuesta por la IA${p.ia ? ` (${IA_CORTO[p.ia] || esc(p.ia)})` : ""}</b>, no oficial: puede estar mal. Compruébala en la norma.</span></div>` : ""}
        ${respaldo(p)}
        <div class="explicacion">${esc(p.explicacion)}
          ${p.referencia ? `<div class="ref">${ico("archivo")}<span>${esc(p.referencia)}</span>${botonLey(refs[i], i)}</div>` : ""}</div>
        <div class="mal-pregunta">${p.anulada === "auto"
          ? `<span class="muted small">${ico("alerta")}Anulada sola: estaba rota (opciones repetidas o texto sin sentido). No cuenta en la nota y ya no está en tu banco.</span>`
          : p.anulada
            ? `<span class="muted small">No cuenta en la nota y no volverá a salir.</span>
               <button type="button" class="btn btn-fantasma btn-peq" data-mal="${i}" data-quitar="0">Volver a contarla</button>`
            : `<button type="button" class="btn btn-mal btn-peq" data-mal="${i}" data-quitar="1">${ico("alerta")}Esta pregunta está mal</button>
               ${ayudaIco("<p>Si la pregunta tiene dos opciones iguales, ninguna correcta, más de una correcta o no tiene sentido, márcala. Pasa como en el examen cuando el tribunal anula una pregunta:</p><ul><li><b>No cuenta en la nota</b>: se recalcula sobre las que quedan.</li><li><b>Sale de tu banco</b> de preguntas y no te volverá a salir.</li></ul><p>Si te equivocas, pulsa «Volver a contarla».</p>", "Esta pregunta está mal")}`}
          <span class="mal-aviso small" aria-live="polite"></span>
          ${t.modo !== "real" && hechaPor(p) ? `<span class="hecha-por small">Redactada por ${hechaPor(p)}</span>` : ""}</div>
      </div>`).join("") : `<div class="tarjeta vacio"><b>Nada que mostrar</b>No hay preguntas en este grupo.</div>`;
  };
  document.querySelectorAll("[data-f]").forEach((b) => (b.onclick = () => {
    document.querySelectorAll("[data-f]").forEach((x) => x.classList.toggle("sel", x === b));
    pintarRevision(b.dataset.f);
  }));
  pintarRevision(filtro);
  api(`/api/practica/${encodeURIComponent(t.id)}/referencias`)
    .then((r) => { refs = r.referencias || []; if ($("#revision")) pintarRevision(filtro); }).catch(() => {});
}

/* Texto del artículo dentro de la app, con el apartado de la pregunta resaltado (sin salir a buscarlo en el BOE) */
async function leerArticulo(x) {
  $("#capa").innerHTML = `
    <div class="capa" id="fondoLey"><div class="tarjeta modal ancho ley" role="dialog" aria-modal="true">
      <div class="ley-cab"><div><div class="muted small">${esc(x.norma)}</div><h2 id="leyTit">Artículo ${esc(x.articulo)}</h2></div>
        <button class="btn btn-fantasma" id="leyX" aria-label="Cerrar">✕</button></div>
      <p class="muted small" id="leyAviso"></p>
      <div class="ley-texto" id="leyTexto"><p class="muted">Leyendo el artículo en el BOE…</p></div>
      <div class="fin"><a class="btn btn-sec" href="${esc(x.url)}" target="_blank" rel="noopener">Ver la ley completa en el BOE ↗</a>
        <button class="btn btn-primario" id="leyOk">Cerrar</button></div>
    </div></div>`;
  const cerrar = () => { $("#capa").innerHTML = ""; document.removeEventListener("keydown", esc_); };
  const esc_ = (e) => e.key === "Escape" && cerrar();
  document.addEventListener("keydown", esc_);
  $("#leyX").onclick = $("#leyOk").onclick = cerrar;
  $("#fondoLey").onclick = (e) => e.target.id === "fondoLey" && cerrar();
  try {
    const a = await api(`/api/norma/articulo?id=${encodeURIComponent(x.boe_id)}&ancla=${encodeURIComponent(x.ancla)}`);
    if (!$("#leyTexto")) return;
    $("#leyTit").textContent = a.titulo || `Artículo ${x.articulo}`;
    // apartado «4»: desde el párrafo que empieza por «4.» hasta el siguiente apartado numerado
    let dentro = false, hay = false;
    $("#leyTexto").innerHTML = a.parrafos.map((p) => {
      const num = (p.texto.match(/^(\d+)\.\s/) || [])[1];
      if (num) dentro = !!x.apartado && num === x.apartado;
      hay = hay || dentro;
      return `<p class="${dentro ? "resaltado" : ""}">${esc(p.texto)}</p>`;
    }).join("");
    $("#leyAviso").textContent = hay ? `Resaltado: apartado ${x.apartado}, el de la pregunta.` : "Texto vigente del artículo, tal como lo publica el BOE.";
    $("#leyTexto .resaltado")?.scrollIntoView({ block: "start" });
  } catch (e) {
    if ($("#leyTexto")) $("#leyTexto").innerHTML = `<p style="color:var(--danger)">${esc(e.message)}</p><p class="muted small">Puedes abrirlo en el BOE con el botón de abajo.</p>`;
  }
}

/* ---------------------------------------------------------------- examen completo: descanso y resultado final */
async function vistaExamen(arg) {
  const [id, extra] = arg.split("?");
  pintarNav("practicar");
  cabecera(`<a href="#/practicar">Practicar</a>${ico("flecha")}<b>Examen completo</b>`);
  const ex = await api(`/api/examen/${encodeURIComponent(id)}`);
  if (!ex.final) return pintarDescanso(ex, extra === "tiempo");

  const f = ex.final, color = f.aprobado ? "var(--ok)" : "var(--danger)";
  cabecera(`<a href="#/practicar">Practicar</a>${ico("flecha")}<b>Examen completo</b>`, `<a class="btn btn-primario" href="#/practicar">Nuevo test</a>`);
  $("#vista").innerHTML = `
    <section class="tarjeta resultado seccion" style="margin-top:8px">
      <div class="nota-anillo" style="--p:${f.nota * 10};--c:${color}"><div><b>${num(f.nota, 2)}</b><span>nota final</span></div></div>
      <div>
        <span class="chip ${f.aprobado ? "verde" : ""}" style="${f.aprobado ? "" : "background:var(--danger-soft);color:var(--danger);border-color:transparent"}">
          ${f.aprobado ? "Aprobado" : "No aprobado"}</span>
        <h1 style="margin-top:10px">Examen completo</h1>
        <p class="animo-nota">${mensajeNota(f.nota, f.nota_minima ?? 5)}</p>
        <div class="muted small">${ex.partes.length} partes · ${mmss(f.segundos)} min en total · ${fecha(ex.creado)}</div>
        <p style="margin-top:12px">${f.aprobado ? "Habrías superado la fase de oposición."
          : !f.todas_aprobadas ? `Hay que aprobar <b>cada</b> parte (mínimo ${num(f.nota_minima ?? 5, 2)}): con una suspendida quedas fuera aunque la media salga bien.`
          : `La media no llega al ${num(f.nota_minima ?? 5, 2)}.`}</p>
        <p class="formula">${ex.formula ? `Según tus bases: ${esc(ex.formula)}` : "Nota final = media de las partes."}</p>
      </div>
    </section>
    <section class="seccion" data-abierto>
      <div class="titulo"><h2>Partes</h2></div>
      <div class="historial">${ex.partes.map((p, i) => `
        <a class="tarjeta intento" href="#/practicar/${esc(p.test)}">
          <div class="nota-chip ${p.entrega.aprobado ? "ok" : "ko"}">${num(p.entrega.nota, 1)}</div>
          <div><b>${i + 1}. ${esc(p.prueba)}</b> · ${p.preguntas} preguntas · ${p.entrega.aprobado ? "aprobada" : "suspendida (eliminatoria)"}
            <div class="muted small">${p.entrega.aciertos} aciertos, ${p.entrega.fallos} fallos, ${p.entrega.blancos} en blanco · ${mmss(p.entrega.segundos)} min · revisar preguntas</div></div>
          ${ico("flecha")}
        </a>`).join("")}</div>
    </section>`;
}

function pintarDescanso(ex, porTiempo) {
  const sig = ex.partes.find((p) => !p.entrega);
  const n = ex.partes.indexOf(sig) + 1;
  const lista = sig.estado === "listo";
  $("#vista").innerHTML = `
    ${porTiempo ? `<div class="aviso info">${ico("reloj")}<div>Se acabó el tiempo: la parte anterior se ha entregado automáticamente.</div></div>` : ""}
    <div class="tarjeta preparando descanso">
      <div class="ico">${ico(lista ? "check" : "reloj")}</div>
      <h2>${n > 1 ? `Parte ${n - 1} entregada` : "Examen completo"}</h2>
      <p>${n > 1 ? "Como en el examen real, verás las notas al terminar todas las partes. Descansa un momento si lo necesitas." : ""}</p>
      <div class="tarjeta siguiente-parte">
        <b>Parte ${n} de ${ex.partes.length}: ${esc(sig.prueba)}</b>
        <span class="muted">${sig.preguntas || "?"} preguntas${sig.duracion_min ? ` · ${sig.duracion_min} min` : ""}</span>
      </div>
      ${sig.estado === "error" ? `<div class="aviso error">${ico("alerta")}<div>${esc(sig.fase || "No se pudo preparar esta parte.")}</div></div>`
        : lista ? `<a class="btn btn-primario" href="#/practicar/${esc(sig.test)}">${ico("diana")}Empezar la parte ${n}</a>`
        : `<div class="spinner"></div><p class="small">${esc(sig.fase || "Preparando…")}</p>`}
    </div>`;
  if (!lista && sig.estado !== "error") {
    examen = { sondeo: setTimeout(() => location.hash.startsWith("#/examen/" + ex.id) && vistaExamen(ex.id), 2500) };
  }
}
