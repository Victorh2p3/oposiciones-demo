"use strict";
/* © VicH. · autor y propietario. Todos los derechos reservados. */
/* ===== Preparador de oposiciones — interfaz ===== */

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
/* App de Android (APK): el servidor marca la página; en el PC no hay marca */
const ANDROID = document.documentElement.dataset.plataforma === "android";
/* En la app de Android los enlaces «target=_blank» no hacen nada (la WebView no abre ventanas nuevas): se abren
   como enlace normal y MainActivity.shouldOverrideUrlLoading los manda al navegador del móvil. */
if (ANDROID) document.addEventListener("click", (e) => {
  const a = e.target.closest?.('a[target="_blank"]');
  if (!a || !/^https?:/i.test(a.href) || a.href.startsWith(location.origin + "/")) return;
  e.preventDefault(); e.stopPropagation();
  location.href = a.href;
}, true);
/* Búsqueda del texto oficial de una norma que no está en el BOE (igual que normas.busqueda en el servidor) */
const buscarNorma = (n) => "https://www.google.com/search?q=" + encodeURIComponent(`${n} texto oficial`);
const AQUI = ANDROID ? "este móvil" : "este ordenador";

/* Iconos (trazos 24×24) */
const ICONOS = {
  inicio: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  libro: "M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2zm0 15a2 2 0 0 0 2 2h13v-4",
  diana: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm0-4a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0-4a1 1 0 1 0 0-2 1 1 0 0 0 0 2z",
  grafico: "M4 20V10m6 10V4m6 16v-7m4 7H2",
  subir: "M12 16V4m0 0-5 5m5-5 5 5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3",
  bajar: "M12 4v12m0 0-5-5m5 5 5-5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3",
  imagen: "M4 5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zm0 11 5-5 4 4 2-2 5 5M15.5 9.5h.01",
  movil: "M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm3 17h2",
  papelera: "M4 7h16M10 11v6m4-6v6M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13M9 7V4h6v3",
  reloj: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm0-13v4l3 2",
  lista: "M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01",
  alerta: "M12 9v4m0 4h.01M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z",
  check: "M20 6 9 17l-5-5",
  buscar: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zm10 2-4.35-4.35",
  archivo: "M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zm0 0v6h6",
  trofeo: "M8 21h8m-4-4v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1a3 3 0 0 0 3 3m10-4h3v1a3 3 0 0 1-3 3",
  info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm0-5v-5m0-3h.01",
  play: "M8 5.5v13l10.5-6.5z",
  pausa: "M8 5v14m8-14v14",
  siguiente: "M6 6v12l8.5-6zM18 6v12",
  anterior: "M18 6v12l-8.5-6zM6 6v12",
  atras: "M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4m2 2v5m3-5h2.5v2.5H13V15h2.5",
  auriculares: "M4 15v-3a8 8 0 0 1 16 0v3M4 15h3v5H5a1 1 0 0 1-1-1zm16 0h-3v5h2a1 1 0 0 0 1-1z",
  edificio: "M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16m0-10h2a2 2 0 0 1 2 2v8M2 21h20M8 7h4M8 11h4M8 15h4",
  rayo: "M13 2 4 14h7l-1 8 9-12h-7z",
  flecha: "M9 18l6-6-6-6",
  cerrar: "M18 6 6 18M6 6l12 12",
  minimizar: "M5 18h14",
  apagar: "M12 3v8M6.3 6.8a8 8 0 1 0 11.4 0",
  ajustes: "M4 6h9m4 0h3M4 12h3m4 0h9M4 18h11m4 0h1M15 4v4M9 10v4M17 16v4",
  llave: "M15 7a4 4 0 1 1-3.9 4.9L3 20v-3h3v-3h3l2.1-2.1A4 4 0 0 1 15 7zm1 1h.01",
  ojo: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  calendario: "M7 3v3m10-3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z",
  ayuda: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9a2.5 2.5 0 1 1 3.4 2.3c-.6.3-.9.9-.9 1.6v.6m0 3h.01",
  carta: "M4 6h16v12H4zm0 1 8 6 8-6",
  menu: "M4 6h16M4 12h16M4 18h16",
  lapiz: "M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19zM14.5 6.5l3 3",
  balanza: "M12 3v18M7 21h10M4 7h16M4 7l-2.5 6.5a2.5 2.5 0 0 0 5 0zm16 0-2.5 6.5a2.5 2.5 0 0 0 5 0z",
  chat: "M4 5h16v11H9l-5 4zM8 9h8m-8 3h5",
  campana: "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0",
};
const ico = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONOS[n]}"/></svg>`;

/* ---- Ayuda emergente: un «?» junto a lo que explica; al pulsarlo sale un globo con la explicación (en vez de párrafos
   siempre a la vista). ayudaIco(html, titulo, texto) devuelve el botón (con texto: pastilla); el html va dentro del globo (puede llevar <b>, <a>…).
   Un solo oyente para toda la app: vale para lo que se pinte con innerHTML en cualquier pantalla. */
function ayudaIco(html, titulo = "", texto = "") {
  return `<button type="button" class="ayuda-ico${texto ? " con-texto" : ""}" ${texto ? "" : `aria-label="${esc(titulo ? "Ayuda: " + titulo : "Ayuda")}"`}
    aria-expanded="false" data-ayuda="${esc(html)}" data-ayuda-tit="${esc(titulo)}">${ico("ayuda")}${texto ? `<span>${esc(texto)}</span>` : ""}</button>`;
}
/* La misma ayuda como pastilla con una frase («¿Qué archivos valen?»), en su propia línea, debajo de un campo. */
const ayudaLinea = (html, texto, titulo = "") => `<div class="ayuda-linea">${ayudaIco(html, titulo, texto)}</div>`;
let _globo = null;
function cerrarGlobo() {
  if (!_globo) return;
  _globo.boton?.setAttribute("aria-expanded", "false");
  _globo.el.remove();
  _globo = null;
}
function abrirGlobo(b) {
  const abierto = _globo?.boton === b;
  cerrarGlobo();
  if (abierto) return;                       // segundo toque en el mismo «?»: se cierra
  const el = document.createElement("div");
  el.className = "globo-ayuda";
  el.setAttribute("role", "dialog");
  el.innerHTML = `<button type="button" class="globo-cerrar" aria-label="Cerrar">${ico("cerrar")}</button>
    ${b.dataset.ayudaTit ? `<b class="globo-tit">${esc(b.dataset.ayudaTit)}</b>` : ""}<div class="globo-txt">${b.dataset.ayuda}</div>`;
  document.body.append(el);
  const r = b.getBoundingClientRect(), W = document.documentElement.clientWidth;
  const ancho = el.offsetWidth;
  const izq = Math.max(8, Math.min(r.left + r.width / 2 - ancho / 2, W - ancho - 8));
  let arriba = r.bottom + 8;
  const abajo = arriba + el.offsetHeight > innerHeight - 8 && r.top - el.offsetHeight - 8 > 8;   // no cabe debajo: encima
  if (abajo) arriba = r.top - el.offsetHeight - 8;
  el.style.left = `${izq + scrollX}px`;
  el.style.top = `${arriba + scrollY}px`;
  el.style.setProperty("--flecha", `${r.left + r.width / 2 - izq}px`);
  el.classList.toggle("encima", abajo);
  b.setAttribute("aria-expanded", "true");
  _globo = { el, boton: b };
  el.querySelector(".globo-cerrar").onclick = cerrarGlobo;
}
// en fase de captura: el «?» no abre ni cierra la tarjeta o el desplegable donde está
document.addEventListener("click", (e) => {
  const b = e.target.closest?.(".ayuda-ico");
  if (b) { e.preventDefault(); e.stopPropagation(); abrirGlobo(b); return; }
  if (_globo && !_globo.el.contains(e.target)) cerrarGlobo();
}, true);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && _globo) { const b = _globo.boton; cerrarGlobo(); b?.focus(); }
  if ((e.key === "Enter" || e.key === " ") && e.target.closest?.(".ayuda-ico")) e.stopPropagation();   // no abre la tarjeta
}, true);
addEventListener("hashchange", cerrarGlobo);
let _anchoGlobo = innerWidth;      // en el móvil, al desplazar cambia el alto (barras del navegador): solo cuenta el ancho
addEventListener("resize", () => { if (innerWidth !== _anchoGlobo) { _anchoGlobo = innerWidth; cerrarGlobo(); } });

const TIPOS = {
  test: "Tipo test", supuesto_practico: "Supuesto práctico", desarrollo: "Desarrollo",
  oral: "Oral", fisica: "Prueba física", idioma: "Idioma", otro: "Otra prueba",
};

/* ----- Red ----- */
async function api(url, opciones) {
  const r = await fetch(url, opciones);
  if (r.status === 401) { location.href = "/login"; throw new Error("Sesión caducada"); }
  const d = await r.json().catch(() => ({}));
  if (r.status === 403 && /no está activada/.test(d.detail || "")) { location.href = "/activar"; throw new Error(d.detail); }
  if (!r.ok) throw new Error(d.detail || `Error ${r.status}`);
  return d;
}

/* ----- Oposición activa: la que se está preparando. Se guarda en la app (igual en el PC y en el móvil) ----- */
async function oposicionActiva() {
  try {
    const { id } = await api("/api/activa");
    id ? localStorage.setItem("ultimaConvocatoria", id) : localStorage.removeItem("ultimaConvocatoria");
    return id;
  } catch { return localStorage.getItem("ultimaConvocatoria"); }
}

async function cambiarActiva(id) {
  await api("/api/activa", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
  localStorage.setItem("ultimaConvocatoria", id);
  ponerColorOp(id);
  if (typeof cerrarAudioDeOtra === "function") cerrarAudioDeOtra(id);
  pintarOpMenu();
}

/* Menú: tarjeta «Preparando» con el color y el número (orden de Inicio) de la oposición elegida, y «Cambiar de oposición».
   Estudiar y Practicar llevan una raya de ese color: trabajan solo con ella. En el móvil, el número sale también en la cabecera. */
/* Orden de las oposiciones (y su número): primero la del examen más próximo; las que no tienen fecha (o ya pasó), detrás,
   en el orden de siempre. Lo usan Inicio, el menú y el selector «Cambiar de oposición». */
function ordenarOps(lista) {
  const dias = (c) => { const d = c.seguimiento?.comparativa?.dias; return d != null && d >= 0 ? d : Infinity; };
  return lista.map((c, i) => [c, i]).sort((a, b) => dias(a[0]) - dias(b[0]) || a[1] - b[1]).map(([c]) => c);
}

/* Cuenta atrás corta para el menú y las barras: «Faltan 20 días», «Es mañana», «Es hoy» (vacío si no hay fecha) */
function diasExamen(c) {
  const d = c?.seguimiento?.comparativa?.dias;
  if (d == null || d < 0) return "";
  return d === 0 ? "El examen es hoy" : d === 1 ? "El examen es mañana" : `Faltan ${d} días`;
}

async function pintarOpMenu() {
  const caja = $("#opMenu"), cab = $("#opCab");
  if (!caja) return;
  let lista = [], id = null;
  try { [lista, id] = await Promise.all([api("/api/convocatorias"), oposicionActiva()]); } catch { return; }
  lista = ordenarOps(lista);
  const i = lista.findIndex((c) => c.id === id), raiz = document.documentElement;
  raiz.classList.toggle("hay-op", i >= 0);
  if (i < 0) { caja.innerHTML = ""; if (cab) { cab.innerHTML = ""; cab.classList.remove("ver"); } return; }
  const c = lista[i];
  raiz.style.setProperty("--opa", colorOp(c.id));
  const sig = lista.length > 1 ? lista[(i + 1) % lista.length] : null;
  caja.innerHTML = `<div class="op-fila">
    <a class="op-actual" href="#/c/${encodeURIComponent(c.id)}" title="Abrir su ficha">
      <span class="op-num">${i + 1}</span>
      <span class="op-txt"><span class="etq">Preparando${lista.length > 1 ? ` · ${i + 1} de ${lista.length}` : ""}</span>
        <b>${esc(c.titulo)}</b>${c.organismo ? `<small>${esc(c.organismo)}</small>` : ""}
        ${diasExamen(c) ? `<span class="op-dias">${ico("reloj")}${diasExamen(c)}</span>` : `<span class="op-dias sin">Sin fecha de examen</span>`}</span></a>
    ${sig ? `<button type="button" class="op-sig" data-op-sig style="--opm:${colorOp(sig.id)}" title="Pasar a la siguiente: ${(i + 1) % lista.length + 1} · ${esc(sig.titulo)}"
      aria-label="Pasar a la siguiente oposición: ${esc(sig.titulo)}"><span class="sig-etq">Siguiente</span><span class="op-num">${(i + 1) % lista.length + 1}</span>
      <span class="sig-tit">${esc(sig.titulo)}</span>${ico("siguiente")}</button>` : ""}</div>
    ${lista.length > 1 ? `<details class="op-cambiar"><summary>${ico("flecha")}Elegir otra</summary>
      ${lista.map((x, j) => x.id === c.id ? "" : `<button type="button" data-op="${esc(x.id)}" style="--opm:${colorOp(x.id)}"><span class="op-num">${j + 1}</span><span class="op-cual">${esc(x.titulo)}${diasExamen(x) ? `<small>${diasExamen(x)}</small>` : ""}</span></button>`).join("")}</details>` : ""}`;
  caja.querySelectorAll("[data-op]").forEach((b) => (b.onclick = () => { cerrarMenuSinHistoria(); irAOp(b.dataset.op); }));
  caja.querySelector("[data-op-sig]")?.addEventListener("click", () => irAOp(sig.id));
  if (cab) {
    // Cabecera del móvil: con varias oposiciones, un toque en el número pasa a la siguiente
    cab.textContent = i + 1; cab.classList.add("ver"); cab.classList.toggle("ciclo", !!sig);
    cab.title = cab.ariaLabel = `Preparando: ${c.titulo}${diasExamen(c) ? " · " + diasExamen(c) : ""}${sig ? ". Toca para pasar a la siguiente" : ""}`;
    cab.onclick = sig ? (e) => { e.preventDefault(); irAOp(sig.id); } : null;
  }
}

/* Cambiar de oposición con un toque (menú, cabecera e Inicio): la elige, avisa con su nombre y repinta la pantalla.
   En la ficha de otra oposición, pasa a la ficha de la nueva. La elegida queda guardada (datos/activa.json): al volver a
   abrir la app, la última. */
async function irAOp(id) {
  let lista;
  try { await cambiarActiva(id); lista = ordenarOps(await api("/api/convocatorias")); } catch (e) { alert(e.message); return; }
  const n = lista.findIndex((x) => x.id === id), c = lista[n];
  if (c) avisoOp(c, n + 1, lista.length);
  if (location.hash.startsWith("#/c/")) location.hash = "#/c/" + encodeURIComponent(id); else enrutar();
}

function avisoOp(c, n, total) {
  let a = $("#avisoOp");
  if (!a) { a = document.createElement("div"); a.id = "avisoOp"; a.setAttribute("role", "status"); document.body.appendChild(a); }
  a.style.setProperty("--opm", colorOp(c.id));
  a.innerHTML = `<span class="op-num">${n}</span><span><small>Ahora preparas${total > 1 ? ` · ${n} de ${total}` : ""}</small><b>${esc(c.titulo)}</b></span>`;
  a.classList.remove("ver"); void a.offsetWidth; a.classList.add("ver");
  clearTimeout(a._t); a._t = setTimeout(() => a.classList.remove("ver"), 2600);
}

/* Barra «Estás preparando…» de Practicar y Progreso (con selector si hay varias) */
function barraActiva(c, lista) {
  // c puede ser la ficha completa (sin seguimiento): se toma su entrada de la lista para el número, la cuenta atrás y el selector
  c = lista.find((x) => x.id === c.id) || lista.find((x) => x.titulo === c.titulo && x.organismo === c.organismo) || c;
  const n = ordenarOps(lista).findIndex((x) => x.id === c.id) + 1;
  return `
    <div class="barra-activa tarjeta seccion" style="--opa:${colorOp(c.id)}">
      <div class="ico op-num-barra">${lista.length > 1 && n ? n : ico("diana")}</div>
      <div class="txt"><span class="etq">Estás preparando</span><b>${esc(c.titulo)}</b>${c.organismo ? `<span class="muted small">${esc(c.organismo)}</span>` : ""}
        ${diasExamen(c) ? `<span class="op-dias">${ico("reloj")}${diasExamen(c)}</span>` : ""}</div>
      ${lista.length > 1 ? `<label class="cambiar"><span class="muted small">Cambiar de oposición</span>
        <select id="cambiarActiva">${ordenarOps(lista).map((x, j) => `<option value="${esc(x.id)}" ${x.id === c.id ? "selected" : ""}>${j + 1} · ${esc(x.titulo)}</option>`).join("")}</select></label>` : ""}
    </div>`;
}

function activarBarra(alCambiar) {
  $("#cambiarActiva")?.addEventListener("change", async (e) => {
    try { await cambiarActiva(e.target.value); alCambiar(e.target.value); } catch (err) { alert(err.message); }
  });
}

/* Tests generados y aún sin entregar: se guardan hasta terminarlos */
function nombreTest(x) {
  if (x.examen) return `Examen completo · parte ${x.examen.parte} de ${x.examen.de}`;
  if (x.examen_real) return `Examen real · ${x.examen_real.titulo}${x.examen_real.anio ? ` (${x.examen_real.anio})` : ""}`;
  const dif = { dificil: " · Difícil", maxima: " · Máxima" }[x.dificultad] || "";
  return ({ temas: "Test por temas", simulacro: "Simulacro de examen", supuesto: "Supuesto práctico" }[x.modo] || "Test") + dif;
}

async function pintarPendientes(convId, sel, compacto = false) {
  const caja = $(sel);
  if (!caja || !convId) return;
  let p = [];
  try { p = (await api(`/api/convocatorias/${encodeURIComponent(convId)}/pendientes`)).pendientes; } catch { /* sin lista */ }
  if (!$(sel)) return;
  if (!p.length) { caja.innerHTML = ""; return; }
  const ver = compacto ? p.slice(0, 3) : p;
  const t = (s) => (s < 60 ? `${s} s` : `${Math.floor(s / 60)} min`);
  caja.innerHTML = `
    <div class="titulo"><h2 class="tit-ex h-ico" style="--h:var(--warn)">${ico("reloj")}Tests sin terminar</h2><span class="muted">${p.length}</span></div>
    <div class="historial">${ver.map((x) => `
      <div class="tarjeta intento pendiente">
        <div class="nota-chip pend">${Math.round((100 * x.respondidas) / x.preguntas)}%</div>
        <div><b>${esc(nombreTest(x))}</b> · ${x.preguntas} preguntas
          <div class="muted small">${x.respondidas} respondidas${x.segundos ? ` · ${t(x.segundos)} usados${x.duracion_min ? ` de ${x.duracion_min} min` : ""}` : ""} · ${fecha(x.actualizado)}</div></div>
        <div class="acciones-ex">
          <a class="btn btn-primario" href="#/practicar/${encodeURIComponent(x.id)}">Continuar</a>
          ${compacto ? "" : `<button class="btn btn-fantasma" data-descartar="${esc(x.id)}" data-parte="${x.examen ? 1 : 0}" title="Descartar este test" aria-label="Descartar">✕</button>`}
        </div>
      </div>`).join("")}</div>
    ${compacto && p.length > ver.length ? `<p class="muted small"><a href="#/practicar">Ver los ${p.length} en Practicar</a></p>` : ""}`;
  caja.querySelectorAll("[data-descartar]").forEach((b) => (b.onclick = async () => {
    const msg = b.dataset.parte === "1" ? "¿Descartar este examen completo? Se borran sus partes sin terminar y no se pueden recuperar."
      : "¿Descartar este test sin terminar? Se borra y no se puede recuperar.";
    if (!confirm(msg)) return;
    try { await api(`/api/practica/${encodeURIComponent(b.dataset.descartar)}`, { method: "DELETE" }); } catch (e) { alert(e.message); }
    pintarPendientes(convId, sel, compacto);
  }));
}

/* ----- Navegación ----- */
// Menú lateral por grupos (titulito al cambiar de grupo). La barra de abajo (móvil) usa TABBAR, con su propio orden.
const MANUAL_WEB = "https://victorh2p3.github.io/oposiciones-demo/manual.html";
const PRIVACIDAD_WEB = "https://victorh2p3.github.io/oposiciones-demo/privacidad.html";   // la misma que se da a Google Play
const SECCIONES = [
  // Solo se ve (destellando) si hay versión nueva: la clase html.hay-act la pone comprobarActualizacion
  { id: "actualizar", ruta: "#/actualizar", nombre: "Actualizar la app", icono: "rayo", clase: "nav-act" },
  { id: "inicio", ruta: "#/", nombre: "Inicio", icono: "inicio" },
  { id: "temario", ruta: "#/temario", nombre: "Temario", icono: "libro", grupo: "Estudiar" },
  { id: "escuchar", ruta: "#/escuchar", nombre: "Escuchar", icono: "auriculares", grupo: "Estudiar" },
  { id: "notebook", ruta: "#/notebook", nombre: "Gemini Notebook", icono: "libro", grupo: "Estudiar" },
  { id: "practicar", ruta: "#/practicar", nombre: "Practicar", icono: "diana", grupo: "Practicar" },
  { id: "examenes", ruta: "#/examenes", nombre: "Exámenes de otros años", icono: "archivo", grupo: "Practicar" },
  { id: "progreso", ruta: "#/progreso", nombre: "Progreso", icono: "grafico", grupo: "Practicar" },
  { id: "historial", ruta: "#/historial", nombre: "Mis oposiciones", icono: "calendario", grupo: "Mis oposiciones" },
  { id: "buscador", ruta: "#/buscar", nombre: "Buscar oposiciones", icono: "buscar", grupo: "Mis oposiciones" },
  { id: "ia", ruta: "#/ia", nombre: "Inteligencia artificial", icono: "llave", grupo: "La app" },
  { id: "ajustes", ruta: "#/ajustes", nombre: "Ajustes", icono: "ajustes", grupo: "La app" },
  { id: "ayuda", ruta: "#/ayuda", nombre: "Ayuda", icono: "ayuda", grupo: "La app" },
  { id: "autor", ruta: "#/mensajes", nombre: "Mensajes con el autor", icono: "chat", grupo: "La app" },
  { id: "web", ruta: MANUAL_WEB, nombre: "Manual en la web", icono: "libro", grupo: "La app", externo: true },
];
/* Mensajes del autor sin leer: número en el menú y punto en el botón ☰ (html.hay-msg). Se mira al abrir y cada 5 minutos. */
let MSG_NUEVOS = 0;
function ponerMensajesNuevos(n) {
  if (n === MSG_NUEVOS) return;
  MSG_NUEVOS = n;
  document.documentElement.classList.toggle("hay-msg", n > 0);
  const a = document.querySelector('#nav a[href="#/mensajes"]');
  if (!a) return;
  a.querySelector(".nav-msg")?.remove();
  if (n) a.insertAdjacentHTML("beforeend", `<span class="nav-msg" aria-label="${n} sin leer">${n}</span>`);
}
const TABBAR = ["inicio", "temario", "practicar", "progreso", "escuchar", "ajustes"];

function pintarNav(activa) {
  let grupo = null;
  $("#nav").innerHTML = SECCIONES.map((s) => {
    const titulo = s.grupo && s.grupo !== grupo ? `<div class="nav-grupo${s.grupo === "Estudiar" || s.grupo === "Practicar" ? " de-op" : ""}">${s.grupo}</div>` : "";
    grupo = s.grupo || grupo;
    const deOp = s.grupo === "Estudiar" || s.grupo === "Practicar";
    return `${titulo}<a href="${s.ruta}" class="${s.id === activa ? "activo" : ""} ${s.clase || ""}${deOp ? " de-op" : ""}"${s.externo ? ' target="_blank" rel="noopener"' : ""}>${ico(s.icono)}${s.nombre}
      ${s.externo ? '<span class="nav-externo" aria-label="(se abre en el navegador)">↗</span>' : ""}${s.clase === "nav-act" ? '<span class="nueva-act">Nueva</span>' : ""}${s.id === "autor" && MSG_NUEVOS ? `<span class="nav-msg" aria-label="${MSG_NUEVOS} sin leer">${MSG_NUEVOS}</span>` : ""}</a>`;
  }).join("");
  $("#tabbar").innerHTML = TABBAR.map((id) => SECCIONES.find((s) => s.id === id)).map((s) => `
    <a href="${s.ruta}" class="${s.id === activa ? "activo" : ""}">${ico(s.icono)}${s.nombre}</a>`).join("");
}

/* ----- Menú desplegable (móvil y tablet en vertical, ≤860 px): el botón ☰ de la cabecera abre el menú lateral
   completo (con Notebook, Mis oposiciones, Buscar, Ayuda y el estado de la IA, que no caben en la barra de abajo). ----- */
function menuDesplegable(abrir) {
  const m = $("#menuLateral"), b = $("#btnMenu");
  if (!m || !b) return;
  const si = abrir ?? !m.classList.contains("abierta");
  if (si === m.classList.contains("abierta")) return;
  // El botón «atrás» (Android) cierra el menú: abrirlo añade un paso al historial y cerrarlo lo quita
  if (si) history.pushState({ menuOpo: 1 }, "", location.href);
  else if (history.state?.menuOpo) history.back();
  m.classList.toggle("abierta", si);
  document.body.classList.toggle("menu-abierto", si);
  b.setAttribute("aria-expanded", si ? "true" : "false");
  b.setAttribute("aria-label", si ? "Cerrar el menú" : "Abrir el menú");
  b.innerHTML = ico(si ? "cerrar" : "menu");
}
function cerrarMenuSinHistoria() {   // cierra sin tocar el historial (ya lo ha movido «atrás» o la navegación)
  const m = $("#menuLateral"), b = $("#btnMenu");
  if (!m || !m.classList.contains("abierta")) return;
  m.classList.remove("abierta");
  document.body.classList.remove("menu-abierto");
  b.setAttribute("aria-expanded", "false");
  b.setAttribute("aria-label", "Abrir el menú");
  b.innerHTML = ico("menu");
}
(function prepararMenuDesplegable() {
  const b = $("#btnMenu");
  if (!b) return;
  b.innerHTML = ico("menu");
  b.onclick = () => menuDesplegable();
  const marca = $("#menuLateral .marca");
  if (marca) marca.insertAdjacentHTML("beforeend",
    `<button class="cerrar-menu" type="button" aria-label="Cerrar el menú">${ico("cerrar")}</button>`);
  $("#fondoMenu").onclick = () => menuDesplegable(false);
  $("#menuLateral").addEventListener("click", (e) => {
    const el = e.target.closest("a, button");
    if (!el || !$("#menuLateral").classList.contains("abierta")) return;
    const ruta = el.tagName === "A" && el.getAttribute("href");
    if (ruta && ruta.startsWith("#") && history.state?.menuOpo) {
      // Ir al apartado SUSTITUYENDO el paso del menú: «atrás» vuelve a la pantalla de antes, sin pasos de más
      e.preventDefault();
      cerrarMenuSinHistoria();
      location.replace(ruta);
      return;
    }
    menuDesplegable(false);
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && document.body.classList.contains("menu-abierto")) menuDesplegable(false); });
  window.addEventListener("popstate", () => { if (!history.state?.menuOpo) cerrarMenuSinHistoria(); });
  window.addEventListener("hashchange", () => cerrarMenuSinHistoria());
  matchMedia("(min-width: 861px)").addEventListener?.("change", (q) => { if (q.matches) menuDesplegable(false); });
})();

