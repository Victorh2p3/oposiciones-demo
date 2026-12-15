"use strict";
/* © VicH. · autor y propietario. Todos los derechos reservados. */
/* ===== Buscar oposiciones: los intereses de cada persona + anuncios del BOE (toda España) y, en Canarias, BOC y BOP (app/buscador.py) =====
   Usa utilidades de app.js ($, esc, ico, api, pintarNav, cabecera). */

let bus = null;            // { intereses, opciones } de /api/buscador
const UN_DIA = 24 * 3600e3;    // las oposiciones no caducan en horas: se busca sola una vez al día
const seguro = (u) => (/^https:\/\//.test(u || "") ? u : "");   // los enlaces vienen de los boletines
const diaCorto = (iso) => new Date(iso + "T12:00").toLocaleDateString("es-ES", { day: "numeric", month: "short" });

function hace(iso) {
  const min = Math.round((Date.now() - new Date(iso)) / 60000);
  if (min < 1) return "ahora mismo";
  if (min < 60) return `hace ${min} min`;
  if (min < 24 * 60) return `hace ${Math.round(min / 60)} h`;
  return `el ${diaCorto(iso.slice(0, 10))}`;
}

async function vistaBuscador() {
  pintarNav("buscador");
  cabecera(`<b>Buscar oposiciones</b>`);
  const d = await api("/api/buscador");
  bus = { intereses: d.intereses, opciones: d.opciones, seguidas: d.seguidas || [], mias: d.mias || {} };
  await comprobarTrabajando();
  $("#vista").innerHTML = `
    <div class="saludo"><h1>Buscar oposiciones</h1>
      <p class="con-ayuda">Te enseño solo las convocatorias que encajan contigo. ${ayudaIco("Miro el BOE (toda España: Estado, comunidades, universidades, diputaciones y ayuntamientos) y, si te interesa Canarias, también su Boletín Oficial y los de sus dos provincias.", "Dónde busca")}</p></div>
    <section class="seccion">${descargoBuscador()}</section>
    <section class="seccion" id="busFiltros"></section>
    <section class="seccion" id="busSeguidas" data-abierto hidden></section>
    <section class="seccion" id="busResultados" data-abierto></section>`;
  if (!d.intereses.configurado) return pintarFiltros(true);
  pintarFiltros(false);
  if (d.buscando) return seguirBusqueda();
  pintarResultados(d);
  if (!d.ultima || d.ultima.desfasada || Date.now() - new Date(d.ultima.hora) > UN_DIA) lanzarBusqueda();
}

/* Aviso (siempre a la vista): es una ayuda más, puede fallar y no sustituye a los boletines oficiales */
function descargoBuscador() {
  return `<div class="aviso aviso-ambar bus-descargo">${ico("alerta")}<div>
    <b>Es una ayuda más, no un servicio oficial.</b> El buscador lee los boletines de forma automática y puede fallar:
    dejarse alguna convocatoria o equivocarse con el plazo. No sustituye a consultar tú los boletines oficiales ni la sede
    del organismo que convoca. Antes de presentarte, comprueba siempre las bases oficiales.
    <details><summary>Qué puede fallar</summary><ul>
      <li><b>Que no encuentre una convocatoria.</b> No todas salen en los boletines que mira la app (los de cada comunidad y
        casi todos los provinciales aún no los lee), una web oficial puede estar caída o cambiar, o el anuncio puede usar
        palabras que no reconoce.</li>
      <li><b>Que la clasifique mal.</b> La profesión, la zona, los estudios que pide y si es de acceso libre se deducen del
        texto del anuncio, y la app se puede equivocar.</li>
      <li><b>Que el plazo no sea exacto.</b> Se calcula contando desde la fecha del boletín y sin festivos. El plazo que vale
        es el que dicen las bases.</li>
      <li><b>Que una novedad de las que sigues no aparezca</b>, o que sea de otra plaza parecida del mismo organismo.</li>
      <li><b>Que el aviso diario se retrase o no llegue</b>: el móvil lo puede aplazar para ahorrar batería, o puede no
        tener internet.</li>
    </ul>
    <p class="small" style="margin:8px 0 0">Ni la app ni su autor se hacen responsables de convocatorias que no encuentre, de
      datos equivocados ni de plazos perdidos. Lo que vale siempre es lo publicado en el boletín oficial.</p></details>
  </div></div>`;
}

/* ----- Intereses ----- */
function nombres(lista, ids) { return ids.map((id) => lista.find((x) => x.id === id)?.nombre).filter(Boolean); }

/* Zonas: «c:canarias», «p:malaga», «i:la_palma» → nombre que ve la persona */
function nombresZonas() {
  const m = {};
  for (const c of bus.opciones.comunidades) {
    m[c.id] = c.provincias.length || c.islas.length ? `${c.nombre} (toda)` : c.nombre;
    c.provincias.forEach((p) => (m[p.id] = c.islas.length ? `${p.nombre} (provincia)` : p.nombre));
    c.islas.forEach((x) => (m[x.id] = x.nombre));
  }
  return m;
}

/* Lo que se busca, en tres partes (los cuadros del resumen) y lo demás */
function partesIntereses(i) {
  const que = [...nombres(bus.opciones.categorias, i.categorias), ...i.palabras];
  const nz = nombresZonas();
  const donde = [i.zonas.length ? i.zonas.map((z) => nz[z]).filter(Boolean).join(", ") : "Toda España"];
  if (i.regional) donde.push(i.zonas.length ? "gobierno de su comunidad, salud y universidades" : "comunidades, salud y universidades");
  if (i.estado) donde.push("Estado");
  const est = i.estudios ? bus.opciones.estudios.find((e) => e.id === i.estudios)?.nombre : "";
  const mas = [`últimos ${i.dias} días`];
  if (i.solo_libre) mas.push("solo acceso libre");
  if (i.excluir.length) mas.push(`sin «${i.excluir.join("», «")}»`);
  if (i.avisar) mas.push("busca sola cada día");
  return { que: que.length ? que.join(", ") : "Todas las profesiones", donde: donde.join(" · "), est: est || "Cualquiera (sin filtrar)", mas: mas.join(" · ") };
}

// Colores de los pasos (los mismos en el formulario y en el resumen)
const PASOS_BUS = { que: "#8b6cf0", donde: "#3b7dd8", est: "#d4862a", como: "#2a9db0" };

function pasoBus(n, k, titulo, nota, cuerpo) {
  return `<div class="paso-bus" id="paso-${k}" style="--c:${PASOS_BUS[k]}">
    <div class="pb-cab"><span class="pb-n">${n}</span><h3>${titulo}</h3>${nota ? `<span class="pb-nota">${nota}</span>` : ""}</div>
    <div class="pb-cuerpo">${cuerpo}</div></div>`;
}

function chips(id, lista, elegidos) {
  return `<div class="selector-chips" id="${id}">${lista.map((x) =>
    `<button type="button" data-id="${esc(x.id)}" class="${elegidos.includes(x.id) ? "sel" : ""}" aria-pressed="${elegidos.includes(x.id)}"><span class="mc" aria-hidden="true"></span>${esc(x.nombre)}</button>`).join("")}</div>`;
}

function casilla(id, marcada, texto) {
  return `<label class="casilla"><input type="checkbox" id="${id}" ${marcada ? "checked" : ""}><span>${texto}</span></label>`;
}

/* «¿Dónde?»: un desplegable para añadir y una etiqueta por zona elegida, que solo se quita con su ✕ */
function opcionesZonas(elegidas) {
  const op = (id, texto) => `<option value="${esc(id)}" ${elegidas.includes(id) ? "disabled" : ""}>${esc(texto)}</option>`;
  return `<option value="">＋ Añadir comunidad, provincia o isla…</option>` + bus.opciones.comunidades.map((c) => {
    if (!c.provincias.length && !c.islas.length) return `<optgroup label="${esc(c.nombre)}">${op(c.id, c.nombre)}</optgroup>`;
    const provs = c.provincias.map((p) => op(p.id, c.islas.length ? `${p.nombre} (provincia)` : p.nombre)
      + c.islas.filter((x) => x.provincia === p.id).map((x) => op(x.id, `   · ${x.nombre}`)).join("")).join("");
    return `<optgroup label="${esc(c.nombre)}">${op(c.id, c.nombre === "País Vasco" ? "Todo el País Vasco" : c.nombre.startsWith("Comunitat") ? `Toda la ${c.nombre}` : `Toda ${c.nombre}`)}${provs}</optgroup>`;
  }).join("");
}

function pintarZonas(zonas) {
  const nz = nombresZonas();
  $("#fZonas").innerHTML = zonas.length
    ? zonas.map((z) => `<span class="zona-chip">${esc(nz[z] || z)}<button type="button" data-quitar="${esc(z)}" title="Quitar" aria-label="Quitar ${esc(nz[z] || z)}">✕</button></span>`).join("")
    : `<span class="muted zona-todas">Toda España. Elige tu comunidad o tu provincia para ver solo lo de tu zona (y buscar más rápido).</span>`;
  $("#fZonaAdd").innerHTML = opcionesZonas(zonas);
  $("#fZonas").querySelectorAll("[data-quitar]").forEach((b) => (b.onclick = () => {
    zonas.splice(zonas.indexOf(b.dataset.quitar), 1);
    pintarZonas(zonas);
  }));
}

function pintarFiltros(abierto) {
  const i = bus.intereses, o = bus.opciones, caja = $("#busFiltros");
  if (!caja) return;
  if (!abierto) {
    const pt = partesIntereses(i);
    const cuadro = (k, n, tit, txt) => `<button type="button" class="br-item" data-ir-paso="${k}" style="--c:${PASOS_BUS[k]}" title="Toca para cambiarlo">
      <span class="br-tit"><span class="pb-n">${n}</span>${tit}<span class="br-lapiz">${ico("flecha")}</span></span><b>${esc(txt)}</b></button>`;
    caja.innerHTML = `<div class="tarjeta bus-resumen">
      <div class="br-cab"><h2 class="h-ico" style="--h:var(--primary)">${ico("buscar")}Lo que busco</h2>
        <button class="btn btn-primario" id="busCambiar">${ico("ajustes")}Cambiar lo que busco</button></div>
      <div class="br-items">${cuadro("que", 1, "Trabajo", pt.que)}${cuadro("donde", 2, "Dónde", pt.donde)}${cuadro("est", 3, "Tus estudios", pt.est)}</div>
      <p class="muted small br-mas">${esc(pt.mas)}</p></div>`;
    $("#busCambiar").onclick = () => pintarFiltros(true);
    caja.querySelectorAll("[data-ir-paso]").forEach((b) => (b.onclick = () => {
      pintarFiltros(true);
      const d = $("#paso-" + b.dataset.irPaso);
      if (d) { d.scrollIntoView({ block: "start" }); d.classList.add("destacar"); setTimeout(() => d.classList.remove("destacar"), 1600); }
    }));
    return;
  }
  caja.innerHTML = `
    <div class="tarjeta opciones-test">
      ${!i.configurado ? `<div class="aviso info" style="margin-top:0">${ico("info")}<div><b>Primero dime qué te interesa.</b>
        Así solo te enseño las oposiciones que son para ti: a un mecánico no le salen las de administrativo, ni al revés.
        Lo puedes cambiar cuando quieras.</div></div>` : ""}
      ${pasoBus(1, "que", "¿De qué quieres trabajar?", "toca una o varias", `
        ${chips("fCat", o.categorias, i.categorias)}
        <p class="muted small" style="margin-top:8px">Sin elegir ninguna: todas las profesiones.</p>
        <label class="etiqueta" for="fPal" style="margin-top:14px">¿No está la tuya? Escríbela</label>
        <input class="campo" id="fPal" maxlength="600" value="${esc(i.palabras.join(", "))}" placeholder="Por ejemplo: socorrista, guía, Tazacorte">
        ${ayudaLinea("Separadas por comas. Sale el anuncio que contenga alguna de esas palabras (además de las profesiones elegidas).", "¿Cómo se escriben?", "Palabras")}`)}
      ${pasoBus(2, "donde", "¿Dónde?", "comunidad, provincia o isla", `
        <div class="zonas-elegidas" id="fZonas"></div>
        <select class="campo campo-destacado" id="fZonaAdd" aria-label="Añadir comunidad, provincia o isla"></select>
        ${ayudaLinea("Una provincia o una isla: sus ayuntamientos, diputación o Cabildo. Una comunidad entera: todos los de sus provincias.", "¿Qué abarca cada zona?", "Zonas")}
        ${casilla("fReg", i.regional, "Gobierno de la comunidad, su servicio de salud y sus universidades <span class='muted'>(de las comunidades que elijas; plazas en cualquier sitio de la comunidad)</span>")}
        ${casilla("fEst", i.estado, "Oposiciones del Estado: ministerios, Justicia, Policía Nacional, UNED… <span class='muted'>(el destino puede estar en cualquier sitio de España)</span>")}`)}
      ${pasoBus(3, "est", "¿Qué estudios tienes?", "", `
        <select class="campo campo-destacado" id="fEstudios" style="max-width:420px" aria-label="Tus estudios">${o.estudios.map((e) =>
          `<option value="${esc(e.id)}" ${i.estudios === e.id ? "selected" : ""}>${esc(e.nombre)}</option>`).join("")}</select>
        ${ayudaLinea("Quito las plazas que piden más estudios que los tuyos (por su grupo: E, C2, C1, B, A2, A1). Las que no dicen su grupo te las enseño siempre.", "¿Para qué sirve?", "Estudios")}`)}
      ${pasoBus(4, "como", "Cómo buscar", "", `
        <div class="etiqueta">Buscar en los últimos</div>
        <div class="segmentado" id="fDias">${[15, 30, 60].map((n) => `<button type="button" data-n="${n}" class="${i.dias === n ? "sel" : ""}">${n} días</button>`).join("")}</div>
        ${casilla("fLib", i.solo_libre, "Solo plazas abiertas a todos (acceso libre) <span class='muted'>— sin promoción interna ni traslados entre funcionarios</span>")}
        ${casilla("fAvisar", i.avisar, "Buscar sola una vez al día y avisarme de lo nuevo <span class='muted'>(en Inicio y, en Android, con una notificación)</span>")}
        <label class="etiqueta" for="fExc" style="margin-top:16px">Descartar si contiene</label>
        <input class="campo" id="fExc" maxlength="600" value="${esc(i.excluir.join(", "))}" placeholder="Por ejemplo: interino, profesorado asociado">`)}
      <div class="empezar">
        <button class="btn btn-primario" id="fGuardar">${ico("buscar")}Guardar y buscar</button>
        ${i.configurado ? `<button class="btn btn-fantasma" id="fCancelar">Cancelar</button>` : ""}
      </div>
      <div id="fError"></div>
    </div>`;
  caja.querySelectorAll(".selector-chips button").forEach((b) => b.onclick = () => {
    b.classList.toggle("sel");
    b.setAttribute("aria-pressed", b.classList.contains("sel"));
  });
  caja.querySelectorAll("#fDias button").forEach((b) => b.onclick = () =>
    caja.querySelectorAll("#fDias button").forEach((x) => x.classList.toggle("sel", x === b)));
  if ($("#fCancelar")) $("#fCancelar").onclick = () => pintarFiltros(false);
  const zonas = [...i.zonas];
  pintarZonas(zonas);
  $("#fZonaAdd").onchange = (e) => {
    const z = e.target.value;
    if (z && !zonas.includes(z)) zonas.push(z);
    pintarZonas(zonas);
  };
  $("#fGuardar").onclick = () => guardarIntereses(zonas);
}

async function guardarIntereses(zonas) {
  const elegidos = (id) => [...document.querySelectorAll(`#${id} button.sel`)].map((b) => b.dataset.id);
  const datos = {
    categorias: elegidos("fCat"), zonas,
    palabras: $("#fPal").value, excluir: $("#fExc").value,
    regional: $("#fReg").checked, estado: $("#fEst").checked, solo_libre: $("#fLib").checked,
    estudios: $("#fEstudios").value, avisar: $("#fAvisar").checked,
    dias: Number($("#fDias button.sel")?.dataset.n || 30),
  };
  $("#fGuardar").disabled = true;
  try {
    bus.intereses = await api("/api/buscador/intereses", {
      method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(datos),
    });
  } catch (e) {
    $("#fGuardar").disabled = false;
    $("#fError").innerHTML = `<div class="aviso error">${ico("alerta")}<div>${esc(e.message)}</div></div>`;
    return;
  }
  pintarFiltros(false);
  // Android: el aviso diario es una notificación (pide permiso si hace falta y programa la búsqueda diaria)
  if (bus.intereses.avisar && typeof window.OpoAudio?.avisosBuscador === "function") {
    try { OpoAudio.avisosBuscador(); } catch { /* APK antiguo */ }
  }
  lanzarBusqueda();
}

/* ----- Búsqueda (en segundo plano en el servidor; aquí se pregunta cómo va) ----- */
async function lanzarBusqueda() {
  try { await api("/api/buscador/buscar", { method: "POST" }); } catch (e) {
    $("#busResultados").innerHTML = `<div class="aviso error">${ico("alerta")}<div>${esc(e.message)}</div></div>`;
    return;
  }
  seguirBusqueda();
}

async function seguirBusqueda() {
  for (;;) {
    let e;
    try { e = await api("/api/buscador/estado"); } catch (err) { e = { buscando: false, error: err.message }; }
    const caja = $("#busResultados");
    if (!caja) return;                       // se fue a otra pantalla: la búsqueda sigue y se verá al volver
    if (!e.buscando) return pintarResultados(e);
    const pct = e.total ? Math.round(100 * e.hecho / e.total) : 0;
    caja.innerHTML = `<div class="tarjeta bus-buscando"><div class="spinner"></div><div style="flex:1">
      <b>${esc(e.fase || "Buscando…")}</b>${e.total ? ` <span class="muted">${e.hecho} de ${e.total}</span>` : ""}
      <div class="progreso-test" style="margin:10px 0 0"><i style="width:${pct}%"></i></div>
      <p class="muted small" style="margin-top:8px">La primera vez tarda algo más. Los días ya leídos se guardan y no se vuelven a descargar.</p>
    </div></div>`;
    await new Promise((r) => setTimeout(r, 700));
  }
}

/* ----- Resultados ----- */
/* La que se está preparando ahora (empezada desde esta tarjeta): ámbar con reloj de arena hasta que acaba.
   localStorage porque el análisis sigue aunque cambies de pantalla; se comprueba con /api/analisis. */
const TRABAJO_BUS = "busTrabajando";
async function comprobarTrabajando() {
  const id = localStorage.getItem(TRABAJO_BUS);
  if (!id) { bus.trabajando = ""; return; }
  const e = await api("/api/analisis").catch(() => null);
  bus.trabajando = e?.estado === "analizando" ? id : "";
  if (!bus.trabajando) localStorage.removeItem(TRABAJO_BUS);
  else vigilarTrabajo();
}
let _relojBus = 0;
function vigilarTrabajo() {
  clearTimeout(_relojBus);
  _relojBus = setTimeout(async () => {
    if (!$("#busResultados")) return;   // ya no estás en el buscador
    const e = await api("/api/analisis").catch(() => null);
    if (e?.estado === "analizando") return vigilarTrabajo();
    localStorage.removeItem(TRABAJO_BUS);
    bus.trabajando = "";
    const d = await api("/api/buscador").catch(() => null);   // ya terminó: su tarjeta pasa a «En Mis oposiciones»
    if (d && $("#busResultados")) { bus.mias = d.mias || {}; pintarResultados(d); }
    if (e?.estado === "error") $("#busResultados")?.insertAdjacentHTML("afterbegin",
      `<div class="aviso error">${ico("alerta")}<div>No se pudieron leer las bases: ${esc(e.error || "")}</div></div>`);
  }, 4000);
}

function tarjetaAnuncio(r) {
  const url = seguro(r.url), pdf = seguro(r.pdf);
  const plazo = r.plazo_boe ? `<span class="chip ambar" title="Estas bases se publican antes; el plazo empieza cuando salga su anuncio en el BOE">${ico("reloj")}Plazo: empieza con el anuncio en el BOE</span>`
    : !r.plazo_fin ? "" : r.abierta
    ? `<span class="chip verde">${ico("reloj")}Plazo hasta ~${diaCorto(r.plazo_fin)}</span>`
    : `<span class="chip">Plazo terminado (~${diaCorto(r.plazo_fin)})</span>`;
  const bop = r.fuente.startsWith("bop");
  // «Añadir a mis oposiciones» con un toque: BOC, BOE con las bases dentro y BOP canario (boletín entero: la IA saca solo
  // este anuncio). Si el BOE remite a otro boletín, se sube ese PDF desde la propia tarjeta (subible).
  const analizable = pdf && r.tipo === "convocatoria" && (r.fuente === "boc" || bop || (r.fuente === "boe" && !r.bases));
  const subible = !analizable && r.tipo === "convocatoria";
  const mia = r.tipo === "convocatoria" && (bus.mias[`${pdf}#${r.id}`] || (!bop && pdf && bus.mias[pdf]) || (subible && bus.mias[r.url]));
  const trabajando = !mia && bus.trabajando === r.id;
  const sigo = bus.seguidas.some((x) => x.id === r.id);
  return `<article class="tarjeta anuncio${mia ? " es-mia" : trabajando ? " trabajando" : sigo ? " la-sigo" : ""}">
    ${mia ? `<div class="marca-anuncio mia">${ico("check")}En Mis oposiciones</div>`
      : trabajando ? `<div class="marca-anuncio trabajo"><span class="reloj-arena" aria-hidden="true">⏳</span>Preparándola… la IA está leyendo las bases</div>` : ""}
    <div class="chips">${r.nueva ? `<span class="chip azul">Nueva</span>` : ""}
      <span class="chip">${esc(r.fuente_nombre)} · ${diaCorto(r.fecha)}</span>
      ${r.lugar || r.isla ? `<span class="chip">${esc(r.lugar || r.isla)}</span>` : ""}
      ${(r.grupos || []).length ? `<span class="chip" title="Grupo de titulación que pide">Grupo ${esc(r.grupos.join(", "))}</span>` : ""}
      ${sigo ? `<span class="chip siguiendo">${ico("check")}La sigues</span>` : ""}${plazo}</div>
    <h3>${esc(r.plaza || r.titulo)}</h3>
    <div class="org">${esc(r.organismo)}</div>
    ${r.plaza ? `<p class="muted small completo" title="Toca para leerlo entero">${esc(r.titulo)}</p>` : ""}
    ${r.bases ? `<p class="small">${ico("archivo")}<span>Bases completas en: ${esc(r.bases)}</span></p>` : ""}
    ${r.motivos.length ? `<p class="small motivo">${ico("check")}<span>Por: ${esc(r.motivos.join(", "))}</span></p>` : ""}
    ${bop ? ayudaLinea(`El enlace abre el boletín entero de ese día: busca dentro «${esc(r.organismo)}». Con «Añadir a mis oposiciones» no hace falta: la app saca solo este anuncio.`, "¿Cómo lo encuentro en el boletín?") : ""}
    <div class="acciones-anuncio">
      ${mia ? `<a class="btn btn-primario btn-mia" href="#/c/${encodeURIComponent(mia)}">${ico("libro")}Abrir</a>`
        : trabajando ? `<button class="btn btn-sec btn-trabajo" disabled><span class="reloj-arena" aria-hidden="true">⏳</span>Preparando…</button>`
        : analizable ? `<button class="btn btn-primario btn-anadir" data-analizar="${esc(pdf)}" data-anuncio="${esc(r.id)}">${ico("diana")}Añadir a mis oposiciones</button>`
        : subible ? `<button class="btn btn-primario btn-anadir" data-subir="${esc(r.id)}">${ico("diana")}Añadir a mis oposiciones</button>` : ""}
      ${url ? `<a class="btn btn-sec" href="${esc(url)}" target="_blank" rel="noopener">${bop ? "Abrir el boletín (PDF)" : "Ver en el " + esc(r.fuente_nombre)}</a>` : ""}
      ${pdf && pdf !== url ? `<a class="btn btn-fantasma" href="${esc(pdf)}" target="_blank" rel="noopener">${ico("archivo")}PDF</a>` : ""}
      ${r.tipo === "convocatoria" && !sigo ? `<button class="btn btn-fantasma" data-seguir="${esc(r.id)}" title="Te aviso cuando salgan sus listas, tribunal, fechas…">${ico("campana")}Seguir</button>` : ""}
    </div>
    ${subible && !mia && !trabajando ? `<div class="subir-bases" hidden>
      <p class="small"><b>Falta el PDF con las bases.</b> ${r.bases ? `Este anuncio dice que están en: <b>${esc(r.bases)}</b>.` : "Este anuncio no trae las bases completas."}</p>
      <ol class="small pasos-subir">
        <li><a class="btn btn-sec btn-peq" href="https://www.google.com/search?q=${encodeURIComponent(`${r.bases || ""} ${r.organismo} ${r.plaza || r.titulo}`.slice(0, 300))}" target="_blank" rel="noopener">${ico("buscar")}Buscar ese boletín ↗</a>
          y descarga su PDF.</li>
        <li><button class="btn btn-primario btn-peq" data-elegir-bases>${ico("subir")}Elegir el PDF de las bases</button>
          <span class="muted">Si es el boletín entero, no pasa nada: la app saca solo esta convocatoria.</span></li>
      </ol>
      <input type="file" accept="application/pdf,.pdf" multiple hidden data-pdf-bases></div>` : ""}
    ${analizable || subible ? `<p class="small estado-analizar" hidden></p>` : ""}
  </article>`;
}

let ultimaPintada = {};   // lo último pintado: para repintar al cambiar el estado de una tarjeta
function pintarResultados(d) {
  const caja = $("#busResultados");
  if (!caja) return;
  ultimaPintada = d;
  if (d.mias) bus.mias = d.mias;
  const u = d.ultima;
  const error = d.error ? `<div class="aviso error">${ico("alerta")}<div>${esc(d.error)}</div></div>` : "";
  if (!u) {
    caja.innerHTML = error || `<div class="tarjeta vacio"><div class="ico">${ico("buscar")}</div><b>Todavía no has buscado</b>
      <button class="btn btn-primario" id="busOtraVez" style="margin-top:12px">${ico("buscar")}Buscar ahora</button></div>`;
    if ($("#busOtraVez")) $("#busOtraVez").onclick = lanzarBusqueda;
    return;
  }
  if (d.seguidas) bus.seguidas = d.seguidas;
  const conv = u.resultados.filter((r) => r.tipo === "convocatoria");
  const otros = u.resultados.filter((r) => r.tipo !== "convocatoria");
  const nuevas = u.resultados.filter((r) => r.nueva).length;
  caja.innerHTML = `${error}
    <div class="titulo"><h2>Convocatorias</h2><span class="muted">${conv.length || ""}</span>
      <span class="acciones"><span class="muted small">${nuevas ? `<b style="color:var(--primary)">${nuevas} ${nuevas === 1 ? "nueva" : "nuevas"}</b> · ` : ""}Actualizado ${hace(u.hora)}</span>
      <button class="btn btn-sec" id="busOtraVez">${ico("buscar")}Buscar ahora</button></span></div>
    ${u.desfasada ? `<div class="aviso info">${ico("info")}<div>Has cambiado lo que te interesa: pulsa «Buscar ahora» para ver los resultados nuevos.</div></div>` : ""}
    ${u.avisos.map((a) => `<div class="aviso aviso-ambar">${ico("alerta")}<div>${esc(a)}</div></div>`).join("")}
    ${conv.length ? `<div class="bus-lista">${conv.map(tarjetaAnuncio).join("")}</div>` : `
      <div class="tarjeta vacio"><div class="ico">${ico("buscar")}</div><b>Ninguna convocatoria nueva que encaje contigo</b>
        en los últimos ${u.dias} días. Prueba a elegir más profesiones, más zonas o a buscar en 60 días.</div>`}
    ${otros.length ? `<details class="bus-otros"><summary><b>Otros anuncios de tus oposiciones</b> (${otros.length})
        <span class="muted">· listas de admitidos, tribunales, fechas de examen, cambios en las bases…</span></summary>
      <div class="bus-lista">${otros.map(tarjetaAnuncio).join("")}</div></details>` : ""}
    <p class="muted small" style="margin-top:16px">Fuentes: ${esc(u.fuentes.join(", "))} · últimos ${u.dias} días.
      El plazo es aproximado (cuenta los días hábiles sin festivos): confírmalo siempre en las bases.</p>`;
  $("#busOtraVez").onclick = lanzarBusqueda;
  const cajaSeg = $("#busSeguidas");
  cajaSeg.innerHTML = bloqueSeguidas();
  cajaSeg.hidden = !bus.seguidas.length;
  activarSeguir(caja, d);
  activarSeguir(cajaSeg, d);
  api("/api/buscador/visto", { method: "POST" }).catch(() => {});   // lo nuevo ya se ha visto (aviso de Inicio)
  caja.querySelectorAll(".completo").forEach((p) => p.onclick = () => p.classList.toggle("abierto"));
  // «Añadir a mis oposiciones»: la analiza (y la sigue) sin descargar ni subir nada; si ya estaba, abre su ficha
  const botones = () => caja.querySelectorAll("[data-analizar], [data-subir], [data-elegir-bases]");
  const empezada = (d, est) => {
    if (d.seguidas) bus.seguidas = d.seguidas;
    if (d.ya) { location.hash = "#/c/" + encodeURIComponent(d.id); return; }   // ya estaba en Mis oposiciones
    const tarjetaId = est.closest(".anuncio")?.querySelector("[data-anuncio], [data-subir]");
    const anuncioId = tarjetaId?.dataset.anuncio || tarjetaId?.dataset.subir || "";
    if (anuncioId && d.estado === "analizando") {
      localStorage.setItem(TRABAJO_BUS, anuncioId);
      bus.trabajando = anuncioId;
      vigilarAnalisis();
      vigilarTrabajo();
      pintarResultados({ ...ultimaPintada, seguidas: bus.seguidas });
      return;
    }
    est.style.color = "";
    est.innerHTML = `${ico("check")} <b>Añadiéndola a Mis oposiciones.</b> La IA está leyendo las bases (1–2 minutos); puedes seguir usando la app,
      te aviso arriba cuando acabe. ${d.seguidas ? "También la sigues: te aviso de listas, tribunal y fechas." : ""}`;
    botones().forEach((x) => (x.disabled = false));
    vigilarAnalisis();
  };
  const fallo = (e, est) => { est.style.color = "var(--danger)"; est.textContent = e.message; botones().forEach((x) => (x.disabled = false)); };
  caja.querySelectorAll("[data-analizar]").forEach((b) => (b.onclick = async () => {
    const est = b.closest(".anuncio").querySelector(".estado-analizar");
    botones().forEach((x) => (x.disabled = true));   // una a la vez
    est.hidden = false; est.style.color = "";
    est.textContent = "Descargando las bases del boletín… Enseguida empieza a leerlas la IA.";
    try {
      empezada(await api("/api/buscador/analizar", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: b.dataset.analizar, id: b.dataset.anuncio }) }), est);
    } catch (e) { fallo(e, est); }
  }));
  // El BOE remite a otro boletín: se sube ese PDF aquí mismo
  caja.querySelectorAll("[data-subir]").forEach((b) => (b.onclick = () => {
    const tarjeta = b.closest(".anuncio"), panel = tarjeta.querySelector(".subir-bases");
    panel.hidden = !panel.hidden;
    if (!panel.hidden) panel.scrollIntoView({ behavior: "smooth", block: "nearest" });
    const input = panel.querySelector("[data-pdf-bases]"), est = tarjeta.querySelector(".estado-analizar");
    panel.querySelector("[data-elegir-bases]").onclick = () => { input.value = ""; input.click(); };
    input.onchange = async () => {
      if (!input.files.length) return;
      const fd = new FormData();
      [...input.files].slice(0, 5).forEach((f) => fd.append("archivo", f));
      fd.append("id", b.dataset.subir);
      botones().forEach((x) => (x.disabled = true));
      est.hidden = false; est.style.color = ""; est.textContent = "Subiendo el PDF…";
      try { empezada(await api("/api/buscador/subir-bases", { method: "POST", body: fd }), est); panel.hidden = true; }
      catch (e) { fallo(e, est); }
    };
  }));
}

