"use strict";
/* © VicH. · autor y propietario. Todos los derechos reservados. */
/* ===== Progreso: nota estimada, cobertura, evolución, puntos débiles, plan y «¿estoy preparado?» =====
   Usa utilidades de app.js ($, esc, ico, api, pintarNav, cabecera) y de practica.js (num, fecha, MODOS). */

const NIVELES = {
  listo: { color: "var(--ok)", fondo: "var(--ok-soft)", icono: "trofeo" },
  cerca: { color: "var(--warn)", fondo: "var(--warn-soft)", icono: "grafico" },
  falta: { color: "var(--danger)", fondo: "var(--danger-soft)", icono: "alerta" },
  sin_datos: { color: "var(--primary)", fondo: "var(--primary-soft)", icono: "info" },
};
const colorNota = (n) => (n == null ? "var(--faint)" : n >= 7 ? "var(--ok)" : n >= 5 ? "var(--warn)" : "var(--danger)");
const horas = (s) => (s < 3600 ? `${Math.round(s / 60)} min` : `${num(s / 3600, 1)} h`);

async function vistaProgreso() {
  pintarNav("progreso");
  cabecera(`<b>Progreso</b>`);
  const lista = await api("/api/convocatorias");
  if (!lista.length) {
    $("#vista").innerHTML = `<div class="saludo"><h1>Progreso</h1></div>
      <div class="tarjeta vacio seccion"><div class="ico">${ico("archivo")}</div>
      <b>Primero necesitas una convocatoria</b>Sube las bases en <a href="#/">Inicio</a>.</div>`;
    return;
  }
  let convId = await oposicionActiva();
  if (!lista.some((c) => c.id === convId)) convId = lista[0].id;
  const p = await api(`/api/convocatorias/${encodeURIComponent(convId)}/progreso`);
  const conv = lista.find((c) => c.id === convId);
  const v = p.veredicto, nv = NIVELES[v.nivel];

  const tendencia = p.nota_actual != null && p.nota_anterior != null ? p.nota_actual - p.nota_anterior : null;
  const flecha = tendencia == null ? "" : Math.abs(tendencia) < 0.1 ? `<span class="tend">= igual</span>`
    : `<span class="tend ${tendencia > 0 ? "sube" : "baja"}">${tendencia > 0 ? "▲" : "▼"} ${num(Math.abs(tendencia), 1)}</span>`;

  $("#vista").innerHTML = `
    <div class="saludo"><h1>Progreso</h1></div>
    ${barraActiva(conv, lista)}

    <section class="tarjeta veredicto" style="--c:${nv.color};--f:${nv.fondo}">
      <div class="nota-anillo" style="--p:${(p.nota_actual || 0) * 10};--c:${colorNota(p.nota_actual)}">
        <div><b>${p.nota_actual == null ? "—" : num(p.nota_actual, 1)}</b><span>nota estimada</span></div></div>
      <div>
        <div class="pregunta-clave">¿Estoy preparado?</div>
        <h1>${ico(nv.icono)}${esc(v.titulo)}</h1>
        <p>${esc(v.texto)}</p>
        <p class="muted small">Nota de tus últimos ${p.reglas.recientes} tests con la penalización de las bases (−${esc(p.penalizacion)} por fallo). Para aprobar hace falta un 5; conviene llegar al examen con más de un 7.</p>
      </div>
    </section>

    <div class="kpis">
      <div class="tarjeta kpi" style="--k:${colorNota(p.nota_actual)}"><span class="k-ico">${ico("trofeo")}</span><div class="v">${p.nota_actual == null ? "—" : num(p.nota_actual, 1)} ${flecha}</div><div class="l">Nota reciente</div></div>
      <div class="tarjeta kpi" style="--k:var(--primary)"><span class="k-ico">${ico("libro")}</span><div class="v">${p.temas_practicados}<small>/${p.temas_total}</small></div><div class="l">Temas practicados (${p.cobertura} %)</div>
        <div class="k-pista"><i style="width:${p.cobertura}%"></i></div></div>
      <div class="tarjeta kpi" style="--k:#8b6cf0"><span class="k-ico">${ico("diana")}</span><div class="v">${p.preguntas}</div><div class="l">Preguntas respondidas · ${p.tests} tests</div></div>
      <div class="tarjeta kpi" style="--k:#2a9db0"><span class="k-ico">${ico("reloj")}</span><div class="v">${p.segundos ? horas(p.segundos) : "—"}</div><div class="l">Tiempo practicando</div></div>
    </div>

    <section class="seccion" id="constancia"></section>

    ${p.plan.length ? `
    <section class="seccion" data-abierto>
      <div class="titulo"><h2 class="h-ico" style="--h:var(--primary)">${ico("rayo")}Plan de repaso</h2><span class="chip azul">${p.plan.length} ${p.plan.length === 1 ? "tema" : "temas"}</span></div>
      <div class="tarjeta plan">
        <ol>${p.plan.map((n) => {
          const t = p.temas.find((x) => x.numero === n);
          const motivo = t.total >= p.reglas.min_por_tema ? `nota ${num(t.nota, 1)} — repasar` : "sin practicar todavía";
          return `<li><span class="n" style="--c:${t.total >= p.reglas.min_por_tema ? colorNota(t.nota) : "var(--faint)"}">${n}</span><div><b>${esc(t.titulo)}</b><span class="muted small">${motivo}</span></div></li>`;
        }).join("")}</ol>
        <div class="fin"><button class="btn btn-primario" id="practicarPlan">${ico("diana")}Practicar estos temas</button></div>
      </div>
    </section>` : ""}

    <section class="seccion">
      <div class="titulo"><h2 class="h-ico" style="--h:#8b6cf0">${ico("grafico")}Evolución</h2><span class="muted">${p.evolucion.length ? `últimos ${p.evolucion.length} tests` : ""}</span></div>
      ${p.evolucion.length ? `
      <div class="tarjeta evolucion">
        <div class="grafica" role="img" aria-label="Notas de los últimos tests">
          <div class="linea5"><span>5</span></div>
          ${p.evolucion.map((e) => `<a href="#/practicar/${esc(e.test)}" class="col" title="${esc(MODOS[e.modo]?.nombre || e.modo)} · ${fecha(e.fecha)} · ${num(e.nota, 2)}">
            <i style="height:${Math.max(2, e.nota * 10)}%;background:${colorNota(e.nota)}"></i></a>`).join("")}
        </div>
        <div class="muted small">Cada barra es un test (pulsa para revisarlo). La línea marca el 5.${p.ultimo_simulacro ? ` Último simulacro: <b>${num(p.ultimo_simulacro.nota, 2)}</b> (${fecha(p.ultimo_simulacro.fecha)}).` : " Aún no has hecho ningún simulacro completo."}</div>
      </div>` : `<div class="tarjeta vacio"><b>Aún no has hecho ningún test</b>Empieza en <a href="#/practicar">Practicar</a>.</div>`}
    </section>

    ${p.debiles.length ? `
    <section class="seccion">
      <div class="titulo"><h2 class="h-ico" style="--h:var(--danger)">${ico("alerta")}Puntos débiles</h2><span class="chip rojo">${p.debiles.length} ${p.debiles.length === 1 ? "tema" : "temas"} por debajo de 5</span></div>
      <div class="tarjeta barras-tema">${p.debiles.map(barraProgreso).join("")}</div>
    </section>` : ""}

    <section class="seccion">
      <div class="titulo"><h2 class="h-ico" style="--h:var(--ok)">${ico("lista")}Todos los temas</h2>${resumenNotas(p.temas)}</div>
      <div class="mapa-temas">${p.temas.map((t) => `
        <div class="celda" style="--c:${colorNota(t.nota)}" title="Tema ${t.numero}: ${esc(t.titulo)}${t.total ? ` · ${t.aciertos} aciertos, ${t.fallos} fallos, ${t.blancos} en blanco` : " · sin practicar"}">
          <b>${t.numero}</b><span>${t.nota == null ? "—" : num(t.nota, 1)}</span></div>`).join("")}</div>
      <p class="muted small" style="margin-top:8px"><span style="color:var(--ok)">●</span> 7 o más ·
        <span style="color:var(--warn)">●</span> entre 5 y 7 · <span style="color:var(--danger)">●</span> menos de 5 · — sin practicar</p>
    </section>

    ${p.temas.some((t) => t.nivel) ? `
    <section class="seccion">
      <div class="titulo"><h2 class="h-ico" style="--h:var(--warn)">${ico("trofeo")}Nivel por tema</h2><span class="muted">sube al acertar el 75 %</span></div>
      <div class="tarjeta lista-niveles">${p.temas.map((t) => {
        const n = t.nivel || { nivel: "normal", nombre: "Normal", texto: "Sin practicar", practicado: false };
        return `<div class="fila-nivel">
          <b>Tema ${t.numero}</b>
          <div><div class="muted small recorte">${esc(t.titulo)}</div>
            <div class="small">${esc(n.texto)}</div>
            ${n.porcentaje != null ? `<div class="pista"><i style="width:${n.porcentaje}%;background:${n.porcentaje >= 75 ? "var(--ok)" : n.porcentaje >= 50 ? "var(--warn)" : "var(--danger)"}"></i></div>` : ""}</div>
          <span class="chip-nivel ${n.practicado ? n.nivel : "sin"}">${n.practicado ? esc(n.nombre) : "—"}</span></div>`;
      }).join("")}</div>
      <p class="muted small" style="margin-top:8px">Cuenta tus últimas 20 respuestas del nivel en el que está cada tema (hacen falta al menos 10).
        Con la dificultad <b>Automática</b>, los tests de cada tema se hacen en su nivel; si en el nivel subido bajas del 50 %, vuelve al anterior.</p>
    </section>` : ""}`;

  pintarConstancia();
  activarBarra(() => vistaProgreso());
  $("#practicarPlan") && ($("#practicarPlan").onclick = () => {
    const cfg = JSON.parse(localStorage.getItem("cfgPractica") || "{}");
    localStorage.setItem("cfgPractica", JSON.stringify({ ...cfg, modo: "temas", temas: p.plan }));
    location.hash = "#/practicar";
  });
}

/* Mini resumen de colores para «Todos los temas» (se ve aunque la sección esté plegada) */
function resumenNotas(temas) {
  const n = { ok: 0, warn: 0, danger: 0, sin: 0 };
  temas.forEach((t) => n[t.nota == null ? "sin" : t.nota >= 7 ? "ok" : t.nota >= 5 ? "warn" : "danger"]++);
  const p = (k, txt) => n[k] ? `<span class="rn rn-${k}">${n[k]}<small>${txt}</small></span>` : "";
  return `<span class="resumen-notas">${p("ok", "≥7")}${p("warn", "5–7")}${p("danger", "<5")}${p("sin", "sin hacer")}</span>`;
}

function barraProgreso(t) {
  const tot = t.total || 1;
  return `<div class="barra-tema"><b>Tema ${t.numero}</b>
    <div><div class="muted small recorte">${esc(t.titulo)}</div>
      <div class="pista"><i style="width:${(100 * t.aciertos) / tot}%;background:var(--ok)"></i><i style="width:${(100 * t.fallos) / tot}%;background:var(--danger)"></i></div></div>
    <span style="color:${colorNota(t.nota)};font-weight:700">${num(t.nota, 1)}</span></div>`;
}