/* ----- Minimizar y cerrar la app (cabecera, siempre a la vista).
   Android/tablet: lo hace la propia app (OpoAudio.minimizar / cerrar). PC: solo «Cerrar» (una página no puede
   minimizar el navegador) y solo en el propio PC, no desde el móvil por Wi-Fi. ----- */
function pintarVentana() {
  const android = typeof window.OpoAudio?.cerrar === "function";
  const pc = !android && ["127.0.0.1", "localhost", "[::1]"].includes(location.hostname);
  if (!android && !pc) return;
  $("#ventana").innerHTML =
    (android ? `<button type="button" class="btn-ventana" id="btnMinimizar" title="Minimizar" aria-label="Minimizar la app">${ico("minimizar")}</button>` : "") +
    `<button type="button" class="btn-ventana cerrar" id="btnCerrarApp" title="Cerrar la app" aria-label="Cerrar la app">${ico("apagar")}</button>`;
  if (android) $("#btnMinimizar").onclick = () => OpoAudio.minimizar();
  $("#btnCerrarApp").onclick = async () => {
    if (!confirm(android ? "¿Cerrar SimulaOpo?\n\nSi estás escuchando un tema, el audio también se parará."
                         : "¿Cerrar SimulaOpo en este PC?\n\nTampoco podrás usarla desde el móvil por Wi-Fi hasta que la vuelvas a abrir.")) return;
    limpiarExamen();   // guarda un test a medias
    await new Promise((r) => setTimeout(r, 800));
    if (android) return OpoAudio.cerrar();
    try { await api("/api/cerrar", { method: "POST" }); } catch (e) { return alert(e.message); }
    document.body.innerHTML = `<div class="cerrada">${ico("apagar")}<h2>SimulaOpo se ha cerrado</h2>
      <p>Ya puedes cerrar esta pestaña. Para volver a usarla, abre el acceso directo «SimulaOpo» del escritorio.</p></div>`;
    window.close();
  };
}

function cabecera(migas, acciones = "") {
  $("#migas").innerHTML = migas;
  $("#acciones").innerHTML = acciones;
}

async function enrutar() {
  const h = location.hash || "#/";
  window.scrollTo(0, 0);
  limpiarDesarrollo();   // guarda lo que se estaba escribiendo (desarrollo.js)
  limpiarExamen();  // detiene relojes y atajos de un test anterior (practica.js)
  estadoIA();       // el aviso de «IA sin servicio» se actualiza al cambiar de pantalla
  pintarOpMenu();   // la oposición elegida, arriba del menú
  try {
    if (h.startsWith("#/c/")) return await vistaConvocatoria(decodeURIComponent(h.slice(4)));
    oposicionActiva().then((id) => { if (!location.hash.startsWith("#/c/")) ponerColorOp(id); }).catch(() => {});
    if (h === "#/temario") {
      const ultima = await oposicionActiva();
      if (ultima) { location.replace("#/c/" + encodeURIComponent(ultima)); return; }
      return await vistaInicio("temario");
    }
    if (h.startsWith("#/practicar/")) return await vistaTest(decodeURIComponent(h.slice(12)));
    if (h.startsWith("#/desarrollo/")) { const [conv, d] = h.slice(13).split("/").map(decodeURIComponent); return await vistaDesarrollo(conv, d); }
    if (h.startsWith("#/examen/")) return await vistaExamen(decodeURIComponent(h.slice(9)));
    if (h === "#/practicar") return await vistaPracticar();
    if (h === "#/progreso") return await vistaProgreso();
    if (h === "#/escuchar") return await vistaEscuchar();
    if (h === "#/notebook") {   // atajo: la sección NotebookLM de la oposición que se prepara
      const ultima = await oposicionActiva();
      if (!ultima) return await vistaInicio("inicio");
      IR_A_NOTEBOOK = true;
      await vistaConvocatoria(ultima);
      pintarNav("notebook");
      return;
    }
    if (h === "#/ajustes") return await vistaAjustes();
    if (h === "#/ia") return await vistaAjustes("ia");
    // Atajos del menú a un apartado de otra pantalla (lo abren y lo señalan; «atrás» no vuelve a saltar)
    if (h === "#/examenes") return await llevarA("examenes", true);
    if (h === "#/escribir") return location.replace("#/mensajes");   // dirección antigua
    if (h === "#/mensajes") return await vistaMensajes();
    if (h === "#/actualizar") return await llevarA("actualizar", true);
    if (h === "#/historial") return await vistaHistorial();
    if (h === "#/buscar") return await vistaBuscador();
    if (h === "#/ayuda") return await vistaAyuda();
    if (h === "#/licencia") return await vistaLicencia();
    return await vistaInicio("inicio");
  } catch (e) {
    $("#vista").innerHTML = `<div class="aviso error">${ico("alerta")}<div>${esc(e.message)}</div></div>`;
  }
}

/* ----- Vista: inicio ----- */
async function vistaInicio(activa) {
  pintarNav(activa);
  cabecera(`<b>Inicio</b>`);
  let [lista, miActiva] = await Promise.all([api("/api/convocatorias"), oposicionActiva()]);
  lista = ordenarOps(lista);   // nº 1 = examen más próximo
  // Sin convocatorias, subir las bases va arriba; con alguna, primero tus oposiciones y la subida al final.
  // (Los atajos a Notebook, Escuchar, Buscar… están en el menú, agrupados.)
  const subida = `<div class="seccion" id="subida">${tarjetaSubida()}</div>`;
  $("#vista").innerHTML = `
    <div class="saludo">
      <h1>Tus oposiciones</h1>
      <p>Sube las bases de una convocatoria y te preparo el temario, los tests y la corrección a la medida de tu examen.</p>
    </div>

    ${selectorOpsInicio(lista, miActiva)}
    ${typeof tarjetaValorar === "function" ? tarjetaValorar(lista) : ""}
    <div class="seccion" id="mensajesAutor" hidden></div>
    <div class="seccion" id="avisoSinIA" hidden></div>
    <div class="seccion" id="animo"></div>
    <div class="seccion" id="avisoBuscador" hidden></div>
    <div class="seccion" id="pendientesInicio" data-abierto></div>
    <div class="seccion" id="copiasConv"></div>
    ${lista.length ? "" : subida}

    <div class="seccion" data-abierto>
      <div class="titulo"><h2 class="h-ico" style="--h:var(--primary)">${ico("archivo")}Convocatorias</h2><span class="muted">${lista.length || ""}</span></div>
      ${lista.length ? `<div class="rejilla">${lista.map((c, i) => tarjetaConvocatoria(c, c.id === miActiva, i + 1)).join("")}</div>` : `
        <div class="tarjeta vacio">
          <div class="ico">${ico("archivo")}</div>
          <b>Aún no hay ninguna convocatoria</b>
          Sube el PDF de las bases para empezar.
        </div>`}
    </div>
    ${lista.length ? subida : ""}`;
  activarSubida();
  document.querySelectorAll("#vista [data-ir-op]").forEach((b) => b.addEventListener("click", (e) => {
    e.preventDefault(); e.stopPropagation(); irAOp(b.dataset.irOp);
  }));
  if (typeof activarValorar === "function") activarValorar($("#vista"), lista, () => vistaInicio(activa));
  avisarCopias(lista, miActiva);
  pintarAnimo();
  pintarPendientes(miActiva, "#pendientesInicio", true);
  avisoBuscador();
  avisoSinIA();
  mensajesAutor();
}

/* Inicio: mensajes que el autor te escribe desde su panel (llegan con la comprobación del acceso, al abrir la app o
   cada 5 minutos). «Entendido» lo quita y el autor ve que lo has leído; «Responder» abre la conversación (mensajes.js). */
async function mensajesAutor() {
  if (window.DEMO) return;
  let d;
  try { d = await api("/api/licencia"); } catch { return; }
  const lista = d.mensajes || [], caja = $("#mensajesAutor");
  ponerMensajesNuevos(lista.length);
  if (!caja) return;
  caja.hidden = !lista.length;
  caja.innerHTML = lista.map((x) => `<div class="aviso info msg-autor" data-msg="${x.id}">${ico("carta")}<div>
      <b>Mensaje del autor</b>${x.creado ? ` <span class="muted small">· ${new Date(x.creado).toLocaleDateString("es-ES", { day: "numeric", month: "long" })}</span>` : ""}
      <p class="msg-autor-tx">${esc(x.texto)}</p>
      <div class="botones-fila"><a class="btn btn-primario btn-peq" href="#/mensajes">${ico("chat")}Responder</a>
        <button class="btn btn-sec btn-peq" data-entendido="${x.id}">${ico("check")}Entendido</button></div></div></div>`).join("");
  caja.querySelectorAll("[data-entendido]").forEach((b) => (b.onclick = async () => {
    b.disabled = true;
    try { await api(`/api/licencia/leido?id=${Number(b.dataset.entendido)}`, { method: "POST" }); } catch { /* se quita igual */ }
    caja.querySelector(`[data-msg="${b.dataset.entendido}"]`)?.remove();
    caja.hidden = !caja.querySelector("[data-msg]");
    ponerMensajesNuevos(caja.querySelectorAll("[data-msg]").length);
  }));
}

/* Inicio: sin ninguna clave de IA la app casi no funciona; se dice claro y que la IA no depende del autor */
async function avisoSinIA() {
  if (window.DEMO) return;   // la demostración simula la IA
  let d;
  try { d = await api("/api/ia"); } catch { return; }
  const caja = $("#avisoSinIA");
  if (!caja || NOMBRES_IA[d.proveedor]) return;
  caja.innerHTML = `<div class="aviso aviso-ambar sin-ia">${ico("alerta")}<div>
    <b>Aún no tienes ninguna IA: sin ella la app casi no funciona</b>
    <p>SimulaOpo depende de <b>la IA que tú tengas o actives, gratuita o de pago</b>: para añadir una oposición y preparar el temario, los apuntes y los tests hace falta la clave de una IA de otra empresa (por ejemplo, Gemini de Google, que tiene modalidad gratuita). Esa IA, sus límites y su precio <b>no dependen del autor</b>.</p>
    <div class="botones-fila"><a class="btn btn-primario btn-peq" href="#/ia">Poner la clave (gratis)</a></div>
    <details><summary>Qué funciona sin IA</summary>${textoSinIA()}</details></div></div>`;
  caja.hidden = false;
}

