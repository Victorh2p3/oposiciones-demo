/* ===== Aspecto de la interfaz: «Clásico» (el de siempre), «Colorido» (static/colorido.css, todo bajo html.colorido) o
   «Muy visible» (static/vivo.css: el Colorido y además html.vivo, con botones de colores y más grandes).
   Se guarda en la app (/api/aspecto → datos/aspecto.json, igual en el PC y en el móvil) y, para que no parpadee al abrir,
   también en localStorage. Cada oposición tiene su color (el servidor da a cada una nueva el primer color libre).
   © VicH. · autor y propietario. Todos los derechos reservados. */

const COLORES_OP = [
  { nombre: "Azul", c: "#2f6fed" }, { nombre: "Violeta", c: "#8b5cf6" }, { nombre: "Verde", c: "#10b981" },
  { nombre: "Naranja", c: "#f97316" }, { nombre: "Rosa", c: "#ec4899" }, { nombre: "Turquesa", c: "#06b6d4" },
  { nombre: "Rojo", c: "#ef4444" }, { nombre: "Ámbar", c: "#eab308" },
];

// Tamaño de la letra: agranda toda la app (var CSS --letra en app.css; se multiplica con el «Muy visible»)
const LETRAS = { normal: "Normal", grande: "Grande", muy_grande: "Muy grande" };
const NOMBRES_ASPECTO = { clasico: "Clásico", colorido: "Colorido", vivo: "Muy visible" };

let ASPECTO = { aspecto: "clasico", letra: "normal", colores: {} };
try {
  ASPECTO = { aspecto: localStorage.getItem("aspecto") || "clasico", letra: localStorage.getItem("letra") || "normal",
              colores: JSON.parse(localStorage.getItem("coloresOp") || "{}") };
} catch { /* sin localStorage: se queda el clásico hasta leer la app */ }
function clasesAspecto() {
  const h = document.documentElement;
  h.classList.toggle("colorido", ASPECTO.aspecto === "colorido" || ASPECTO.aspecto === "vivo");
  h.classList.toggle("vivo", ASPECTO.aspecto === "vivo");
  h.classList.toggle("letra-grande", ASPECTO.letra === "grande");
  h.classList.toggle("letra-muy-grande", ASPECTO.letra === "muy_grande");
}
function resumenAspecto() {
  return (NOMBRES_ASPECTO[ASPECTO.aspecto] || "Clásico") + (ASPECTO.letra !== "normal" ? " · letra " + LETRAS[ASPECTO.letra].toLowerCase() : "");
}
clasesAspecto();

function indiceOp(id) {
  const i = ASPECTO.colores[id];
  return Number.isInteger(i) && i >= 0 && i < COLORES_OP.length ? i : 0;
}
function colorOp(id) { return COLORES_OP[indiceOp(id)].c; }

/* El color de la oposición en pantalla (--op): la de la ficha que se ve o, si no, la que se está preparando */
function ponerColorOp(id) {
  if (id) document.documentElement.style.setProperty("--op", colorOp(id));
  else document.documentElement.style.removeProperty("--op");
}

function aplicarAspecto(d) {
  ASPECTO = { aspecto: ["colorido", "vivo"].includes(d.aspecto) ? d.aspecto : "clasico",
              letra: LETRAS[d.letra] ? d.letra : "normal", colores: d.colores || {} };
  try {
    localStorage.setItem("aspecto", ASPECTO.aspecto); localStorage.setItem("letra", ASPECTO.letra);
    localStorage.setItem("coloresOp", JSON.stringify(ASPECTO.colores));
  } catch { /* da igual */ }
  clasesAspecto();
}

async function cargarAspecto() {
  try {
    const r = await fetch("/api/aspecto", { cache: "no-store" });
    if (r.ok) aplicarAspecto(await r.json());
  } catch { /* se queda el guardado */ }
}

async function guardarAspecto(cambio) {
  const r = await fetch("/api/aspecto", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cambio) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.detail || `Error ${r.status}`);
  aplicarAspecto(d);
}

/* Selector de color de una oposición (solo se ve en el aspecto Colorido) */
function selectorColorOp(id) {
  return `<div class="colores-op" role="radiogroup" aria-label="Color de esta oposición"><span class="small muted">Su color:</span>
    ${COLORES_OP.map((x, i) => `<button type="button" class="punto-op ${i === indiceOp(id) ? "sel" : ""}" data-color-op="${i}"
      style="--c:${x.c}" title="${x.nombre}" aria-label="${x.nombre}" role="radio" aria-checked="${i === indiceOp(id)}"></button>`).join("")}</div>`;
}

function activarSelectorColorOp(id, alCambiar) {
  document.querySelectorAll("[data-color-op]").forEach((b) => (b.onclick = async () => {
    try {
      await guardarAspecto({ convocatoria: id, color: Number(b.dataset.colorOp) });
      ponerColorOp(id);
      document.querySelectorAll("[data-color-op]").forEach((x) => { const s = x === b; x.classList.toggle("sel", s); x.setAttribute("aria-checked", s); });
      alCambiar && alCambiar();
    } catch (e) { alert(e.message); }
  }));
}