/* ----- Convocatorias que sigues: sus listas, tribunal, fechas… (se buscan en cada búsqueda) ----- */
function bloqueSeguidas() {
  if (!bus.seguidas.length) return "";
  const linea = (n) => {
    const url = seguro(n.url);
    return `<li class="${n.vista ? "" : "nueva"}">${n.vista ? "" : `<span class="chip azul">Nueva</span>`}
      <span class="chip">${esc(n.fuente_nombre)} · ${diaCorto(n.fecha)}</span>
      <span class="t" title="Toca para leerlo entero">${esc(n.titulo)}</span>
      ${url ? `<a class="btn btn-fantasma btn-peq" href="${esc(url)}" target="_blank" rel="noopener">Ver</a>` : ""}</li>`;
  };
  const sinVer = (x) => x.novedades.some((n) => !n.vista);
  const orden = [...bus.seguidas].sort((a, b) => sinVer(b) - sinVer(a));   // primero las que tienen novedades
  return `<div class="titulo"><h2>Las que sigues</h2><span class="muted">${bus.seguidas.length}</span></div>
    <div class="bus-lista">${orden.map((x) => `<article class="tarjeta anuncio seguida">
      <div class="chips"><span class="chip">${esc(x.fuente_nombre)} · ${diaCorto(x.fecha)}</span>
        ${x.lugar ? `<span class="chip">${esc(x.lugar)}</span>` : ""}</div>
      <h3>${esc(x.plaza || x.titulo)}</h3>
      <div class="org">${esc(x.organismo)}</div>
      ${x.novedades.length ? `<ul class="novedades">${x.novedades.slice(0, 8).map(linea).join("")}</ul>`
        : `<p class="muted small">Todavía no ha salido nada nuevo (listas, tribunal, fechas…). Lo miro en cada búsqueda.</p>`}
      <div class="acciones-anuncio">
        ${seguro(x.url) ? `<a class="btn btn-sec" href="${esc(seguro(x.url))}" target="_blank" rel="noopener">Ver la convocatoria</a>` : ""}
        <button class="btn btn-fantasma" data-dejar="${esc(x.id)}">Dejar de seguir</button>
      </div></article>`).join("")}</div>`;
}

function activarSeguir(caja, d) {
  caja.querySelectorAll(".novedades .t").forEach((t) => (t.onclick = () => t.classList.toggle("abierto")));
  caja.querySelectorAll("[data-seguir]").forEach((b) => (b.onclick = async () => {
    b.disabled = true;
    try {
      const r = await api("/api/buscador/seguir", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: b.dataset.seguir }) });
      bus.seguidas = r.seguidas;
      pintarResultados({ ...d, seguidas: r.seguidas });
    } catch (e) { b.disabled = false; alert(e.message); }
  }));
  // Dejar de seguir: pregunta antes (que no se quite sin querer)
  caja.querySelectorAll("[data-dejar]").forEach((b) => (b.onclick = async () => {
    const x = bus.seguidas.find((s) => s.id === b.dataset.dejar);
    if (!confirm(`¿Dejar de seguir «${(x?.plaza || x?.titulo || "").slice(0, 80)}»? Se borran sus novedades guardadas.`)) return;
    try {
      const r = await api("/api/buscador/dejar", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: b.dataset.dejar }) });
      bus.seguidas = r.seguidas;
      pintarResultados({ ...d, seguidas: r.seguidas });
    } catch (e) { alert(e.message); }
  }));
}