/* Inicio: lo que el buscador ha encontrado y aún no has visto (busca solo una vez al día) */
async function avisoBuscador() {
  let r;
  try { r = await api("/api/buscador/resumen"); } catch { return; }
  const caja = $("#avisoBuscador");
  if (!caja || !r.configurado || !(r.nuevas || r.novedades)) return;
  const partes = [];
  if (r.nuevas) partes.push(`<b>${r.nuevas} ${r.nuevas === 1 ? "convocatoria nueva" : "convocatorias nuevas"}</b> para ti`);
  if (r.novedades) partes.push(`<b>${r.novedades} ${r.novedades === 1 ? "novedad" : "novedades"}</b> en las que sigues`);
  caja.innerHTML = `<a class="tarjeta bus-aviso-inicio" href="#/buscar">${ico("buscar")}
    <div class="txt"><span>${partes.join(" y ")}</span><span class="muted small">Toca para verlas. Compruébalas siempre en las bases oficiales.</span></div>
    <span class="btn btn-primario btn-peq">Ver</span></a>`;
  caja.hidden = false;
}

/* Inicio: la oposición que preparas, grande y con su color; con varias, sus números para elegir de un toque y «Siguiente» */
function selectorOpsInicio(lista, id) {
  const i = lista.findIndex((c) => c.id === id);
  if (i < 0) return "";
  const c = lista[i], sig = lista.length > 1 ? lista[(i + 1) % lista.length] : null;
  return `<div class="seccion sel-op-inicio" style="--opm:${colorOp(c.id)}">
    <a class="soi-actual" href="#/c/${encodeURIComponent(c.id)}" title="Abrir su ficha"><span class="op-num">${i + 1}</span>
      <span class="soi-txt"><small>Estás preparando${lista.length > 1 ? ` · ${i + 1} de ${lista.length}` : ""}</small><b>${esc(c.titulo)}</b>
        ${diasExamen(c) ? `<span class="op-dias">${ico("reloj")}${diasExamen(c)}</span>` : ""}</span></a>
    ${sig ? `<div class="soi-cambiar"><div class="soi-nums" role="group" aria-label="Elegir oposición">${lista.map((x, j) => `<button type="button"
        class="op-num${x.id === c.id ? " actual" : ""}" style="--opm:${colorOp(x.id)}" ${x.id === c.id ? 'aria-current="true"' : `data-ir-op="${esc(x.id)}"`}
        title="${j + 1} · ${esc(x.titulo)}">${j + 1}</button>`).join("")}</div>
      <button type="button" class="btn soi-sig" data-ir-op="${esc(sig.id)}" style="--opm:${colorOp(sig.id)}">Siguiente${ico("siguiente")}</button></div>` : ""}
  </div>`;
}

function tarjetaConvocatoria(c, activa = false, n = 0) {
  return `
    <a class="tarjeta conv ${activa ? "activa" : ""}" href="#/c/${encodeURIComponent(c.id)}" style="--op:${colorOp(c.id)};--opm:${colorOp(c.id)}">
      ${n ? `<span class="op-num" title="Oposición ${n}">${n}</span>` : ""}
      ${activa ? `<span class="chip verde marca-activa">${ico("diana")}La que estás preparando</span>` : ""}
      <div class="org">${esc(c.organismo || "Convocatoria")}</div>
      <h3>${esc(c.titulo)}</h3>
      <div class="datos">
        <span class="chip azul">${ico("libro")}${c.temas} temas</span>
        <span class="chip">${ico("lista")}${c.pruebas} ${c.pruebas === 1 ? "prueba" : "pruebas"}</span>
        ${c.sistema ? `<span class="chip">${esc(c.sistema)}</span>` : ""}
      </div>
      ${c.seguimiento ? `<div class="datos" style="margin-top:8px">${cuentaAtras(c.seguimiento)}${chipEstado(c.seguimiento)}${c.seguimiento.nota_final != null ? `<span class="chip">Nota ${num(c.seguimiento.nota_final, 2)}</span>` : ""}</div>` : ""}
      ${!activa && n ? `<button type="button" class="btn preparar-esta" data-ir-op="${esc(c.id)}">${ico("diana")}Preparar esta</button>` : ""}
    </a>`;
}

/* Las bases y, si el temario va en otro PDF, también ese: se eligen de uno en uno (así funciona igual en Android) y se
   analizan juntos como una sola convocatoria */
let pdfsElegidos = [];
function tarjetaSubida(error = "") {
  if (!pdfsElegidos.length) return `
    <label class="zona-subida" id="zona">
      <input type="file" id="pdf" accept="application/pdf" multiple>
      <div class="ico">${ico("subir")}</div>
      <div class="txt"><b>Analizar nuevas bases</b><span>Arrastra aquí el PDF de la convocatoria o pulsa para elegirlo</span></div>
      <span class="btn btn-primario">Elegir PDF</span>
    </label>
    ${error ? `<div class="aviso error">${ico("alerta")}<div>${esc(error)}</div></div>` : ""}`;
  return `
    <div class="tarjeta pad lista-pdfs" id="zona">
      <b>Documentos de la convocatoria</b>
      <ul>${pdfsElegidos.map((f, i) => `<li>${ico("archivo")}<span>${esc(f.name)}</span>
        <button class="btn btn-fantasma btn-peq" data-quitar-pdf="${i}" title="Quitar">${ico("cerrar")}</button></li>`).join("")}</ul>
      <p class="muted small">¿El temario viene en otro PDF? Añádelo también y se leerán juntos.</p>
      <div class="empezar">
        <button class="btn btn-primario" id="btnAnalizar">${ico("buscar")}Analizar ${pdfsElegidos.length > 1 ? `los ${pdfsElegidos.length} PDF` : ""}</button>
        <label class="btn btn-sec">${ico("subir")}Añadir otro PDF<input type="file" id="pdf" accept="application/pdf" multiple hidden></label>
      </div>
    </div>
    ${error ? `<div class="aviso error">${ico("alerta")}<div>${esc(error)}</div></div>` : ""}`;
}

function activarSubida() {
  const zona = $("#zona"), input = $("#pdf");
  if (!zona) return;
  const anadir = (lista) => {
    const malos = [...lista].filter((f) => f.type && f.type !== "application/pdf");
    pdfsElegidos = [...pdfsElegidos, ...[...lista].filter((f) => !malos.includes(f))].slice(0, 5);
    $("#subida").innerHTML = tarjetaSubida(malos.length ? "Solo se pueden añadir archivos PDF." : ""); activarSubida();
  };
  ["dragenter", "dragover"].forEach((ev) => zona.addEventListener(ev, (e) => { e.preventDefault(); zona.classList.add("encima"); }));
  ["dragleave", "drop"].forEach((ev) => zona.addEventListener(ev, () => zona.classList.remove("encima")));
  zona.addEventListener("drop", (e) => { e.preventDefault(); if (e.dataTransfer.files.length) anadir(e.dataTransfer.files); });
  input.addEventListener("change", () => input.files.length && anadir(input.files));
  document.querySelectorAll("[data-quitar-pdf]").forEach((b) => (b.onclick = () => {
    pdfsElegidos.splice(Number(b.dataset.quitarPdf), 1);
    $("#subida").innerHTML = tarjetaSubida(); activarSubida();
  }));
  $("#btnAnalizar") && ($("#btnAnalizar").onclick = () => analizar(pdfsElegidos));
}

const FASES = ["Leyendo el documento…", "Localizando las pruebas y su puntuación…", "Extrayendo el temario…", "Identificando la normativa de cada tema…", "Revisando que no falte nada…"];

/* ----- Copias repetidas de una misma oposición (las mismas bases analizadas varias veces): se avisa en Inicio y,
   si quieres, se quitan las copias. Se queda la que preparas, o la que tiene tests, o la más antigua; nunca se borra
   una copia con tests hechos. ----- */
function avisarCopias(lista, miActiva) {
  const caja = $("#copiasConv");
  if (!caja) return;
  const grupos = {};
  for (const c of lista) (grupos[[c.titulo, c.organismo, c.temas, c.pruebas].join("|")] ||= []).push(c);
  const repetidas = Object.values(grupos).filter((g) => g.length > 1);
  if (!repetidas.length) { caja.innerHTML = ""; return; }
  const copias = repetidas.reduce((a, g) => a + g.length - 1, 0);
  caja.innerHTML = `<div class="aviso info aviso-copias">${ico("alerta")}<div style="flex:1"><b>${copias === 1 ? "Tienes una oposición repetida" : `Tienes ${copias} copias repetidas`}</b>
      <span class="small">${repetidas.map((g) => `«${esc(g[0].titulo)}» (${g.length} veces)`).join("; ")}. Suele pasar al subir las mismas bases varias veces.</span></div>
      <button class="btn btn-sec btn-peq" id="quitarCopias">Quitar las copias</button></div>`;
  $("#quitarCopias").onclick = async () => {
    const b = $("#quitarCopias");
    b.disabled = true; b.textContent = "Comprobando…";
    try {
      const borrar = [], conTests = [];
      for (const g of repetidas) {
        const info = await Promise.all(g.map(async (c) => {
          let r = { intentos: [], apuntes: [] };
          try { r = await api(`/api/convocatorias/${encodeURIComponent(c.id)}/resultados`); } catch { /* sin datos */ }
          return { c, tests: (r.intentos || []).length, apuntes: (r.apuntes || []).length };
        }));
        const puntos = (x) => (x.c.id === miActiva ? 1e9 : 0) + x.tests * 1e5 + x.apuntes * 100;
        info.sort((a, b) => puntos(b) - puntos(a) || String(a.c.creada).localeCompare(String(b.c.creada)));
        for (const x of info.slice(1)) (x.tests ? conTests : borrar).push(x.c);
      }
      if (!borrar.length) {
        alert("Todas las copias tienen tests hechos, así que no quito ninguna sola. Abre la que no quieras y bórrala con la papelera.");
        b.disabled = false; b.textContent = "Quitar las copias"; return;
      }
      if (!confirm(`Se quitarán ${borrar.length === 1 ? "1 copia" : `${borrar.length} copias`} y se queda una de cada oposición ` +
        `(la que preparas o la que más usas).${conTests.length ? `

${conTests.length} copia(s) con tests hechos no se tocan.` : ""}

¿Continuar?`)) {
        b.disabled = false; b.textContent = "Quitar las copias"; return;
      }
      for (const c of borrar) await api("/api/convocatorias/" + encodeURIComponent(c.id), { method: "DELETE" });
      enrutar();
    } catch (e) { alert(e.message); b.disabled = false; b.textContent = "Quitar las copias"; }
  };
}

/* ----- Análisis de bases en segundo plano (app/analisis.py): sigue aunque cambies de pantalla, se puede parar y avisa al acabar.
   La barra sale arriba en todas las pantallas mientras dura. ----- */
let _anaTimer = null;
const _mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
async function vigilarAnalisis() {
  clearTimeout(_anaTimer);
  let e;
  try { e = await api("/api/analisis"); } catch { _anaTimer = setTimeout(vigilarAnalisis, 6000); return; }
  if (e.estado === "hecho" && (location.hash === "" || location.hash === "#/") && !$("#barraAnalisis")?.dataset.visto) {
    // seguías en Inicio: se abre sola, como antes
    await api("/api/analisis/visto", { method: "POST" }).catch(() => {});
    $("#barraAnalisis")?.remove();
    location.hash = "#/c/" + encodeURIComponent(e.id);
    return;
  }
  pintarAnalisis(e);
  if (e.estado === "analizando") _anaTimer = setTimeout(vigilarAnalisis, 3000);
}
function pintarAnalisis(e) {
  let b = $("#barraAnalisis");
  if (!e || e.estado === "libre") { b?.remove(); return; }
  if (!b) { b = document.createElement("div"); b.id = "barraAnalisis"; $("#vista").before(b); }
  b.className = "barra-analisis " + e.estado;
  const fase = FASES[Math.min(Math.floor((e.segundos || 0) / 12), FASES.length - 1)];
  b.innerHTML = e.estado === "analizando"
    ? `<div class="spinner peq"></div><div class="txt"><b>Analizando las bases</b> · ${esc(fase)}
        <span class="muted small">${esc(e.nombre || "")} · ${_mmss(e.segundos || 0)} · sigue aunque cambies de pantalla</span></div>
       <button class="btn btn-sec btn-peq" id="pararAnalisis">Parar</button>`
    : e.estado === "hecho"
    ? `${ico("check")}<div class="txt"><b>Ya está analizada</b><span class="muted small">${esc(e.titulo || e.nombre || "")}</span></div>
       <button class="btn btn-primario btn-peq" id="abrirAnalisis">Abrir</button><button class="btn btn-fantasma btn-peq" id="cerrarAnalisis" title="Cerrar">✕</button>`
    : e.estado === "parado"
    ? `${ico("info")}<div class="txt"><b>Análisis parado</b><span class="muted small">No se ha guardado nada. Puedes volver a subir las bases cuando quieras.</span></div>
       <button class="btn btn-fantasma btn-peq" id="cerrarAnalisis" title="Cerrar">✕</button>`
    : `${ico("alerta")}<div class="txt"><b>No se pudieron analizar las bases</b><span class="small">${esc(e.error || "")}</span></div>
       <button class="btn btn-fantasma btn-peq" id="cerrarAnalisis" title="Cerrar">✕</button>`;
  const visto = async () => { b.dataset.visto = "1"; await api("/api/analisis/visto", { method: "POST" }).catch(() => {}); b.remove(); };
  $("#pararAnalisis") && ($("#pararAnalisis").onclick = async () => {
    if (!confirm("¿Parar el análisis? No se guardará nada y tendrás que volver a subir las bases.")) return;
    try { pintarAnalisis(await api("/api/analisis/parar", { method: "POST" })); clearTimeout(_anaTimer); } catch (er) { alert(er.message); }
  });
  $("#cerrarAnalisis") && ($("#cerrarAnalisis").onclick = visto);
  $("#abrirAnalisis") && ($("#abrirAnalisis").onclick = async () => { const id = e.id; await visto(); location.hash = "#/c/" + encodeURIComponent(id); });
}

async function analizar(archivos) {
  let fase = 0;
  $("#subida").innerHTML = `
    <div class="tarjeta analizando">
      <div class="spinner"></div>
      <div style="flex:1;min-width:0">
        <b id="fase">${FASES[0]}</b>
        <div class="muted small">${esc(archivos.map((f) => f.name).join(" + "))} · suele tardar entre 1 y 3 minutos</div>
        <div class="barra"><i></i></div>
      </div>
    </div>`;
  const temporizador = setInterval(() => { fase = Math.min(fase + 1, FASES.length - 1); const f = $("#fase"); if (f) f.textContent = FASES[fase]; }, 12000);
  try {
    const fd = new FormData(); archivos.forEach((f) => fd.append("archivo", f));
    const d = await api("/api/bases", { method: "POST", body: fd });   // empieza en segundo plano
    pdfsElegidos = [];
    if (d.ya) { alert("Esas bases ya las tienes analizadas: te abro la que ya hay."); location.hash = "#/c/" + encodeURIComponent(d.id); return; }
    $("#subida").innerHTML = tarjetaSubida(); activarSubida();
    vigilarAnalisis();
  } catch (e) {
    $("#subida").innerHTML = tarjetaSubida(e.message); activarSubida();
  } finally { clearInterval(temporizador); }
}

/* ----- Vista: convocatoria ----- */
function penalizacionCorta(p) {
  const t = (p.penalizacion || "").toLowerCase();
  if (!t) return "Sin penalización";
  const f = t.match(/(\d+)\s*\/\s*(\d+)/);
  if (f) return `−${f[1]}/${f[2]} por fallo`;
  if (t.includes("tercio")) return "−1/3 por fallo";
  if (t.includes("cuarto")) return "−1/4 por fallo";
  return "Con penalización";
}

async function vistaConvocatoria(id) {
  pintarNav("temario");
  ponerColorOp(id);
  const [c, res, activa, lista] = await Promise.all([
    api("/api/convocatorias/" + encodeURIComponent(id)),
    api("/api/convocatorias/" + encodeURIComponent(id) + "/resultados"),
    oposicionActiva(),
    api("/api/convocatorias"),
  ]);
  if (activa && activa !== id) pintarNav("inicio");   // «Temario» del menú es solo el de la oposición elegida
  const deActiva = lista.find((x) => x.id === activa);
  cabecera(
    `<a href="#/">Inicio</a>${ico("flecha")}<b>${esc(c.organismo || c.titulo)}</b>`,
    `<button class="btn btn-fantasma btn-peligro icono" id="borrar" title="Eliminar convocatoria">${ico("papelera")}</button>`
  );

  const totalPreg = c.pruebas.reduce((a, p) => a + (p.num_preguntas || 0), 0);
  const totalMin = c.pruebas.reduce((a, p) => a + (p.duracion_minutos || 0), 0);
  const conPenal = c.pruebas.find((p) => p.penalizacion);
  const bloques = [...new Set(c.temas.map((t) => t.bloque).filter(Boolean))];

  // Varias plazas con temario distinto en las mismas bases: elegir la tuya (y poder cambiarla)
  const plazas = c.plazas_distintas || [];
  const temasDe = (p) => (c.temas_todas || c.temas).filter((t) => !(t.plazas || []).length || t.plazas.includes(p)).length;
  const botonesPlaza = plazas.map((p) => `<button type="button" class="op-aspecto ${c.plaza === p ? "sel" : ""}" data-plaza="${esc(p)}">
      <b>${ico("diana")}${esc(p)}</b><span class="small muted">${temasDe(p)} temas</span></button>`).join("");
  const elegirPlaza = plazas.length > 1 ? (!c.plaza
    ? `<section class="tarjeta pad seccion elegir-plaza">${ico("alerta")}<div><h2>¿Qué plaza preparas?</h2>
        <p class="small">Estas bases convocan <b>${plazas.length} plazas con temarios distintos</b>. Elige la tuya y la app se quedará solo con su temario
          (la parte común y la suya). Podrás cambiarla cuando quieras.</p>
        <div class="opciones-aspecto">${botonesPlaza}</div></div></section>`
    : plegable("pl-plaza", "diana", "Plaza", esc(c.plaza), `<p class="small con-ayuda">Elige la plaza que preparas ${ayudaIco(`Estas bases tienen ${plazas.length} plazas con temarios distintos.
        Si cambias de plaza, cambia el temario; tus tests y audios de los temas comunes se conservan.`, "Plaza")}</p>
        <div class="opciones-aspecto">${botonesPlaza}</div>`)) : "";

  $("#vista").innerHTML = `
    ${elegirPlaza}
    ${activa === id
      ? `<div class="aviso-activa es seccion">${ico("diana")}<div><b>Esta es la oposición que estás preparando.</b> Practicar y Progreso trabajan con ella.</div></div>`
      : `<div class="aviso-activa otra seccion">${ico("alerta")}<div><b>Ahora estás preparando otra oposición</b>${deActiva ? `: «${esc(deActiva.titulo)}»` : ""}. Practicar y Progreso trabajan con aquella.</div>
          <button class="btn btn-primario" id="hacerActiva">${ico("diana")}Preparar esta</button></div>`}
    <section class="tarjeta hero">
      <div class="org">${esc(c.organismo)}</div>
      <h1>${esc(c.titulo)}</h1>
      <div class="chips">
        ${c.sistema ? `<span class="chip azul">${ico("trofeo")}${esc(c.sistema)}</span>` : ""}
        ${c.ambito ? `<span class="chip">${ico("edificio")}${esc(c.ambito)}</span>` : ""}
        ${c.num_plazas ? `<span class="chip">${c.num_plazas} plazas</span>` : ""}
      </div>
      <div id="territorio" class="territorio"></div>
      ${c.boletin_referencia ? `<div class="fuente">${ico("archivo")}${esc(c.boletin_referencia)}</div>` : ""}
      <div id="basesPdf"></div>
      ${selectorColorOp(id)}
    </section>

    <div class="kpis">
      <div class="tarjeta kpi"><div class="v">${c.temas.length}</div><div class="l">Temas</div></div>
      <div class="tarjeta kpi"><div class="v">${totalPreg || "—"}</div><div class="l">Preguntas en examen</div></div>
      <div class="tarjeta kpi"><div class="v">${totalMin ? totalMin + "′" : "—"}</div><div class="l">Tiempo total</div></div>
      <div class="tarjeta kpi"><div class="v">${conPenal ? penalizacionCorta(conPenal).split(" ")[0] : "0"}</div><div class="l">Penalización por fallo</div></div>
    </div>

    <section class="seccion" id="temario" data-abierto>
      <div class="titulo"><h2 class="h-ico" style="--h:var(--primary)">${ico("libro")}Temario</h2><span class="muted">${c.temas.length} temas</span></div>
      <div class="herramientas">
        <div class="buscador">${ico("buscar")}<input id="filtro" type="search" placeholder="Buscar tema o norma…"></div>
        ${bloques.length > 1 ? `<select id="bloque"><option value="">Todos los bloques</option>${bloques.map((b) => `<option>${esc(b)}</option>`).join("")}</select>` : ""}
      </div>
      <div id="consultaTemario"></div>
      <div id="audiosTemario"></div>
      <div id="listaTemas"></div>
      <details class="guia-ia" id="temarioAparte"><summary>¿El temario está en otro PDF? Añadirlo</summary>
        <p class="small">Elige el PDF del temario (por ejemplo, el anexo publicado aparte). La app lo lee y pone sus temas en esta
          convocatoria; las pruebas y lo demás no cambian.${c.temas.length ? " <b>Sustituye a los temas que hay ahora.</b>" : ""}</p>
        <div class="empezar">
          <label class="btn btn-sec">${ico("subir")}Elegir el PDF del temario<input type="file" id="pdfTemario" accept="application/pdf" hidden></label>
          <span class="muted small" id="estadoTemario"></span>
        </div>
        <div id="resTemario"></div>
      </details>
    </section>

    <section class="seccion tarjeta pad" id="examenesReales"></section>
    <section class="seccion tarjeta pad" id="escuchar"></section>
    <section class="seccion tarjeta pad" id="deNotebook"></section>

    <section class="seccion" id="comoExamen">
      <div class="titulo"><h2 class="h-ico" style="--h:#d4862a">${ico("trofeo")}Cómo es el examen</h2></div>
      <div class="pruebas">${c.pruebas.map((p, i) => tarjetaPrueba(p, i)).join("")}</div>
    </section>

    ${c.observaciones.length ? `
    <section class="seccion">
      <div class="titulo"><h2 class="h-ico" style="--h:#2a9db0">${ico("info")}Claves de la convocatoria</h2></div>
      <div class="tarjeta notas"><ul>${c.observaciones.map((o) => `<li>${ico("info")}<span>${esc(o)}</span></li>`).join("")}</ul></div>
    </section>` : ""}

    <section class="seccion tarjeta pad" id="participacion"></section>`;

  const pintarTemas = () => {
    const q = ($("#filtro").value || "").toLowerCase().trim();
    const b = $("#bloque") ? $("#bloque").value : "";
    const visibles = c.temas.filter((t) =>
      (!b || t.bloque === b) &&
      (!q || String(t.numero) === q || t.titulo.toLowerCase().includes(q) || t.normativa.some((n) => n.toLowerCase().includes(q))));
    if (!visibles.length) { $("#listaTemas").innerHTML = `<div class="tarjeta vacio"><b>Sin resultados</b>Prueba con otra palabra.</div>`; return; }
    let html = "", actual = null;
    for (const t of visibles) {
      if (t.bloque && t.bloque !== actual) {
        if (actual !== null) html += "</div>";
        html += `<div class="bloque-tit">${esc(t.bloque)}</div><div class="temas">`;
        actual = t.bloque;
      } else if (actual === null) { html += `<div class="temas">`; actual = ""; }
      html += `
        <div data-tema="${t.numero}" class="tarjeta tema${audiosCargados ? " " + claseAudio(audios[t.numero], colaAudio[t.numero]) : ""}" tabindex="0">
          <div class="n">${t.numero}</div>
          <div>
            <div class="t">${esc(t.titulo)}</div>
            <div class="acc-tema">${marcaAudio(audios[t.numero], colaAudio[t.numero], t.numero)}${marcaNb(nbTemas[t.numero], t.numero)}</div>
            ${t.normativa.length ? `<div class="normas">${t.normativa.map((n) => {
              const e = enlaces[n] || { url: buscarNorma(n), boe: false };
              const ded = (t.deducidas || []).includes(n);   // no la citan las bases: la añadió la IA
              return `<a class="chip norma ${e.boe ? "boe" : ""} ${ded ? "deducida" : ""}" href="${esc(e.url)}" target="_blank" rel="noopener"
                title="${ded ? "Tus bases no citan esta norma: la ha añadido la IA. Compruébala. " : ""}${e.boe ? `Abrir en el BOE: ${esc(e.titulo || n)}` : "Buscar el texto oficial en internet"}">${ded ? `<span class="ded">añadida por la IA</span>` : ""}${esc(n)} <small>${e.boe ? "BOE ↗" : "buscar ↗"}</small></a>`;
            }).join("")}</div>` : ""}
            ${t.normativa.length ? `<div class="pdfs-tema" data-pdfs="${t.numero}"></div>` : ""}
            <div class="boe-tema" data-boe-tema="${t.numero}"></div>
            <div class="portal-tema" data-portal-tema="${t.numero}"></div>
            <div class="buscar-tema" data-buscar-tema="${t.numero}"></div>
            <div class="mis-archivos" data-mis="${t.numero}" data-sin-boe="${t.normativa.length ? "" : "1"}"></div>
            <div class="imgs-tema" data-imgs-tema="${t.numero}"></div>
            <div class="hueco-nb" data-nb-hueco="${t.numero}"></div>
          </div>
          <div class="estado">${anilloTema(res.temas[String(t.numero)])}</div>
        </div>`;
    }
    $("#listaTemas").innerHTML = html + "</div>";
    repintarLuego = false;
    document.querySelectorAll(".tema a.norma").forEach((a) => a.addEventListener("click", (e) => e.stopPropagation()));
    document.querySelectorAll("[data-audio-hacer]").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); hacerAudio([Number(b.dataset.audioHacer)]); }));
    document.querySelectorAll("[data-nb-tema]").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); abrirNbTema(Number(b.dataset.nbTema)); }));
    document.querySelectorAll(".tema").forEach((el) => {
      const alternar = () => {
        el.classList.toggle("abierto");
        // PDF del BOE del tema (static/pdfs.js): se consultan al abrirlo, no antes
        const caja = el.querySelector(".pdfs-tema");
        if (caja && el.classList.contains("abierto") && !caja.dataset.cargado) {
          caja.dataset.cargado = "1";
          pintarPdfsTema(id, Number(caja.dataset.pdfs), caja);
        }
        const tb = el.querySelector(".boe-tema");     // la letra de la ley en las preguntas (static/textoboe.js)
        if (tb && el.classList.contains("abierto") && !tb.dataset.cargado && typeof pintarBoeTema === "function") {
          tb.dataset.cargado = "1"; pintarBoeTema(id, Number(tb.dataset.boeTema), tb);
        }
        const pt = el.querySelector(".portal-tema");    // normas de la institución que encajan (static/portal.js)
        if (pt && el.classList.contains("abierto") && !pt.dataset.cargado && typeof pintarPortalTema === "function") {
          pt.dataset.cargado = "1"; pintarPortalTema(id, Number(pt.dataset.portalTema), pt);
        }
        const bm = el.querySelector(".buscar-tema");    // buscar material del tema en internet (static/buscar.js)
        if (bm && el.classList.contains("abierto") && !bm.dataset.cargado && typeof pintarBuscarTema === "function") {
          const tt = c.temas.find((x) => x.numero === Number(bm.dataset.buscarTema));
          if (tt) { bm.dataset.cargado = "1"; pintarBuscarTema(id, c, tt, bm); }
        }
        const mis = el.querySelector(".mis-archivos");   // tus PDF y apuntes del tema (static/pdfs.js)
        if (mis && el.classList.contains("abierto") && !mis.dataset.cargado) { mis.dataset.cargado = "1"; pintarMisArchivos(id, Number(mis.dataset.mis), mis); }
        const imgs = el.querySelector(".imgs-tema");   // imágenes de Gemini Notebook del tema (static/notebook.js)
        if (imgs && el.classList.contains("abierto") && !imgs.dataset.cargado && typeof pintarImagenesTema === "function") {
          imgs.dataset.cargado = "1"; pintarImagenesTema(id, Number(imgs.dataset.imgsTema), imgs);
        }
      };
      el.addEventListener("click", alternar);
      el.addEventListener("keydown", (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), alternar()));
    });
  };
  // Repintado automático (llegan normas, audios o lo de Notebook): si hay un asistente de Notebook abierto, espera a que se cierre
  let repintarLuego = false;
  const repintarSolo = () => {
    if (!$("#listaTemas")) return;
    if ($("#listaTemas .hueco-nb .asistente")) { repintarLuego = true; return; }
    // «Buscar material» abierto (static/buscar.js): no se borra lo que está escribiendo; se repinta al cerrarlo
    if ($("#listaTemas .bm-caja:not(.bm-plegada)")) { repintarLuego = true; return; }
    // los temas que estaban abiertos siguen abiertos después de repintar
    const abiertos = [...document.querySelectorAll("#listaTemas .tema.abierto")].map((e) => e.dataset.tema);
    pintarTemas();
    abiertos.forEach((n) => document.querySelector(`#listaTemas .tema[data-tema="${n}"]:not(.abierto)`)?.click());
  };
  document.addEventListener("bm-cerrado", () => { if (repintarLuego) repintarSolo(); });
  // Gemini Notebook en cada tema (static/notebook.js asistenteNotebook): lo traído se ve en la tarjeta
  let nbTemas = {};
  const cargarNb = () => api(`/api/convocatorias/${encodeURIComponent(id)}/notebook`)
    .then((r) => { nbTemas = {}; (r?.temas || []).forEach((t) => (nbTemas[t.numero] = t)); }).catch(() => {});
  const abrirNbTema = (n) => {
    const hueco = $(`#listaTemas [data-nb-hueco="${n}"]`);
    if (!hueco || typeof asistenteNotebook !== "function") return;
    const cerrar = () => { hueco.innerHTML = ""; if (repintarLuego) repintarSolo(); };
    if (hueco.querySelector(".asistente")) { cerrar(); return; }
    document.querySelectorAll("#listaTemas .hueco-nb").forEach((h) => h !== hueco && (h.innerHTML = ""));
    const alDia = async () => {   // solo esta tarjeta: el asistente sigue abierto
      await cargarNb();
      const fila = hueco.closest(".tema")?.querySelector(".marca-nb");
      if (fila) fila.outerHTML = marcaNb(nbTemas[n], n);
      hueco.closest(".tema")?.querySelector("[data-nb-tema]")?.addEventListener("click", (e) => { e.stopPropagation(); abrirNbTema(n); });
      if (typeof pintarNotebook === "function") pintarNotebook(id);
    };
    asistenteNotebook(hueco, id, n, {
      cerrar,
      alGuardar: alDia,
      alImagen: async () => {
        await alDia();
        const imgs = hueco.closest(".tema")?.querySelector(".imgs-tema");
        if (imgs && typeof pintarImagenesTema === "function") { imgs.dataset.cargado = "1"; pintarImagenesTema(id, n, imgs); }
      },
    });
  };
  cargarNb().then(repintarSolo);
  // Enlace al texto oficial de cada norma (el BOE la busca la primera vez; después sale de la caché)
  let enlaces = {};
  api(`/api/convocatorias/${encodeURIComponent(id)}/normas`).then((r) => { enlaces = r || {}; repintarSolo(); }).catch(() => {});
  // Marca de audio en cada tema (app/audio.py: «ia» = lo hizo la app; «provisional» = voz del aparato; si no, lo añadiste tú)
  // Sin audio: botón «Hacer el audio» en el propio tema y «Hacer los N que faltan» encima de la lista (todo a mano, sin ir a Escuchar)
  let audios = {}, colaAudio = {}, audioAuto = true, audiosCargados = false;
  const cargarAudios = async () => {
    const [r, ai] = await Promise.all([api(`/api/convocatorias/${encodeURIComponent(id)}/audio`).catch(() => null),
      api("/api/audio-ia").catch(() => null)]);
    if (!r) return;
    audios = {}; colaAudio = {};
    (r.temas || []).forEach((a) => (audios[a.numero] = a));
    audioAuto = !ai || ai.modo !== "notebook";
    (ai?.cola || []).filter((x) => x.conv === id && !["hecho", "error"].includes(x.fase)).forEach((x) => (colaAudio[x.n] = x));
    audiosCargados = true;
    if (!$("#listaTemas")) return;
    repintarSolo();
    // Barra de colores: cuántos temas tiene cada tipo de audio (los mismos colores que la franja de cada tema)
    const cuenta = { nb: 0, ia: 0, prov: 0, cola: 0, no: 0 };
    c.temas.forEach((t) => cuenta[claseAudio(audios[t.numero], colaAudio[t.numero]).slice(4)]++);
    const total = c.temas.length, faltan = cuenta.no, conAudio = cuenta.nb + cuenta.ia + cuenta.prov;
    const tramo = (k) => cuenta[k] ? `<i class="tr-${k}" style="flex:${cuenta[k]}"></i>` : "";
    const ley = (k, txt) => cuenta[k] ? `<span class="ley"><i class="pt-${k}"></i>${cuenta[k]} ${txt}</span>` : "";
    $("#audiosTemario").innerHTML = !total ? "" : `<div class="barra-audios-tem${faltan ? "" : " completa"}">
      <div class="bat-cab"><span class="bat-ico">${ico("auriculares")}</span>
        <div class="bat-txt"><b>${conAudio} de ${total} temas con audio</b>
          <span>${faltan ? (audioAuto ? "Pulsa y la app los prepara sola, tema a tema." : "Pulsa «Hacer el audio» en un tema y te guía con Gemini Notebook.") : "¡Todo el temario se puede escuchar!"}</span></div>
        ${faltan && audioAuto ? `<button class="btn btn-audio" data-audio-todos>${ico("auriculares")}Hacer ${faltan === total ? "todos los audios" : `los ${faltan} que faltan`}</button>` : ""}
        <a class="btn btn-fantasma" href="#escuchar" data-ir-escuchar>Ir a Escuchar</a></div>
      <div class="bat-barra">${tramo("nb")}${tramo("ia")}${tramo("prov")}${tramo("cola")}${tramo("no")}</div>
      <div class="bat-ley">${ley("nb", "Gemini Notebook")}${ley("ia", "hechos con IA")}${ley("prov", "provisionales")}${ley("cola", "preparándose")}${ley("no", "sin audio")}</div>
    </div>`;
    const enCola = cuenta.cola;
    $("[data-audio-todos]")?.addEventListener("click", () => hacerAudio([]));
    $("[data-ir-escuchar]")?.addEventListener("click", (e) => { e.preventDefault(); $("#escuchar")?.scrollIntoView({ behavior: "smooth" }); });
    clearTimeout(window._relojAudioTem);
    if (enCola) window._relojAudioTem = setTimeout(() => { if ($("#audiosTemario")) cargarAudios(); }, 20000);
  };
  // Automático: a la cola de la IA (prepara apuntes si faltan). Gemini Notebook: abre el asistente de ese tema en Escuchar.
  const hacerAudio = async (temas) => {
    if (!audioAuto && temas.length === 1) {
      const n = temas[0], esc_ = $("#escuchar");
      const b = esc_?.querySelector(`[data-hacer="${n}"]`) || esc_?.querySelector(`[data-prep="${n}"]`);
      esc_?.scrollIntoView({ behavior: "smooth" });
      if (b) b.click();
      return;
    }
    try {
      const r = await api(`/api/convocatorias/${encodeURIComponent(id)}/audio-ia`, { method: "POST",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ temas, rehacer: false }) });
      await cargarAudios();
      if (typeof pintarEscuchar === "function") pintarEscuchar(id);
      const n = r?.anadidos || 0;
      $("#audiosTemario .bat-txt span")?.insertAdjacentHTML("beforeend",
        n ? ` <b>En marcha:</b> ${n === 1 ? "cada audio" : `${n} audios; cada uno`} tarda unos minutos.` : " Ya estaba en preparación.");
    } catch (e) { alert(e.message); }
  };
  cargarAudios();
  $("#filtro").addEventListener("input", pintarTemas);
  $("#bloque")?.addEventListener("change", pintarTemas);
  pintarTemas();
  // «Revisar leyes» y «Pregúntale a tu temario» (static/consulta.js): sus enlaces a un tema lo abren aquí mismo
  const abrirTema = (n) => {
    let el = $(`#listaTemas .tema[data-tema="${n}"]`);
    if (!el) {
      $("#filtro").value = "";
      if ($("#bloque")) $("#bloque").value = "";
      pintarTemas();
      el = $(`#listaTemas .tema[data-tema="${n}"]`);
    }
    if (!el) return;
    if (!el.classList.contains("abierto")) el.click();
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.classList.add("resaltar");
    setTimeout(() => el.classList.remove("resaltar"), 2400);
  };
  if (typeof pintarConsulta === "function") pintarConsulta($("#consultaTemario"), id, c, abrirTema);
  if (typeof pintarBasesPdf === "function") pintarBasesPdf($("#basesPdf"), id, c);
  pintarParticipacion(id);
  pintarTerritorio(id);
  pintarExamenes(id);
  pintarNotebook(id);
  pintarEscuchar(id);
  activarSelectorColorOp(id);
  $("#hacerActiva") && ($("#hacerActiva").onclick = async () => {
    try { await cambiarActiva(id); vistaConvocatoria(id); window.scrollTo(0, 0); } catch (e) { alert(e.message); }
  });

  vigilarPlegables();
  // Corregir a mano opciones, preguntas o minutos de una prueba (la IA a veces lee mal las bases)
  const editorPrueba = (i) => {
    PLEG_ABIERTOS.add("pl-comoExamen");   // «Cómo es el examen» puede estar plegado: se abre (y sigue abierto al repintar)
    const caja = $(`[data-editor-prueba="${i}"]`);
    if (!caja) return;
    const det = caja.closest("details");
    if (det) det.open = true;
    if (caja.innerHTML) { caja.innerHTML = ""; return; }
    const p = c.pruebas[i];
    const actual = { opciones: p.opciones_por_pregunta || "", penalizacion: p.penal_usuario ?? "", nota_minima: p.nota_minima || "",
      num_preguntas: p.num_preguntas || "", total: p.num_preguntas || 0, reserva_duda: p.reserva_duda || 0, duracion: p.sin_tiempo ? "sin" : p.duracion_minutos || "" };
    caja.innerHTML = `<div class="editor-prueba">
      <p class="small">Pon lo que dicen <b>tus bases</b>. Los tests nuevos saldrán así (los ya hechos no cambian). Lo que dejes sin tocar se queda como está.</p>
      ${formularioFormato(TODO_FORMATO, actual, { reserva: p.descripcion })}
      <div class="ep-botones"><button type="button" class="btn btn-primario" data-guardar-prueba>${ico("check")}Guardar</button>
        <button type="button" class="btn btn-fantasma" data-cancelar-prueba>Cancelar</button><span class="small" data-estado-prueba></span></div></div>`;
    const f = activarFormato(caja, TODO_FORMATO, actual);
    caja.querySelector("[data-cancelar-prueba]").onclick = () => (caja.innerHTML = "");
    caja.querySelector("[data-guardar-prueba]").onclick = async () => {
      try {
        await guardarFormato(id, i, f.cambios());
        await vistaConvocatoria(id);
        const t = $(`.prueba[data-prueba="${i}"]`);
        if (t) { t.scrollIntoView({ block: "center" }); t.classList.add("resaltar"); setTimeout(() => t.classList.remove("resaltar"), 2400); }
      } catch (e) { caja.querySelector("[data-estado-prueba]").textContent = e.message; }
    };
  };
  document.querySelectorAll("[data-corregir-prueba]").forEach((b) => (b.onclick = () => editorPrueba(Number(b.dataset.corregirPrueba))));
  if (sessionStorage.getItem("corregirPrueba")) {   // viene de Practicar › «¿No es así? Corrígelo»
    const i = Math.max(0, c.pruebas.findIndex((p) => p.tipo === "test"));
    sessionStorage.removeItem("corregirPrueba");
    setTimeout(() => { editorPrueba(i); $(`[data-editor-prueba="${i}"]`)?.scrollIntoView({ block: "center" }); }, 150);
  }
  document.querySelectorAll("[data-plaza]").forEach((b) => (b.onclick = async () => {
    if (c.plaza && c.plaza !== b.dataset.plaza && !confirm(`¿Cambiar a «${b.dataset.plaza}»? El temario pasará a ser el de esa plaza.`)) return;
    try {
      await api("/api/convocatorias/" + encodeURIComponent(id) + "/plaza", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ plaza: b.dataset.plaza }) });
      vistaConvocatoria(id); window.scrollTo(0, 0);
    } catch (e) { alert(e.message); }
  }));
  $("#pdfTemario").onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (c.temas.length && !confirm("Los temas de este PDF sustituirán a los que hay ahora. ¿Seguir?")) { e.target.value = ""; return; }
    $("#estadoTemario").innerHTML = `<span class="spinner peq"></span> Leyendo el temario… (1 a 3 minutos)`;
    $("#resTemario").innerHTML = "";
    try {
      const fd = new FormData(); fd.append("archivo", f);
      await api("/api/convocatorias/" + encodeURIComponent(id) + "/temario", { method: "POST", body: fd });
      vistaConvocatoria(id);
    } catch (err) {
      $("#estadoTemario").textContent = "";
      $("#resTemario").innerHTML = `<div class="aviso error aviso-clave">${ico("alerta")}<div><b>No se ha podido leer el temario.</b><br>${esc(err.message)}</div></div>`;
    }
  };

  $("#borrar").onclick = async () => {
    if (!confirm(`¿Eliminar «${c.titulo}»? Se borrará su ficha y no se puede deshacer.`)) return;
    await api("/api/convocatorias/" + encodeURIComponent(id), { method: "DELETE" });
    localStorage.removeItem("ultimaConvocatoria");
    location.hash = "#/";
  };
}

/* Marca de audio de un tema en el Temario: de dónde salió (Gemini Notebook, la IA de la app o la voz del aparato) */
/* Tipo de audio de un tema → clase de color (franja del tema y barra del Temario) */
function claseAudio(a, enCola) {
  if (a?.audio) return a.provisional ? "aud-prov" : a.ia ? "aud-ia" : "aud-nb";
  return enCola ? "aud-cola" : "aud-no";
}

/* Fila «Gemini Notebook» de un tema en el Temario: botón que abre el asistente ahí mismo y lo que ya trajiste de allí */
function marcaNb(t, n) {
  const pal = t?.palabras || 0, img = t?.imagenes?.length || 0;
  return `<div class="marca-nb">
    <button type="button" class="btn btn-nb btn-peq" data-nb-tema="${n}" title="Estudiar este tema con Gemini Notebook (antes NotebookLM)">${ico("libro")}Gemini Notebook</button>
    ${pal ? `<span class="chip nb-chip" title="Guía o apuntes traídos de Gemini Notebook: los tests sacan preguntas de ahí">${ico("check")}Guía · ${pal.toLocaleString("es-ES")} palabras</span>` : ""}
    ${img ? `<span class="chip nb-chip" title="Mapas mentales o infografías de Gemini Notebook (abre el tema para verlos)">${ico("imagen")}${img} ${img === 1 ? "imagen" : "imágenes"}</span>` : ""}</div>`;
}

function marcaAudio(a, enCola, n) {
  if (!a || !a.audio) {
    if (n == null) return "";
    if (enCola) return `<div class="marca-audio"><span class="chip preparando"><span class="spinner peq"></span>Preparando el audio…</span></div>`;
    return `<div class="marca-audio"><span class="chip sin-audio">${ico("auriculares")}Sin audio</span>
      <button class="btn btn-audio btn-peq" data-audio-hacer="${n}">${ico("auriculares")}Hacer el audio</button></div>`;
  }
  const [clase, txt] = a.provisional ? ["ambar", `Audio provisional (voz del ${ANDROID ? "móvil" : "ordenador"})`]
    : a.ia ? ["azul", "Audio hecho con IA"] : ["verde", "Audio de Gemini Notebook"];
  const cob = coberturaAudio(a);
  return `<div class="marca-audio"><span class="chip ${clase}" title="${esc(cob.largo)}">${ico("auriculares")}${txt}</span>
    <span class="cob-corta${cob.completo ? " completo" : ""}">${esc(cob.corto)}</span></div>`;
}

/* Cuánto del tema cubre su audio (app/audio.py: nivel, minutos y «cobertura» que deja app/audio_ia.py).
   { corto: para la marca del Temario, largo: aviso en Escuchar, completo: true si es el texto entero } */
function coberturaAudio(a) {
  const BOE = "El detalle (artículos, plazos y cifras) repásalo en el PDF del BOE del Temario.";
  const min = a.minutos ? `${a.minutos} min` : "";
  if (!a.ia && !a.provisional) return {
    corto: "Introducción: no cubre todo el tema",
    largo: `Es el resumen de Gemini Notebook${min ? ` (${min})` : ""}: una introducción para entender el tema, no lo lee entero. ${BOE}` };
  const c = a.cobertura || {}, nv = c.nivel || a.nivel || "explicado";
  const prov = a.provisional ? "Provisional. " : "";
  const corte = c.recortado ? " ⚠️ El tema es muy largo: parte de los apuntes no entró en este audio." : "";
  if (nv === "boe") return { completo: !corte, corto: "Texto completo del BOE",
    largo: `${prov}Lee los artículos del tema tal cual, sin resumir${min ? ` (${min})` : ""}.` };
  if (nv === "esquema") return { corto: "Repaso de datos: no explica el tema",
    largo: `${prov}Repaso rápido de cifras, plazos y artículos${min ? ` (${min})` : ""}; no explica ni lo cuenta todo. ${BOE}${corte}` };
  if (nv === "fiel") return { corto: "Resumen fiel: no es el texto completo",
    largo: `${prov}Recorre los apuntes en orden y sin añadir nada${min ? ` (${min})` : ""}, pero es un resumen: no es la ley entera. ${BOE}${corte}` };
  const prop = c.palabras_fuente && c.palabras_audio
    ? ` Cuenta en unas ${c.palabras_audio.toLocaleString("es-ES")} palabras unos apuntes de ${c.palabras_fuente.toLocaleString("es-ES")}.` : "";
  return { corto: `Introducción${min ? ` de ${min}` : ""}: quedan fuera detalles`,
    largo: `${prov}Es una introducción${min ? ` de ${min}` : ""}: explica lo principal del tema con ejemplos, no todo el detalle.${prop} ${BOE}${corte}` };
}

/* Escuchar: «¿Qué incluye?» junto a la papelera; al pulsarlo, el aviso entero de coberturaAudio en el globo de ayuda */
function botonCobertura(a) {
  const c = coberturaAudio(a);
  return ayudaIco(`<b>${esc(c.corto)}</b><br>${esc(c.largo)}`, "Qué incluye este audio", "¿Qué incluye?")
    .replace('class="ayuda-ico', `class="ayuda-ico cob-btn${c.completo ? " completo" : ""}`);
}

function anilloTema(e) {
  if (!e || !e.total) return `<div class="anillo" style="--p:0" title="Sin practicar">—</div>`;
  const c = e.porcentaje >= 70 ? "var(--ok)" : e.porcentaje >= 50 ? "var(--warn)" : "var(--danger)";   // mismos colores que Practicar
  return `<div class="anillo" style="--p:${e.porcentaje};--c:${c}" title="${e.aciertos} aciertos de ${e.total} preguntas">${e.porcentaje}%</div>`;
}

/* ----- Formato del examen que las bases no dicen: se le pregunta al opositor (nunca se supone) -----
   Lo usan Practicar (recuadro naranja antes del primer test) y la ficha › Cómo es el examen › «Corregir». */
const NECESITA_MODO = { temas: ["opciones", "penalizacion", "nota_minima"] };   // los demás modos: todo
const TODO_FORMATO = ["opciones", "penalizacion", "nota_minima", "num_preguntas", "reserva", "duracion"];
const faltanModo = (regla, modo) => (regla?.faltan || []).filter((k) => (NECESITA_MODO[modo] || TODO_FORMATO).includes(k));
const PENALES_TXT = [["0", "No resta"], ["1/2", "−1/2"], ["1/3", "−1/3"], ["1/4", "−1/4"], ["1/5", "−1/5"]];
const textoPenal = (num, den) => (num ? `cada fallo resta ${num}/${den}` : "los fallos no restan");

// actual = lo que ya hay (para la ficha); citas = textos literales de las bases que no se entendieron
function formularioFormato(campos, actual = {}, citas = {}) {
  const seg = (k, ops) => `<div class="segmentado" data-seg="${k}">${ops.map(([v, t]) =>
    `<button type="button" data-v="${v}" class="${String(actual[k] ?? "") === String(v) ? "sel" : ""}">${t}</button>`).join("")}</div>`;
  const cita = (t) => (t ? `<div class="fmt-cita small">Tus bases dicen: «${esc(t.length > 260 ? t.slice(0, 260) + "…" : t)}», y no sé sacar la cifra.</div>` : "");
  const notaOtra = actual.nota_minima && ![5, 6, 7].includes(Number(actual.nota_minima)) ? actual.nota_minima : "";
  const dur = actual.duracion === "sin" ? "" : actual.duracion || "";
  const html = {
    opciones: `<b>¿Cuántas opciones tiene cada pregunta?</b>${seg("opciones", [[2, "2"], [3, "3"], [4, "4"], [5, "5"]])}
      <span class="muted small">En las bases suele poner «… respuestas alternativas».</span>`,
    penalizacion: `<b>¿Cuánto resta cada fallo? ${ayudaIco("<p><b>−1/3</b>: cada fallo quita un tercio de acierto (3 fallos borran 1 acierto). <b>−1/4</b>: 4 fallos borran 1 acierto.</p><p>Si tus bases dicen «A − E/(n−1)», con 4 opciones es −1/3 y con 3 opciones es −1/2.</p><p>Las preguntas en blanco no restan nunca.</p>", "Penalización")}</b>
      ${cita(citas.penalizacion)}${seg("penalizacion", PENALES_TXT)}`,
    nota_minima: `<b>¿Con qué nota se aprueba, sobre 10?</b>${cita(citas.nota_minima)}
      <div class="fmt-linea">${seg("nota_minima", [[5, "5"], [6, "6"], [7, "7"]])}
        <label class="fmt-otra">Otra <input type="number" inputmode="decimal" step="0.25" min="0.5" max="10" data-otra="nota_minima" value="${notaOtra}"></label></div>
      <span class="muted small">Si tus bases puntúan sobre 20 y piden 10, es un 5; sobre 30 y piden 15, también un 5.</span>`,
    num_preguntas: `<b>¿Cuántas preguntas tiene el examen?</b>
      <input type="number" inputmode="numeric" min="1" max="500" data-fnum="num_preguntas" value="${actual.num_preguntas || ""}">
      <span class="muted small">Solo las que puntúan, sin las de reserva.</span>`,
    reserva: actual.reserva_duda ? `<b>¿Las ${actual.total} preguntas incluyen las ${actual.reserva_duda} de reserva?</b>
      ${citas.reserva ? `<div class="fmt-cita small">Tus bases dicen: «${esc(citas.reserva.length > 260 ? citas.reserva.slice(0, 260) + "…" : citas.reserva)}»</div>` : ""}
      ${seg("reserva", [["si", `Sí: puntúan ${actual.total - actual.reserva_duda}`], ["no", `No: puntúan ${actual.total}`]])}
      <span class="muted small">Las de reserva solo cuentan si el tribunal anula alguna: los simulacros salen sin ellas.</span>` : "",
    duracion: `<b>¿Cuántos minutos dura?</b>
      <div class="fmt-linea"><input type="number" inputmode="numeric" min="1" max="600" data-fnum="duracion" value="${dur}">
        <button type="button" class="btn btn-fantasma ${actual.duracion === "sin" ? "sel" : ""}" data-sin-tiempo>Sin límite de tiempo</button></div>`,
  };
  return `<div class="fmt-campos">${campos.filter((k) => html[k]).map((k) => `<div class="fmt-fila" data-fila="${k}">${html[k]}</div>`).join("")}</div>`;
}

// Devuelve { listo(), cambios() }: cambios en el formato del PUT /pruebas/{i}; alCambiar() en cada toque
function activarFormato(caja, campos, actual = {}, alCambiar = () => {}) {
  const v = { ...actual };
  caja.querySelectorAll("[data-seg]").forEach((s) => s.querySelectorAll("button").forEach((b) => (b.onclick = () => {
    s.querySelectorAll("button").forEach((x) => x.classList.toggle("sel", x === b));
    v[s.dataset.seg] = b.dataset.v;
    const otra = caja.querySelector(`[data-otra="${s.dataset.seg}"]`);
    if (otra) otra.value = "";
    alCambiar();
  })));
  caja.querySelectorAll("[data-otra]").forEach((i) => (i.oninput = () => {
    caja.querySelectorAll(`[data-seg="${i.dataset.otra}"] button`).forEach((x) => x.classList.remove("sel"));
    v[i.dataset.otra] = i.value;
    alCambiar();
  }));
  caja.querySelectorAll("[data-fnum]").forEach((i) => (i.oninput = () => {
    v[i.dataset.fnum] = i.value;
    if (i.dataset.fnum === "duracion") caja.querySelector("[data-sin-tiempo]")?.classList.remove("sel");
    alCambiar();
  }));
  const sin = caja.querySelector("[data-sin-tiempo]");
  if (sin) sin.onclick = () => {
    const ya = sin.classList.toggle("sel");
    v.duracion = ya ? "sin" : "";
    if (ya) caja.querySelector('[data-fnum="duracion"]').value = "";
    alCambiar();
  };
  const numero = (x) => Number(String(x).replace(",", "."));
  const vale = (k) => {
    const x = v[k];
    if (x == null || x === "") return false;
    if (k === "penalizacion" || k === "reserva") return true;
    if (k === "duracion" && x === "sin") return true;
    const n = numero(x);
    return k === "nota_minima" ? n > 0 && n <= 10 : Number.isInteger(n) && n >= (k === "opciones" ? 2 : 1);
  };
  return {
    listo: () => campos.every((k) => vale(k) || (k === "reserva" && !actual.reserva_duda)),
    cambios: () => {
      const c = {};
      if (vale("opciones")) c.opciones_por_pregunta = numero(v.opciones);
      if (vale("penalizacion")) c.penal = v.penalizacion;
      if (vale("nota_minima")) c.nota_minima = numero(v.nota_minima);
      if (vale("num_preguntas")) c.num_preguntas = numero(v.num_preguntas);
      if (vale("reserva")) {   // cuántas puntúan de verdad
        c.num_reserva = actual.reserva_duda;
        if (v.reserva === "si" && (c.num_preguntas ?? actual.total) === actual.total) c.num_preguntas = actual.total - actual.reserva_duda;
      }
      if (vale("duracion")) v.duracion === "sin" ? (c.sin_tiempo = true) : (c.duracion_minutos = numero(v.duracion));
      return c;
    },
  };
}

async function guardarFormato(convId, indice, cambios) {
  return api(`/api/convocatorias/${encodeURIComponent(convId)}/pruebas/${indice}`, {
    method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cambios) });
}

/* ----- Comunidad de la oposición: la normativa depende de quién convoca (nunca leyes de otra comunidad) ----- */
async function pintarTerritorio(id) {
  const caja = $("#territorio");
  if (!caja) return;
  let t;
  try { t = await api(`/api/convocatorias/${encodeURIComponent(id)}/territorio`); } catch { return; }
  const texto = t.comunidad ? `Normativa de <b>${esc(t.nombre)}</b> y del Estado` : t.estatal ? "Normativa <b>del Estado</b>"
    : "<b>¿De qué comunidad es?</b> No lo he sabido leer en las bases";
  caja.className = `territorio ${t.comunidad || t.estatal ? "" : "duda"}`;
  caja.innerHTML = `${ico("balanza")}<span>${texto}${t.manual ? " <small>(lo pusiste tú)</small>" : ""}</span>
    ${ayudaIco("<p>Las leyes que se estudian dependen de <b>quién convoca</b>: un ayuntamiento de Andalucía usa las leyes del Estado y las de Andalucía, no las de Canarias ni las de Madrid.</p><p>La app usa esta comunidad para los apuntes, las preguntas, los enlaces al BOE y «Revisar leyes». Si no es la tuya, cámbiala.</p>", "Comunidad")}
    <select data-territorio aria-label="Comunidad de la oposición">
      <option value="">${t.manual ? "Leerla de las bases" : "Cambiar…"}</option>
      <option value="estatal" ${t.manual && t.estatal ? "selected" : ""}>Del Estado (sin comunidad)</option>
      ${t.opciones.map(([k, v]) => `<option value="${esc(k)}" ${t.manual && t.comunidad === k ? "selected" : ""}>${esc(v)}</option>`).join("")}
    </select>`;
  caja.querySelector("[data-territorio]").onchange = async (e) => {
    try {
      await api(`/api/convocatorias/${encodeURIComponent(id)}/territorio`, { method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ comunidad: e.target.value }) });
      await vistaConvocatoria(id);   // los enlaces de las normas dependen de la comunidad
    } catch (err) { alert(err.message); }
  };
}

function tarjetaPrueba(p, i) {
  return `
    <div class="tarjeta prueba" data-prueba="${i}">
      <div class="cab">
        <div class="num">${i + 1}</div>
        <div><h3>${esc(p.nombre)}</h3><div class="muted">${esc(TIPOS[p.tipo] || p.tipo)}</div></div>
        ${p.eliminatoria ? `<span class="chip ambar eli">Eliminatoria</span>` : ""}
        <button type="button" class="btn-corregir" data-corregir-prueba="${i}" title="Si no coincide con tus bases, corrígelo">${ico("ajustes")}Corregir</button>
      </div>
      <div class="metricas">
        <div><b>${p.num_preguntas || "—"}</b><span>preguntas</span>${p.num_reserva ? `<small class="muted">+ ${p.num_reserva} de reserva</small>` : ""}</div>
        <div><b>${p.opciones_por_pregunta || "—"}</b><span>opciones</span></div>
        <div><b>${p.duracion_minutos ? p.duracion_minutos + "′" : "—"}</b><span>minutos</span></div>
      </div>
      ${p.descripcion ? `<div class="regla">${ico("info")}<span>${esc(p.descripcion)}</span></div>` : ""}
      ${p.penalizacion ? `<div class="regla penal">${ico("alerta")}<span>${esc(p.penalizacion)}</span></div>` : ""}
      ${p.puntuacion ? `<div class="regla">${ico("trofeo")}<span>${esc(p.puntuacion)}</span></div>` : ""}
      ${p.penal_usuario != null || p.nota_minima || p.sin_tiempo ? `<div class="regla tuyo">${ico("check")}<span>Lo has puesto tú: ${[
        p.penal_usuario != null ? (p.penal_usuario === "0" ? "los fallos no restan" : `cada fallo resta ${p.penal_usuario}`) : "",
        p.nota_minima ? `se aprueba con un ${String(p.nota_minima).replace(".", ",")} sobre 10` : "",
        p.sin_tiempo ? "sin límite de tiempo" : ""].filter(Boolean).join(" · ")}</span></div>` : ""}
      ${p.corregida_a_mano ? `<div class="small muted">${ico("check")}Corregido a mano</div>` : ""}
      ${p.reserva_duda ? `<div class="regla penal">${ico("alerta")}<span>No está claro si las ${p.num_preguntas} preguntas incluyen las ${p.reserva_duda} de reserva, que no puntúan. Pulsa <b>Corregir</b> y dímelo.</span></div>` : ""}
      <div data-editor-prueba="${i}"></div>
    </div>`;
}

/* ----- Vistas próximamente ----- */
function vistaPronto(id) {
  pintarNav(id);
  const datos = {
    practicar: {
      titulo: "Practicar", icono: "diana",
      texto: "Tests con el mismo formato que tu examen real: número de opciones, tiempo y penalización por fallo de tus bases.",
      pasos: [["diana", "Tests por tema", "Elige temas y número de preguntas"], ["reloj", "Simulacro cronometrado", "Como el día del examen"], ["libro", "Supuestos prácticos", "Casos con preguntas tipo test"], ["check", "Corrección explicada", "Por qué cada respuesta y en qué artículo"]],
    },
    progreso: {
      titulo: "Progreso", icono: "grafico",
      texto: "Tu nota estimada por tema y en conjunto, y una respuesta clara a la pregunta: ¿estoy preparado para aprobar?",
      pasos: [["grafico", "Nota por tema", "Aciertos, fallos y blancos"], ["alerta", "Puntos débiles", "Los temas que más fallas"], ["trofeo", "¿Estoy preparado?", "Comparado con la nota mínima"], ["rayo", "Plan de repaso", "Qué estudiar a continuación"]],
    },
  }[id];
  cabecera(`<b>${datos.titulo}</b>`);
  $("#vista").innerHTML = `
    <div class="tarjeta pronto-hero">
      <div class="ico">${ico(datos.icono)}</div>
      <h1>${datos.titulo}</h1>
      <p>${datos.texto}</p>
      <p style="margin-top:16px"><span class="chip azul">En desarrollo</span></p>
    </div>
    <div class="pasos">${datos.pasos.map(([i, b, s]) => `<div class="tarjeta paso"><div class="ico">${ico(i)}</div><div><b>${b}</b><span>${s}</span></div></div>`).join("")}</div>`;
}

/* ----- Conectar el móvil (solo desde el PC) ----- */
async function prepararMovil() {
  let d;
  try { d = await api("/api/acceso"); } catch { return; }
  const b = $("#btnMovil");
  b.innerHTML = `${ico("movil")}Usar en el móvil`;
  b.classList.remove("hidden");
  b.onclick = () => {
    $("#capa").innerHTML = `
      <div class="capa" id="fondo">
        <div class="tarjeta modal" role="dialog" aria-modal="true">
          <h2>${ico("movil")}Usar en el móvil</h2>
          <p class="muted small" style="margin-top:6px">El PC tiene que estar encendido con la app abierta.</p>
          <div class="dato"><span>En casa (misma Wi-Fi)</span><code>${esc(d.url)}</code></div>
          ${d.url_fuera
            ? `<div class="dato"><span>Fuera de casa (Tailscale)</span><code>${esc(d.url_fuera)}</code></div>`
            : `<details class="fuera"><summary>¿Y fuera de casa?</summary>
                 <p class="small">Instala <b>Tailscale</b> (gratis) en este PC y en el móvil, y entra en los dos con la misma cuenta.
                 Crea una red privada solo entre tus aparatos: la app no queda abierta a internet.
                 Después vuelve aquí y verás la dirección «Fuera de casa». Más detalles en Ayuda.</p></details>`}
          <div class="dato"><span>Contraseña</span><code>${esc(d.clave)}</code></div>
          <ol>
            <li>Abre la dirección en el navegador del móvil${d.url_fuera ? " (fuera de casa, con Tailscale activado en el móvil)" : ""}.</li>
            <li>Escribe la contraseña.</li>
            <li>Añádela como app: en <b>iPhone</b>, Safari → botón Compartir → «Añadir a pantalla de inicio»; en <b>Android</b>, menú ⋮ → «Añadir a pantalla de inicio».</li>
          </ol>
          <div class="fin"><button class="btn btn-primario" id="cerrarModal">Entendido</button></div>
        </div>
      </div>`;
    const cerrar = () => ($("#capa").innerHTML = "");
    $("#cerrarModal").onclick = cerrar;
    $("#fondo").onclick = (e) => e.target.id === "fondo" && cerrar();
  };
}

const NOMBRES_IA = { gemini: "Gemini (Google)", claude: "Claude (Anthropic)", groq: "Groq (gratis)", openrouter: "OpenRouter (gratis)" };

async function estadoIA() {
  try {
    const d = await api("/api/ia");
    const usa = d.servicio?.activa && d.servicio.activa !== d.proveedor ? d.servicio.activa : d.proveedor;   // IA de reserva
    const nombre = NOMBRES_IA[usa] && (usa !== d.proveedor ? `${NOMBRES_IA[usa]} · de reserva` : NOMBRES_IA[usa]);
    const sinIA = !nombre || d.servicio?.sin_ia;
    // Pie del menú: dice en palabras llanas si la IA funciona y qué se consigue al tocarlo
    const linea = (punto, tit, sub) => `<span class="punto ${punto}"></span><span class="dos-lineas"><b>${tit}</b><small>${sub}</small></span><span class="flecha">›</span>`;
    $("#estadoIA").innerHTML = !nombre
      ? linea("ko", "Falta la inteligencia artificial", "Toca para ponerla (es gratis)")
      : sinIA ? linea("ko", "La IA no responde ahora", "Toca para ver por qué")
      : linea("ok", "La IA funciona", `Usas ${nombre}`);
    $("#estadoIA").classList.toggle("ia-ok", !sinIA);
    $("#estadoIA").classList.toggle("ia-mal", sinIA);
    $("#estadoIA").title = d.modelo || "Falta la clave de la IA";
    // Aviso de arriba: una IA sin servicio (límite del día o del minuto, caída) y cuál se usa mientras
    const b = $("#barraIA"), s = d.servicio || {};
    if (b) {
      b.classList.toggle("hidden", !s.aviso);
      if (s.aviso) {
        const hasta = (s.agotadas || []).map((a) => `${a.nombre}: ${new Date(a.hasta).toLocaleString("es-ES", { weekday: "short", hour: "2-digit", minute: "2-digit" })}`).join(" · ");
        b.innerHTML = `${ico("alerta")}<span>${esc(s.aviso)}${hasta ? ` <span class="muted small">(vuelve: ${esc(hasta)})</span>` : ""}</span><b class="ver">Ajustes</b>`;
      }
    }
  } catch { /* sin sesión o sin red: no se muestra */ }
}

/* ----- Ajustes › Comprobar conexión (app/conexion.py) ----- */
async function comprobarConexion() {
  const b = $("#btnConexion");
  b.disabled = true;
  $("#estadoConexion").textContent = "Comprobando… (hasta 15 s)";
  $("#resConexion").innerHTML = "";
  try {
    const d = await api("/api/conexion");
    const FALLOS = { dns: "la red no lo encuentra (filtro de DNS)", espera: "no contesta (bloqueado o filtrado)",
                     cortada: "conexión rechazada", seguridad: "conexión segura interceptada" };
    const c = d.consejo;
    $("#resConexion").innerHTML = `
      <ul class="lista-conexion">${d.servicios.map((x) => `
        <li class="${x.ok ? "bien" : "mal"}">${ico(x.ok ? "check" : "cerrar")}
          <div><b>${esc(x.nombre)}</b> <span class="muted small">· ${esc(x.para)}</span>
          <div class="small ${x.ok ? "muted" : ""}">${x.ok ? `Responde (${x.ms} ms)` : esc(FALLOS[x.fallo] || "falla")}</div></div></li>`).join("")}
      </ul>
      <div class="aviso ${c.nivel === "ok" ? "info" : "error"}" style="margin-top:12px">${ico(c.nivel === "ok" ? "check" : "alerta")}
        <div><b>${esc(c.titulo)}</b><br>${esc(c.texto)}</div></div>`;
  } catch (e) {
    $("#resConexion").innerHTML = `<div class="aviso error" style="margin-top:12px">${ico("alerta")}<div>${esc(e.message)}</div></div>`;
  } finally {
    b.disabled = false;
    $("#estadoConexion").textContent = "";
  }
}

/* ----- Vista: ajustes ----- */
/* Ajustes minimalista: cada apartado plegado (título + su estado en una línea); se abre al pulsarlo.
   Se recuerda cuáles abriste mientras la app esté abierta. */
const PLEG_ABIERTOS = new Set();
function plegable(id, icono, titulo, resumen, cuerpo, abierto = false) {
  const open = PLEG_ABIERTOS.has(id) || abierto;
  return `<details class="plegable tarjeta seccion" id="${id}" ${open ? "open" : ""}>
    <summary>${ico(icono)}<span class="tit">${titulo}</span><span class="res">${resumen}</span></summary>
    <div class="cuerpo">${cuerpo}</div></details>`;
}
function vigilarPlegables(raiz = document) {
  raiz.querySelectorAll("details.plegable").forEach((d) => (d.ontoggle = () => (d.open ? PLEG_ABIERTOS.add(d.id) : PLEG_ABIERTOS.delete(d.id))));
}

/* Plegado automático en toda la app: cada apartado (.seccion) con título (.titulo, .titulo-tarjeta o h2.tit-ex) se muestra
   como una línea (icono + título + estado) que se abre al pulsarla. data-abierto: abierto la primera vez;
   data-no-plegar: siempre a la vista. Se recuerda lo que el usuario abre o cierra. Los nodos se mueven (no se copian),
   así que los botones siguen funcionando, y si una pantalla repinta su apartado se vuelve a plegar sola. */
const PLEG_CERRADOS = new Set();
function plegarApartado(sec) {
  if (sec.matches(".hero, [data-no-plegar], details") || sec.querySelector(":scope > details.pleg-auto")) return;
  const cab = sec.querySelector(":scope > .titulo, :scope > .titulo-tarjeta, :scope > h2.tit-ex");
  if (!cab) { if (sec.dataset.eraTarjeta) sec.classList.add("tarjeta", "pad"); return; }
  const h2 = cab.matches("h2") ? cab : cab.querySelector("h2");
  if (!h2) return;
  const clave = "pl-" + (sec.id || h2.textContent.trim().toLowerCase().replace(/[^a-z0-9áéíóúñü]+/g, "-").slice(0, 40));
  const det = document.createElement("details");
  det.className = "plegable pleg-auto tarjeta";
  det.id = clave;
  const abierto = PLEG_ABIERTOS.has(clave) || (sec.hasAttribute("data-abierto") && !PLEG_CERRADOS.has(clave));
  if (abierto) det.open = true;
  const sum = document.createElement("summary");
  const svg = (cab.matches("h2") ? null : cab.querySelector(":scope > svg.i")) || h2.querySelector(":scope > svg.i");
  if (svg && h2.classList.contains("h-ico")) {   // icono con color propio (h2.h-ico style="--h:…"): lo conserva al plegar
    svg.classList.add("ico-h"); svg.style.setProperty("--h", h2.style.getPropertyValue("--h"));
  }
  if (svg) sum.appendChild(svg);
  const tit = document.createElement("span");
  tit.className = "tit";
  tit.textContent = h2.textContent.trim();
  sum.appendChild(tit);
  const res = document.createElement("span");
  res.className = "res";
  const cuerpo = document.createElement("div");
  cuerpo.className = "cuerpo";
  const arriba = [];   // botones del encabezado: dentro (en el resumen abrirían/cerrarían al pulsarlos)
  if (!cab.matches("h2")) [...cab.children].forEach((x) => {
    if (x === h2 || x === svg) return;
    if (x.matches("button, a, input, select, label, .btn") || x.querySelector("a, button, input, select")) arriba.push(x);
    else res.appendChild(x);
  });
  if (res.childNodes.length) sum.appendChild(res);
  if (arriba.length) { const f = document.createElement("div"); f.className = "pleg-acciones"; arriba.forEach((x) => f.appendChild(x)); cuerpo.appendChild(f); }
  cab.remove();
  while (sec.firstChild) cuerpo.appendChild(sec.firstChild);
  det.append(sum, cuerpo);
  if (sec.classList.contains("tarjeta")) sec.dataset.eraTarjeta = "1";
  sec.classList.remove("tarjeta", "pad");
  sec.appendChild(det);
  det.ontoggle = () => {
    if (det.open) { PLEG_ABIERTOS.add(clave); PLEG_CERRADOS.delete(clave); }
    else { PLEG_ABIERTOS.delete(clave); PLEG_CERRADOS.add(clave); }
  };
}
function plegarTodo() { const v = $("#vista"); if (v) v.querySelectorAll(".seccion").forEach(plegarApartado); }
let _plegPend = false;
new MutationObserver(() => {
  if (_plegPend) return;
  _plegPend = true;
  queueMicrotask(() => { _plegPend = false; plegarTodo(); });
}).observe(document.documentElement, { childList: true, subtree: true });

/* Ajustes › Audios de los temas: la app los hace sola con IA, o el usuario con Gemini Notebook (static/escuchar.js) */
const NIVELES_TXT = [
  ["boe", "libro", "Texto del BOE", "Los artículos del tema, tal cual, de la ley vigente. Sin resúmenes ni explicaciones, y sin gastar IA en el texto."],
  ["esquema", "check", "Esquema", "Solo los datos que se preguntan: cifras, plazos, porcentajes, órganos y excepciones."],
  ["fiel", "auriculares", "Resumen fiel", "Lo que dice la norma, resumido, sin ejemplos ni comentarios añadidos."],
  ["explicado", "auriculares", "Explicado", "Como hasta ahora: con explicaciones, ejemplos y un repaso final."],
];
async function pintarModoAudio() {
  const caja = $("#modoAudio");
  if (!caja) return;
  let d;
  try { d = await api("/api/audio-ia"); } catch { caja.remove(); return; }
  const nivel = d.nivel || "explicado";
  const resumen = () => `${d.modo === "notebook" ? "Con Gemini Notebook" : "Automático"} · ${NIVELES_TXT.find((x) => x[0] === nivel)[2]}`;
  caja.innerHTML = plegable("pl-audio", "auriculares", "Audios de los temas", resumen(), `
    <p class="muted small">Cómo se hacen los audios (pódcast) de cada tema. Los audios que ya tienes no se tocan.</p>
    <div class="opciones-aspecto">
      <button type="button" class="op-aspecto ${d.modo === "auto" ? "sel" : ""}" data-modo-audio="auto">
        <b>${ico("check")}Automático (la app, con IA)</b><span class="small muted">La app los va haciendo sola, tema a tema, y los guarda. Primero con la voz del aparato; luego, dos voces de Gemini.</span></button>
      <button type="button" class="op-aspecto ${d.modo === "notebook" ? "sel" : ""}" data-modo-audio="notebook">
        <b>${ico("libro")}Con Gemini Notebook (tú)</b><span class="small muted">Los haces tú en Gemini Notebook con su asistente paso a paso y los añades. El audio suele sonar más natural.</span></button>
    </div>
    <p class="small" id="modoAudioEstado"></p>
    <h3 style="margin-top:16px" class="con-ayuda">Nivel de los apuntes y audios ${ayudaIco(`Del texto literal de la ley a la explicación completa. Los tests siguen saliendo de los apuntes explicados. Para cambiar un tema ya hecho, pulsa «Rehacer» en él.`, "Nivel de los apuntes")}</h3>
    <div class="opciones-aspecto">${NIVELES_TXT.map(([k, i, t, x]) => `
      <button type="button" class="op-aspecto ${nivel === k ? "sel" : ""}" data-nivel="${k}">
        <b>${ico(i)}${t}</b><span class="small muted">${x}</span></button>`).join("")}
    </div>
    <p class="small" id="nivelEstado"></p>`);
  vigilarPlegables(caja);
  const res = () => (caja.querySelector("summary .res").textContent = resumen());
  caja.querySelectorAll("[data-nivel]").forEach((b) => (b.onclick = async () => {
    try {
      await api("/api/audio-ia/nivel", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nivel: b.dataset.nivel }) });
      caja.querySelectorAll("[data-nivel]").forEach((x) => x.classList.toggle("sel", x === b));
      d.nivel = b.dataset.nivel; res();
      $("#nivelEstado").textContent = "Listo: los próximos audios y apuntes se harán así.";
    } catch (e) { alert(e.message); }
  }));
  caja.querySelectorAll("[data-modo-audio]").forEach((b) => (b.onclick = async () => {
    try {
      await api("/api/audio-ia/modo", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ modo: b.dataset.modoAudio }) });
      caja.querySelectorAll("[data-modo-audio]").forEach((x) => x.classList.toggle("sel", x === b));
      d.modo = b.dataset.modoAudio; res();
      $("#modoAudioEstado").textContent = b.dataset.modoAudio === "auto"
        ? (d.clave ? "Listo: en Escuchar pulsa «Hacer todos los audios»." : "Para las voces buenas añade la clave de Gemini (en Inteligencia artificial).")
        : "Listo: en Escuchar, cada tema tendrá «Hacer el audio» con los pasos de Gemini Notebook.";
    } catch (e) { alert(e.message); }
  }));
}

/* Guía con dibujos para sacar la clave de Gemini (dibujos propios y esquemáticos: no son capturas de Google,
   cuyas pantallas cambian a menudo; los nombres de los botones se dan en inglés y en español) */
function guiaDibujosGemini() {
  const marco = (url, dentro) => `<svg class="dibujo-guia" viewBox="0 0 320 170" role="img" aria-hidden="true">
    <rect x="1" y="1" width="318" height="168" rx="10" class="dg-marco"/>
    <rect x="1" y="1" width="318" height="26" rx="10" class="dg-barra"/><rect x="1" y="17" width="318" height="10" class="dg-barra"/>
    <circle cx="14" cy="14" r="3.5" class="dg-punto"/><circle cx="25" cy="14" r="3.5" class="dg-punto"/>
    <rect x="38" y="6" width="270" height="16" rx="8" class="dg-url"/><text x="48" y="18.5" class="dg-texto-url">${url}</text>
    ${dentro}</svg>`;
  const marca = (x, y, n) => `<circle cx="${x}" cy="${y}" r="11" class="dg-marca"/><text x="${x}" y="${y + 4}" class="dg-num">${n}</text>`;
  const linea = (x, y, w) => `<rect x="${x}" y="${y}" width="${w}" height="7" rx="3.5" class="dg-linea"/>`;
  const pasos = [
    [marco("aistudio.google.com/apikey", `${linea(20, 44, 120)}${linea(20, 58, 200)}
       <rect x="95" y="80" width="130" height="64" rx="8" class="dg-caja"/><circle cx="160" cy="98" r="9" class="dg-linea"/>
       ${linea(118, 114, 84)}<rect x="118" y="124" width="84" height="16" rx="8" class="dg-boton"/>
       <text x="160" y="136" class="dg-texto-boton">Siguiente</text>${marca(240, 112, 1)}`),
     `Abre <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> en el navegador y entra con tu <b>cuenta de Google</b> (la de Gmail). Mejor en el ordenador; en el móvil también vale.`],
    [marco("aistudio.google.com", `<rect x="40" y="38" width="240" height="120" rx="8" class="dg-caja"/>${linea(60, 52, 150)}
       ${linea(60, 68, 190)}${linea(60, 80, 170)}<rect x="60" y="100" width="12" height="12" rx="2" class="dg-casilla"/>
       <path d="M62 106 l3 3 l6 -7" class="dg-check"/>${linea(80, 103, 150)}
       <rect x="184" y="126" width="84" height="20" rx="10" class="dg-boton"/><text x="226" y="140" class="dg-texto-boton">Aceptar</text>
       ${marca(46, 106, 2)}`),
     `Solo la primera vez: sale un aviso con las <b>condiciones</b>. Marca la casilla y pulsa <b>«Continue» / «Acepto»</b>. Si pregunta el país, elige España.`],
    [marco("aistudio.google.com/apikey", `${linea(20, 42, 90)}
       <rect x="190" y="35" width="114" height="22" rx="11" class="dg-boton"/><text x="247" y="49.5" class="dg-texto-boton">Create API key</text>
       <rect x="20" y="70" width="284" height="84" rx="8" class="dg-caja"/>${linea(36, 84, 110)}
       <rect x="36" y="99" width="252" height="18" rx="4" class="dg-campo"/><text x="44" y="111.5" class="dg-texto-campo">Default Gemini Project ▾</text>
       <rect x="202" y="127" width="86" height="20" rx="10" class="dg-boton"/><text x="245" y="141" class="dg-texto-boton">Create key</text>
       ${marca(176, 46, 3)}`),
     `Pulsa el botón <b>«Create API key» / «Crear clave de API»</b>. Si te pide un <b>proyecto</b>, deja el que salga (por ejemplo «Default Gemini Project») o pulsa «Create project»; ponle cualquier nombre y pulsa <b>«Create key»</b>.`],
    [marco("aistudio.google.com/apikey", `${linea(20, 42, 90)}<rect x="20" y="60" width="284" height="40" rx="8" class="dg-caja"/>
       <text x="34" y="85" class="dg-texto-clave">AIzaSy••••••••••••••••••Xk4</text>
       <rect x="262" y="70" width="28" height="20" rx="5" class="dg-boton"/>
       <rect x="270" y="75" width="9" height="11" rx="1.5" class="dg-copiar"/><rect x="273" y="78" width="9" height="11" rx="1.5" class="dg-copiar"/>
       ${linea(20, 116, 220)}${linea(20, 130, 170)}${marca(246, 80, 4)}`),
     `Aparece tu clave. Pulsa el botón de <b>copiar</b> que hay a su lado (si solo ves una lista, pulsa sobre la clave para abrirla). Empieza por <code>AIza</code> o <code>AQ.</code>`],
    [marco("SimulaOpo · Inteligencia artificial", `<rect x="20" y="38" width="284" height="34" rx="8" class="dg-caja"/>${linea(32, 47, 90)}
       <text x="32" y="65" class="dg-texto-ok">✓ Operativa</text>
       <rect x="20" y="82" width="284" height="72" rx="8" class="dg-caja"/>
       <rect x="32" y="91" width="260" height="20" rx="4" class="dg-campo"/><text x="40" y="105" class="dg-texto-campo">Pega aquí la clave</text>
       <rect x="150" y="121" width="142" height="22" rx="11" class="dg-boton"/><text x="221" y="135.5" class="dg-texto-boton">Guardar y comprobar</text>
       ${marca(136, 132, 5)}`),
     `Vuelve aquí: <b>Gemini › Añadir</b>, pega la clave y pulsa <b>Guardar y comprobar</b>. Si sale <b>«Operativa»</b> en verde, ya está.`],
  ];
  return `<details class="guia-dibujos"><summary>${ico("ayuda")} Ver la guía con dibujos (5 pasos)</summary>
    <ol class="pasos-guia">${pasos.map(([d, t]) => `<li>${d}<p>${t}</p></li>`).join("")}</ol>
    <div class="nota-guia"><b>Si algo falla:</b><ul>
      <li><b>No me deja crear la clave</b> o no se abre la página: usa una cuenta de Gmail <b>personal</b> y de <b>mayor de edad</b>. Las cuentas del colegio, instituto o empresa suelen tenerlo bloqueado.</li>
      <li><b>«La clave no vale»</b>: cópiala otra vez entera con el botón de copiar (no a mano).</li>
      <li><b>Se queda comprobando o falla por Wi-Fi y con datos sí</b>: pulsa <b>Comprobar conexión</b> (abajo en esta pantalla). Suele ser el router; mientras tanto, guarda la clave con los datos del móvil. Solo hace falta una vez.</li>
    </ul></div></details>`;
}

/* Guía de cada IA: solo se ve al pulsar «Añadir» en esa IA (y plegada si ya tiene clave) */
const GUIAS_IA = {
  gemini: { nombre: "Gemini (Google)", sub: "Gratis · la principal: voces, PDF y búsquedas", ej: "AIza… o AQ.…", guia: `
    <ol><li>Entra en <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> con tu cuenta de Google.</li>
      <li>Pulsa <b>«Create API key»</b> y cópiala. Empieza por <code>AIza</code> o <code>AQ.</code></li>
      <li>Pégala aquí abajo y pulsa <b>Guardar y comprobar</b>.</li></ol>
    ${guiaDibujosGemini()}
    <p class="muted small">Gratis, con límite de usos por minuto y por día. No compartas tu clave con nadie.</p>` },
  groq: { nombre: "Groq", sub: "Gratis · tests y resúmenes", ej: "gsk_…", guia: `
    <ol><li>Entra en <a href="https://console.groq.com/keys" target="_blank" rel="noopener">console.groq.com/keys</a> con tu cuenta de Google (o tu correo).</li>
      <li>Pulsa <b>«Create API Key»</b>, ponle cualquier nombre y cópiala (solo se ve una vez). Empieza por <code>gsk_</code></li>
      <li>Pégala aquí abajo y pulsa <b>Guardar y comprobar</b>.</li></ol>
    <p class="muted small">Sin tarjeta. Menos margen que Gemini: tests en bloques de 12 preguntas y unas 300 preguntas al día. No lee PDF ni busca en internet.</p>` },
  openrouter: { nombre: "OpenRouter", sub: "Gratis · de reserva", ej: "sk-or-…", guia: `
    <ol><li>Entra en <a href="https://openrouter.ai/keys" target="_blank" rel="noopener">openrouter.ai/keys</a> con tu cuenta de Google (o tu correo).</li>
      <li>Pulsa <b>«Create API Key»</b>, ponle cualquier nombre y cópiala. Empieza por <code>sk-or-</code></li>
      <li>Pégala aquí abajo y pulsa <b>Guardar y comprobar</b>.</li></ol>
    <p class="muted small">Modelos gratuitos: unas 50 peticiones al día. No hace falta tarjeta; si te la pide, no la pongas. No lee PDF ni busca en internet.</p>` },
  anthropic: { nombre: "Claude (Anthropic)", sub: "De pago", ej: "sk-ant-…", guia: `
    <p class="small">Claude <b>no tiene opción gratis</b> para apps, y la suscripción de claude.ai (Pro o Max) <b>no incluye</b> clave: se paga aparte, por uso.</p>
    <ol><li>Entra en <a href="https://console.anthropic.com" target="_blank" rel="noopener">console.anthropic.com</a> (otra cuenta, distinta de claude.ai).</li>
      <li>En <b>Billing</b> carga saldo y pon un <b>límite de gasto</b>.</li>
      <li>En <b>API Keys</b> pulsa <b>«Create Key»</b> y cópiala. Empieza por <code>sk-ant-</code></li>
      <li>Pégala aquí abajo y pulsa <b>Guardar y comprobar</b>.</li></ol>
    <p class="muted small">Cada test o apunte gasta un poco de tu saldo. Claude no hace audios.</p>` },
};

/* Ajustes y, con modo «ia», la pantalla propia «Inteligencia artificial» (menú): las claves y su estado, aparte */
async function vistaAjustes(modo = "ajustes") {
  const esIA = modo === "ia";
  pintarNav(esIA ? "ia" : "ajustes");
  cabecera(esIA ? `<b>Inteligencia artificial</b>` : `<b>Ajustes</b>`);
  let abiertaIA = null;   // la IA cuyo panel (guía + campo de la clave) está abierto
  const pintar = (d, aviso = "") => {
    const fila = (tipo) => {
      const g = GUIAS_IA[tipo], k = d[tipo];
      // Verde suave: funciona. Rojo suave: sin cupo o falló hace poco (app/ia.py › operativas)
      const op = k ? (d.operativas || {})[tipo === "anthropic" ? "claude" : tipo] : null;
      const hora = op?.hasta ? new Date(op.hasta).toLocaleString("es-ES", { weekday: "short", hour: "2-digit", minute: "2-digit" }) : "";
      const est = !k ? `<div class="muted small">${g.sub} · sin clave</div>`
        : !op ? `<div class="muted small"><code>${esc(k.muestra)}</code></div>`
        : op.ok ? `<div class="estado-ia">${ico("check")}Operativa</div>`
        : `<div class="estado-ia">${ico("alerta")}${esc(op.motivo)}${hora ? ` · vuelve: ${esc(hora)}` : ""}</div>`;
      const abierta = abiertaIA === tipo;
      return `<div class="clave-fila ${op ? (op.ok ? "ia-ok" : "ia-mal") : ""}"><div><b>${g.nombre}</b>${est}</div>
          <span class="acciones-clave">
            ${!k ? `<button class="btn btn-sec btn-peq" data-abrir="${tipo}">${abierta ? "Cerrar" : "Añadir"}</button>`
              : `${k.origen === "app" ? `<button class="btn btn-fantasma btn-peq" data-abrir="${tipo}">${abierta ? "Cerrar" : "Cambiar"}</button>
                 <button class="btn btn-fantasma btn-peligro btn-peq" data-quitar="${tipo}">Quitar</button>` : `<span class="muted small">guardada en Windows</span>`}`}
          </span></div>
        ${abierta ? `<div class="panel-clave">
          ${k ? `<details class="guia-ia"><summary>¿Cómo se consigue la clave?</summary>${g.guia}</details>` : g.guia}
          <div class="campo-clave">
            <input id="nuevaClave" type="password" autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="Pega aquí la clave (${g.ej})">
            <button class="btn btn-fantasma icono" id="verClave" title="Mostrar u ocultar">${ico("ojo")}</button>
          </div>
          <div class="empezar" style="margin-top:10px">
            <button class="btn btn-primario" id="guardarClave">${ico("check")}Guardar y comprobar</button>
            <span class="muted small" id="estadoClave"></span>
          </div>
          <div id="resClave" role="alert" aria-live="assertive"></div>
        </div>` : ""}`;
    };
    const activa = NOMBRES_IA[d.servicio?.activa || d.proveedor];   // la que se usa de verdad (si la principal está agotada, la de reserva)
    const hayClave = ["gemini", "groq", "openrouter", "anthropic"].some((t) => d[t]);
    const variasTexto = d.gemini && (d.groq || d.openrouter);
    const ASP = { clasico: "Clásico", colorido: "Colorido", vivo: "Muy visible" };
    const conexion = plegable("pl-conexion", "rayo", "Comprobar conexión", "Si algo no conecta", `
        <p class="muted small">Mira a qué servicios llega ${AQUI} y qué hacer. No se envía ningún dato tuyo.</p>
        <div class="empezar" style="margin-top:10px">
          <button class="btn btn-sec" id="btnConexion">${ico("buscar")}Comprobar conexión</button>
          <span class="muted small" id="estadoConexion"></span>
        </div>
        <div id="resConexion"></div>`);
    if (esIA) {
      $("#vista").innerHTML = `
      <div class="saludo"><h1>Inteligencia artificial</h1>
        <p>SimulaOpo usa la IA que tú pongas (gratis o de pago) para preparar el temario, los apuntes y los tests.
          <span class="chip ${activa ? "verde" : "ambar"}">${activa ? "Activa: " + esc(activa) : "Sin configurar"}</span></p></div>
      <section class="tarjeta pad seccion" id="pl-ia">
        ${aviso}
        <div class="claves">${["gemini", "groq", "openrouter", "anthropic"].map(fila).join("")}</div>
        ${variasTexto ? `<label class="ahorro-ia"><input type="checkbox" id="ahorroGemini" ${d.ahorrar_gemini !== false ? "checked" : ""}>
          <span><b>Guardar Gemini para lo que solo hace ella</b> ${ayudaIco(`Gemini se reserva para lo que solo hace ella: voces, PDF y búsquedas. Los tests y resúmenes
          van primero con Groq u OpenRouter. Desmárcalo para que Gemini lo haga todo primero (tests más completos, pero gasta su cupo).`, "Guardar Gemini")}</span></label>` : ""}
        <p class="muted small" style="margin-top:10px">Las claves se guardan solo en ${AQUI}. Las IA son servicios de otras empresas: el autor no responde
          de sus cortes, límites o costes (<a href="#/licencia">Condiciones de uso, punto 10</a>).</p>
      </section>
      ${conexion}`;
    } else {
    $("#vista").innerHTML = `
      <div class="saludo"><h1>Ajustes</h1><p>Pulsa un apartado para verlo.</p></div>
      <a class="tarjeta seccion enlace-seccion" href="#/ia">${ico("llave")}<span><b>Inteligencia artificial</b>
        <span class="muted small">Tus claves y si funcionan</span></span>
        <span class="chip ${activa ? "verde" : "ambar"}">${activa ? "Activa: " + esc(activa) : "Sin configurar"}</span>${ico("flecha")}</a>
      ${plegable("pl-aspecto", "ojo", "Aspecto", resumenAspecto(), `
        <div class="opciones-aspecto">
          <button type="button" class="op-aspecto ${ASPECTO.aspecto === "clasico" ? "sel" : ""}" data-aspecto="clasico">
            <span class="muestra clasico"><i></i><i></i><i></i></span><b>Clásico</b><span class="small muted">Sobrio, el de siempre</span></button>
          <button type="button" class="op-aspecto ${ASPECTO.aspecto === "colorido" ? "sel" : ""}" data-aspecto="colorido">
            <span class="muestra colorido"><i></i><i></i><i></i></span><b>Colorido</b><span class="small muted">Cada oposición con su color</span></button>
          <button type="button" class="op-aspecto ${ASPECTO.aspecto === "vivo" ? "sel" : ""}" data-aspecto="vivo">
            <span class="muestra vivo"><i></i><i></i><i></i><i></i></span><b>Muy visible</b><span class="small muted">Botones grandes y de colores</span></button>
        </div>
        <div class="tam-letra"><b>Tamaño de la letra</b>
          <div class="seg-letra" role="radiogroup" aria-label="Tamaño de la letra">${Object.entries(LETRAS).map(([k, t], i) =>
            `<button type="button" class="${ASPECTO.letra === k ? "sel" : ""}" data-letra="${k}" role="radio" aria-checked="${ASPECTO.letra === k}">
              <span class="aa" style="font-size:${[1, 1.2, 1.4][i]}em">Aa</span>${t}</button>`).join("")}</div>
          <span class="small muted">Agranda toda la app (textos y botones). Útil en tablets y móviles.</span></div>`)}
      <div id="modoAudio"></div>
      ${conexion}
      <section class="tarjeta seccion fila-act" id="actualizaciones"></section>
      <div id="registro"></div>`;
    }
    vigilarPlegables();
    if (!esIA) {
      pintarActualizacion();
      pintarRegistro();
      pintarModoAudio();
    }
    $("#btnConexion").onclick = comprobarConexion;
    document.querySelectorAll("[data-aspecto]").forEach((b) => (b.onclick = async () => {
      try {
        await guardarAspecto({ aspecto: b.dataset.aspecto });
        document.querySelectorAll("[data-aspecto]").forEach((x) => x.classList.toggle("sel", x === b));
        $("#pl-aspecto summary .res").textContent = resumenAspecto();
        oposicionActiva().then(ponerColorOp).catch(() => {});
      } catch (e) { alert(e.message); }
    }));
    document.querySelectorAll("[data-letra]").forEach((b) => (b.onclick = async () => {
      try {
        await guardarAspecto({ letra: b.dataset.letra });
        document.querySelectorAll("[data-letra]").forEach((x) => { x.classList.toggle("sel", x === b); x.setAttribute("aria-checked", x === b); });
        $("#pl-aspecto summary .res").textContent = resumenAspecto();
      } catch (e) { alert(e.message); }
    }));
    $("#ahorroGemini") && ($("#ahorroGemini").onchange = async (e) => {
      try { await api("/api/ajustes/ahorro", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ahorrar: e.target.checked }) }); estadoIA(); }
      catch (err) { e.target.checked = !e.target.checked; alert(err.message); }
    });
    document.querySelectorAll("[data-abrir]").forEach((b) => (b.onclick = () => {
      abiertaIA = abiertaIA === b.dataset.abrir ? null : b.dataset.abrir;
      PLEG_ABIERTOS.add("pl-ia");
      pintar(d);
      $("#nuevaClave")?.focus();
    }));
    if ($("#guardarClave")) {
      $("#verClave").onclick = () => { const i = $("#nuevaClave"); i.type = i.type === "password" ? "text" : "password"; };
      $("#nuevaClave").addEventListener("keydown", (e) => e.key === "Enter" && $("#guardarClave").click());
      $("#guardarClave").onclick = async () => {
        const clave = $("#nuevaClave").value.trim();
        if (!clave) { $("#estadoClave").textContent = "Pega primero la clave."; return; }
        $("#guardarClave").disabled = true;
        $("#estadoClave").textContent = "Comprobando la clave…";
        /* Si el servicio tarda, que se vea que sigue trabajando; a los 2,5 minutos se corta (el servidor ya lo hace antes) */
        const espera = setTimeout(() => ($("#estadoClave").textContent = "Comprobando la clave… está tardando; puede llevar hasta dos minutos."), 15000);
        const corte = new AbortController();
        const tope = setTimeout(() => corte.abort(), 150000);
        try {
          const r = await api("/api/ajustes/clave", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ clave }), signal: corte.signal })
            .catch((e) => { throw corte.signal.aborted ? new Error("El servicio de la IA no ha respondido a tiempo. Comprueba la conexión a internet y vuelve a intentarlo.") : e; });
          abiertaIA = null;
          PLEG_ABIERTOS.add("pl-ia");
          pintar(r, `<div class="aviso info aviso-clave">${ico("check")}<div><b>Clave comprobada y guardada.</b><br>Ya puedes usar la IA con ${esc(NOMBRES_IA[r.proveedor])}.</div></div>`);
          $("#pl-ia").scrollIntoView({ behavior: "smooth", block: "start" });
          estadoIA();
        } catch (e) {
          /* El motivo, justo debajo del botón y a la vista; la clave se queda puesta */
          $("#guardarClave").disabled = false;
          $("#estadoClave").textContent = "";
          const res = $("#resClave");
          res.innerHTML = `<div class="aviso error aviso-clave">${ico("alerta")}<div><b>No se ha guardado la clave.</b><br>${esc(e.message)}</div></div>`;
          res.scrollIntoView({ behavior: "smooth", block: "center" });
        } finally {
          clearTimeout(espera); clearTimeout(tope);
        }
      };
    }
    document.querySelectorAll("[data-quitar]").forEach((b) => (b.onclick = async () => {
      if (!confirm(`¿Quitar la clave de ${GUIAS_IA[b.dataset.quitar].nombre}?`)) return;
      const r = await api("/api/ajustes/clave/" + b.dataset.quitar, { method: "DELETE" });
      PLEG_ABIERTOS.add("pl-ia");
      pintar(r); estadoIA();
    }));
  };
  pintar(await api("/api/ajustes"));
}

/* ----- Actualizaciones (GitHub Releases, como la app ALDEA) ----- */
let infoAct = null;

async function comprobarActualizacion(forzar = false) {
  try { infoAct = await api("/api/actualizacion" + (forzar ? "?forzar=1" : "")); } catch { return; }
  const b = $("#barraAct"), n = infoAct.nueva;
  b.classList.toggle("hidden", !n);
  document.documentElement.classList.toggle("hay-act", !!n);   // aspecto Colorido: aviso en Ajustes
  if (n) b.innerHTML = `${ico("rayo")}<span>Hay una versión nueva: <b>${esc(n.version)}</b>${infoAct.puede_instalar ? "" : " · actualízala desde el PC"}</span><b class="ver">Ver novedades</b>`;
  pintarVersionMenu();
}

/* Pie del menú: tu versión y «Buscar» a mano (un toque). Con versión nueva, lleva a instalarla. */
function pintarVersionMenu(txt) {
  const v = $("#verApp");
  if (!v || !infoAct || window.DEMO) return;   // la demostración no se actualiza
  const n = infoAct.nueva;
  v.classList.toggle("nueva", !!n);
  v.innerHTML = n ? `${ico("rayo")}<span class="dos-lineas"><b>Hay una versión nueva: ${esc(n.version)}</b><small>Toca para ver qué trae e instalarla</small></span><span class="flecha">›</span>`
    : `${ico("check")}<span class="dos-lineas"><b>App al día · versión ${esc(infoAct.version || "")}</b><small>${txt || "Toca para mirar si hay otra más nueva"}</small></span>`;
  v.onclick = async () => {
    if (infoAct?.nueva) { cerrarMenuSinHistoria(); location.hash = "#/actualizar"; return; }
    v.disabled = true; v.querySelector("small").textContent = "Mirando si hay otra más nueva…";
    await comprobarActualizacion(true);
    v.disabled = false;
    if (!infoAct?.nueva) pintarVersionMenu(/Google Play/.test(infoAct?.error || "") ? "Las versiones nuevas llegan por Google Play" : infoAct?.error ? "No se pudo mirar (¿sin conexión?). Toca para reintentar" : "Mirado ahora: no hay otra más nueva");
  };
}

/* ----- Aviso de acceso: vence pronto (fecha de pago del autor) o aviso de privacidad nuevo ----- */
async function avisoAcceso() {
  let d;
  try { d = await api("/api/licencia"); } catch { return; }
  const b = $("#barraAcceso");
  if (!b || d.estado !== "activa") return;
  const quedan = d.pagado_hasta ? Math.ceil((d.pagado_hasta - Date.now()) / 86400000) : null;
  if (quedan !== null && quedan <= 7) {
    const dia = new Date(d.pagado_hasta).toLocaleDateString("es-ES", { day: "numeric", month: "long" });
    b.innerHTML = `${ico("alerta")}<span>Tu acceso vence el <b>${dia}</b> (${quedan <= 1 ? "mañana o hoy" : `en ${quedan} días`}). Para renovarlo, escribe al autor.</span><b class="ver">Escribirle</b>`;
    b.href = "#/mensajes"; b.onclick = null;
  } else if (d.privacidad_aceptada !== d.privacidad) {
    const ia = d.privacidad_aceptada < "3" ? "qué IA tienes puesta y si funciona (nunca tu clave ni lo que le pides) y, " : "";
    const antes = d.privacidad_aceptada < "4" ? ` También se envía ${ia}solo si tú lo decides al terminar una oposición, si aprobaste y tu valoración del 0 al 10 (nunca qué oposición ni tus notas).` : "";
    b.innerHTML = `${ico("info")}<span>Aviso de privacidad actualizado: el servidor del autor ya no usa tu nombre ni tu correo; eres solo un <b>número de usuario</b>. Los mensajes con el autor van ahora dentro de la app.${antes}</span><b class="ver">Entendido</b>`;
    b.onclick = () => { api("/api/licencia/privacidad", { method: "POST" }).catch(() => {}); b.classList.add("hidden"); };
  } else return;
  b.classList.remove("hidden");
}

/* Actualizaciones: una sola línea siempre a la vista. Verde suave: al día. Rojo suave: hay una versión nueva
   (con «Actualizar ahora»; las novedades, plegadas). */
async function pintarActualizacion(mensaje = "") {
  const caja = $("#actualizaciones");
  if (!caja) return;
  if (!infoAct) await comprobarActualizacion();
  const d = infoAct || {};
  const n = d.nueva;
  caja.classList.toggle("act-nueva", !!n);
  caja.classList.toggle("act-ok", !n && !d.error);
  caja.innerHTML = `
    <div class="linea-act">
      ${ico("rayo")}<div class="txt-act"><b>Actualizaciones</b>
        <span class="small">${n ? `Hay una versión nueva: <b>${esc(n.version)}</b> (tienes la ${esc(d.version || "?")})`
          : d.error ? `Versión ${esc(d.version || "?")} · sin comprobar` : `Versión ${esc(d.version || "?")} · estás al día`}</span></div>
      <span class="botones-act">
        ${n && d.puede_instalar ? `<button class="btn btn-primario btn-peq" id="btnActualizar">${ico("rayo")}Actualizar ahora</button>` : ""}
        <button class="btn btn-sec btn-peq" id="btnBuscarAct">Buscar actualizaciones</button>
      </span>
    </div>
    <span class="muted small" id="estadoAct"></span>
    ${n && !d.puede_instalar ? `<p class="muted small" style="margin:8px 0 0">Para actualizar, abre la app en el PC donde está instalada y pulsa «Actualizar ahora». El móvil se actualiza solo después.</p>` : ""}
    ${n ? `<details class="guia-ia" style="margin-top:8px"><summary>Novedades de la ${esc(n.version)}</summary>
      <div class="novedades">${esc(n.novedades || "Mejoras y correcciones.").replace(/\n/g, "<br>")}</div>
      <p class="muted small">Al actualizar no se pierde nada: tus convocatorias, tests, apuntes y claves se quedan como están.${ANDROID ? " Android te pedirá confirmarlo." : ""}</p></details>` : ""}
    ${mensaje}`;
  $("#btnBuscarAct").onclick = async () => {
    $("#estadoAct").textContent = "Buscando…";
    await comprobarActualizacion(true);
    pintarActualizacion(infoAct?.nueva ? "" : infoAct?.error
      ? `<div class="aviso error" style="margin-top:10px">${ico("alerta")}<div>${esc(infoAct.error)}</div></div>`
      : `<div class="aviso info" style="margin-top:10px">${ico("check")}<div>Tienes la última versión.</div></div>`);
  };
  $("#btnActualizar") && ($("#btnActualizar").onclick = instalarActualizacion);
}

/* Tu registro: plegado. Dentro, también plegados, qué datos tiene el autor y borrar mis datos */
async function pintarRegistro() {
  const caja = $("#registro");
  if (!caja) return;
  let d;
  try { d = await api("/api/licencia"); } catch { return; }
  const fecha = (ms) => new Date(ms).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
  const caduca = d.caduca ? fecha(d.caduca) : "";
  caja.innerHTML = plegable("pl-registro", "llave", "Tu registro",
    `<span class="chip ${d.estado === "activa" ? "verde" : "ambar"}">${d.estado === "activa" ? "Activada" : esc(d.estado)}</span>`, `
    <p style="margin:0">${d.numero ? `<b>Usuario nº ${Number(d.numero)}</b> · ` : ""}código <b class="codigo-reg">${esc(d.codigo)}</b>
      <button class="btn btn-fantasma btn-peq" id="copiarCodigo">Copiar</button></p>
    <p class="muted small" style="margin:4px 0 0">Apúntalos: sirven para pedir que se borre tu registro si un día ya no tienes la app.</p>
    ${d.pagado_hasta ? `<p style="margin:6px 0 0">Acceso hasta el <b>${fecha(d.pagado_hasta)}</b>. Para renovarlo, <a href="#/mensajes">escribe al autor</a>.</p>` : ""}
    <p class="muted small" style="margin:4px 0 0">${caduca ? `Se renueva sola cada 15 minutos mientras tengas acceso e internet. Sin conectarse, funciona hasta el ${caduca}.` : ""}${d.error ? ` Última comprobación: ${esc(d.error)}` : ""}</p>
    <details class="guia-ia" style="margin-top:10px"><summary>¿Qué datos tiene el autor de mí?</summary>
      <p class="small">Nombre y correo ya no se piden. Solo tu número de usuario, el identificador al azar de esta instalación, la versión de la app (de PC o de Android), la fecha de último uso, cuántas oposiciones y tests
        tienes (solo las cifras), qué IA tienes puesta y si funciona (nunca tu clave), dos códigos cifrados de ${AQUI} que impiden copiar la licencia a otro equipo o saltarse un acceso retirado (no dicen cuál es), los mensajes que os escribáis y si los has visto
        y, solo si tú pulsas «Enviar al autor» al terminar una oposición, si aprobaste y tu valoración del 0 al 10 con tu comentario.
        Qué oposiciones, tus tests, notas, tiempo de estudio y tus claves de la IA no salen de ${AQUI}.</p>
      <p class="small"><a href="${PRIVACIDAD_WEB}" target="_blank" rel="noopener"><b>Política de privacidad completa ↗</b></a></p></details>
    <details class="guia-ia"><summary>Borrar mis datos</summary>
      <p class="small">Se borra tu registro del servidor del autor, con los mensajes que os hayáis escrito, y la app deja de funcionar en ${AQUI} hasta que vuelvas a pedir acceso. Si el autor te lo había retirado o tenías una fecha de fin, se guardan dos años solo el código de ${AQUI}, tu número y ese dato.</p>
      <div class="empezar">
        <button class="btn btn-fantasma btn-peligro" id="borrarRegistro">Borrar mis datos</button>
        <span class="muted small" id="estadoRegistro"></span>
      </div></details>`);
  vigilarPlegables(caja);
  $("#copiarCodigo").onclick = async () => {
    const t = `SimulaOpo · usuario nº ${d.numero || "?"} · código ${d.codigo}`;
    try { await copiarTexto(t); $("#copiarCodigo").textContent = "Copiado"; } catch (e) { $("#estadoRegistro").textContent = e.message; }
  };
  $("#borrarRegistro").onclick = async () => {
    if (!confirm(`Se borrarán tu registro y los mensajes con el autor de su servidor, y la app dejará de funcionar en ${AQUI} hasta que vuelvas a pedir acceso. ¿Continuar?`)) return;
    $("#borrarRegistro").disabled = true;
    try { await api("/api/licencia", { method: "DELETE" }); location.href = "/activar"; }
    catch (e) { $("#borrarRegistro").disabled = false; $("#estadoRegistro").textContent = e.message; }
  };
}

async function instalarActualizacion() {
  const nueva = infoAct.nueva.version;
  $("#btnActualizar").disabled = true; $("#btnBuscarAct").disabled = true;
  document.querySelectorAll("#actualizaciones .aviso").forEach((a) => a.remove());   // el error del intento anterior ya no vale
  $("#estadoAct").textContent = "Descargando y comprobando…";
  try {
    await api("/api/actualizacion", { method: "POST" });
  } catch (e) {
    pintarActualizacion(`<div class="aviso error" style="margin-top:12px">${ico("alerta")}<div>${esc(e.message)}</div></div>`);
    return;
  }
  if (ANDROID) return seguirDescargaAndroid();
  $("#estadoAct").textContent = "Instalada. Reiniciando la app…";
  const inicio = Date.now();
  await new Promise((r) => setTimeout(r, 3000));
  while (Date.now() - inicio < 180000) {   // con librerías nuevas puede tardar algo más
    try {
      const v = await (await fetch("/api/version", { cache: "no-store" })).json();
      if (v.version === nueva) { location.reload(); return; }
    } catch { /* aún arrancando */ }
    await new Promise((r) => setTimeout(r, 1500));
  }
  $("#estadoAct").textContent = "La app tarda en volver. Ciérrala y ábrela con el icono del escritorio.";
}

/* Android: el servidor del móvil descarga el APK y comprueba huella y firma; luego Android pide confirmar */
async function seguirDescargaAndroid() {
  const mb = (n) => (n / 1048576).toLocaleString("es-ES", { maximumFractionDigits: 1 });
  for (;;) {
    let e;
    try { e = await api("/api/actualizacion/estado"); } catch { e = { fase: "error", error: "Se perdió la conexión con la app." }; }
    const txt = $("#estadoAct");
    if (!txt) return;   // se salió de Ajustes: la descarga sigue y Android pedirá confirmar al terminar
    if (e.fase === "descargando") txt.textContent = e.total ? `Descargando… ${mb(e.hecho)} de ${mb(e.total)} MB (${Math.floor(100 * e.hecho / e.total)} %)` : `Descargando… ${mb(e.hecho)} MB`;
    else if (e.fase === "comprobando") txt.textContent = "Comprobando que la versión es del autor…";
    else if (e.fase === "instalando") { txt.textContent = "Listo: confirma la instalación en la pantalla de Android."; $("#btnBuscarAct").disabled = false; $("#btnActualizar") && ($("#btnActualizar").disabled = false); return; }
    else if (e.fase === "error") { pintarActualizacion(`<div class="aviso error" style="margin-top:12px">${ico("alerta")}<div>${esc(e.error)}</div></div>`); return; }
    await new Promise((r) => setTimeout(r, 700));
  }
}

window.addEventListener("scroll", () => $("#cabecera").classList.toggle("con-borde", window.scrollY > 4), { passive: true });
window.addEventListener("hashchange", enrutar);
/* Móvil: mientras se escribe, la barra de pestañas se esconde (si no, sube pegada encima del teclado) */
const ES_CAMPO = "textarea, input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=range])";
document.addEventListener("focusin", (e) => e.target.matches?.(ES_CAMPO) && document.body.classList.add("escribiendo"));
document.addEventListener("focusout", () => document.body.classList.remove("escribiendo"));
/* El teclado se puede cerrar con «Atrás» sin salir del campo (no hay focusout): se nota en que la pantalla recupera su alto */
if (window.visualViewport) {
  const vv = window.visualViewport, altoVista = () => vv.height * vv.scale;
  let ancho = innerWidth, entero = altoVista(), teclado = false;
  vv.addEventListener("resize", () => {
    const h = altoVista();
    if (innerWidth !== ancho) { ancho = innerWidth; entero = h; return; }   // se ha girado el aparato
    entero = Math.max(entero, h);
    if (entero - h > 120) {
      teclado = true;
      if (document.activeElement?.matches?.(ES_CAMPO)) document.body.classList.add("escribiendo");   // tocar otra vez el mismo campo
    } else if (teclado) { teclado = false; document.body.classList.remove("escribiendo"); }
  });
}
pintarVentana();
cargarAspecto().finally(enrutar);
if (AUDIO_MOVIL) barraAudio();   // si suena un tema (p. ej. puesto desde el coche), la barra sale al abrir la app
comprobarActualizacion();
// Con la app abierta, vuelve a mirar cada hora y al volver a ella (en el móvil los temporizadores se paran en segundo
// plano). Es una llamada local: el servidor consulta GitHub como mucho cada hora (app/actualizar.py › CADA).
let _ultimaAct = Date.now();
const mirarAct = () => { if (Date.now() - _ultimaAct >= 3600000) { _ultimaAct = Date.now(); comprobarActualizacion(); } };
setInterval(mirarAct, 600000);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") mirarAct(); });
avisoAcceso();
/* ¿Ha escrito el autor? Al abrir y, con la app a la vista, cada 5 minutos (en Inicio sale además la tarjeta con el mensaje) */
mensajesAutor();
setInterval(() => { if (document.visibilityState === "visible" && location.hash !== "#/mensajes") mensajesAutor(); }, 300000);
if (!ANDROID) prepararMovil();   // en el APK no hay Wi-Fi/Tailscale
vigilarAnalisis();   // si se estaban analizando unas bases (o acabaron mientras no mirabas), la barra sale arriba
