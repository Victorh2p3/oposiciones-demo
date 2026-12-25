"use strict";
/* ===== Mis oposiciones (participación real e historial), Ayuda y Escribir al autor =====
   © VicH. · autor y propietario. Usa utilidades de app.js ($, esc, ico, api, pintarNav, cabecera) y practica.js (num). */

const COLOR_ESTADO = {
  preparando: "azul", inscrito: "azul", examinado: "ambar", aprobado: "verde", plaza: "verde",
  suspendido: "rojo", no_presentado: "", descartada: "",
};
const fechaLarga = (iso) => (iso ? new Date(iso + "T12:00:00").toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" }) : "");
const n2 = (x) => (x == null || x === "" ? "—" : num(x, 2));

function chipEstado(seg) {
  const cls = COLOR_ESTADO[seg.estado] || "";
  return `<span class="chip ${cls === "rojo" ? "" : cls}" ${cls === "rojo" ? 'style="background:var(--danger-soft);color:var(--danger);border-color:transparent"' : ""}>${esc(seg.estado_texto || seg.estado)}</span>`;
}

function cuentaAtras(seg) {
  const d = seg.comparativa?.dias;
  if (d == null) return "";
  if (d > 1) return `<span class="chip ambar">${ico("reloj")}Faltan ${d} días</span>`;
  if (d === 1) return `<span class="chip ambar">${ico("reloj")}Es mañana</span>`;
  if (d === 0) return `<span class="chip ambar">${ico("reloj")}Es hoy</span>`;
  return "";
}

/* ---------- Tarjeta «Mi participación» en la ficha de la convocatoria ---------- */
async function pintarParticipacion(convId) {
  const caja = $("#participacion");
  if (!caja) return;
  const s = await api(`/api/convocatorias/${encodeURIComponent(convId)}/seguimiento`);
  s.estado_texto = s.estados[s.estado];
  const c = s.comparativa || {};
  const hayResultado = [s.nota_final, s.nota_teorica, s.nota_practica, s.posicion].some((x) => x != null);
  caja.innerHTML = `
    <div class="titulo-tarjeta">${ico("calendario")}<h2 class="h-ico" style="--h:#d4862a">Mi participación</h2>
      <span style="margin-left:auto;display:flex;gap:6px;flex-wrap:wrap">${cuentaAtras(s)}${chipEstado(s)}</span></div>
    <div class="part-datos">
      <div><span>Examen</span><b>${s.fecha_examen ? fechaLarga(s.fecha_examen) : "Sin fecha"}</b>${s.lugar ? `<small>${esc(s.lugar)}</small>` : ""}</div>
      ${hayResultado ? `
      <div><span>Mi nota final</span><b>${n2(s.nota_final)}</b><small>${s.nota_teorica != null ? `teórica ${n2(s.nota_teorica)}` : ""}${s.nota_practica != null ? ` · práctica ${n2(s.nota_practica)}` : ""}</small></div>
      <div><span>Mi puesto</span><b>${s.posicion ? `${s.posicion}º${s.presentados ? ` de ${s.presentados}` : ""}` : "—"}</b><small>${c.mejor_que != null ? `por delante del ${c.mejor_que} % de presentados` : ""}</small></div>
      <div><span>Nota de corte</span><b>${n2(s.nota_corte)}</b><small>${c.sobre_corte != null ? (c.sobre_corte >= 0 ? `${num(c.sobre_corte, 2)} por encima` : `${num(-c.sobre_corte, 2)} por debajo`) : ""}</small></div>` : ""}
      ${s.presentados || s.plazas ? `<div><span>Competencia</span><b>${s.plazas ? `${s.plazas} plazas` : "—"}</b><small>${[s.presentados ? `${s.presentados} presentados` : "", s.aprobados != null ? `${s.aprobados} aprobados${c.tasa_aprobados != null ? ` (${c.tasa_aprobados} %)` : ""}` : "", c.por_plaza ? `${num(c.por_plaza, 1)} por plaza` : ""].filter(Boolean).join(" · ")}</small></div>` : ""}
    </div>
    ${s.notas ? `<p class="muted small" style="margin-top:10px;white-space:pre-wrap">${esc(s.notas)}</p>` : ""}
    ${s.valoracion ? `<p class="small v-resumen">🎓 Tu valoración de SimulaOpo: <b style="color:${colorV(s.valoracion.puntuacion)}">${s.valoracion.puntuacion}/10</b>
      · ${esc((RESULTADOS_V.find((x) => x[0] === s.valoracion.resultado) || [])[1] || "")}${s.valoracion.enviada ? " · enviada al autor" : " · solo en " + AQUI}</p>` : ""}
    <div class="empezar" style="margin-top:12px"><button class="btn btn-sec" id="editarPart">${ico("lista")}${hayResultado || s.fecha_examen ? "Editar" : "Apuntar fecha, estado o resultado"}</button>
      ${terminoOp({ seguimiento: { ...s, terminada: ["aprobado", "plaza", "suspendido", "no_presentado"].includes(s.estado) } })
        ? `<button class="btn ${s.valoracion ? "btn-fantasma" : "btn-primario"}" id="valorarPart">🎓 ${s.valoracion ? "Cambiar mi valoración" : "¿Cómo te fue?"}</button>` : ""}</div>`;
  $("#editarPart").onclick = () => editarParticipacion(convId, s);
  $("#valorarPart") && ($("#valorarPart").onclick = async () => {
    const c = await api("/api/convocatorias/" + encodeURIComponent(convId)).catch(() => ({}));
    abrirValoracion(convId, c.titulo || "Tu oposición", s.valoracion, () => pintarParticipacion(convId));
  });
}

function editarParticipacion(convId, s) {
  const campo = (id, etiqueta, tipo = "number", extra = "") =>
    `<label><span>${etiqueta}</span><input type="${tipo}" id="p_${id}" value="${s[id] ?? ""}" ${extra}></label>`;
  $("#capa").innerHTML = `
    <div class="capa" id="fondo"><div class="tarjeta modal ancho" role="dialog" aria-modal="true">
      <h2>${ico("calendario")}Mi participación</h2>
      <div class="form-part">
        <label><span>Estado</span><select id="p_estado">${Object.entries(s.estados).map(([k, v]) => `<option value="${k}" ${k === s.estado ? "selected" : ""}>${esc(v)}</option>`).join("")}</select></label>
        ${campo("fecha_examen", "Fecha del examen", "date")}
        <label class="ancho"><span>Lugar</span><input type="text" id="p_lugar" maxlength="200" value="${esc(s.lugar)}"></label>
        <div class="sub ancho">Mi resultado oficial (cuando salgan las listas)</div>
        ${campo("nota_teorica", "Nota parte teórica", "number", 'step="0.001" min="0" max="100"')}
        ${campo("nota_practica", "Nota parte práctica", "number", 'step="0.001" min="0" max="100"')}
        ${campo("nota_final", "Nota final", "number", 'step="0.001" min="0" max="100"')}
        ${campo("posicion", "Mi puesto", "number", 'min="1" step="1"')}
        <div class="sub ancho">Los demás participantes</div>
        ${campo("presentados", "Presentados", "number", 'min="1" step="1"')}
        ${campo("aprobados", "Aprobados", "number", 'min="0" step="1"')}
        ${campo("plazas", "Plazas", "number", 'min="0" step="1"')}
        ${campo("nota_corte", "Nota de corte", "number", 'step="0.001" min="0" max="100"')}
        <label class="ancho"><span>Notas (qué cayó, qué mejorar…)</span><textarea id="p_notas" maxlength="4000" rows="3">${esc(s.notas)}</textarea></label>
      </div>
      <p id="p_error" class="small" style="color:var(--danger)"></p>
      <div class="fin"><button class="btn btn-sec" id="p_cancelar">Cancelar</button><button class="btn btn-primario" id="p_guardar">Guardar</button></div>
    </div></div>`;
  const cerrar = () => ($("#capa").innerHTML = "");
  $("#p_cancelar").onclick = cerrar;
  $("#fondo").onclick = (e) => e.target.id === "fondo" && cerrar();
  $("#p_guardar").onclick = async () => {
    const v = (id) => $("#p_" + id).value.trim();
    const numero = (id, entero) => (v(id) === "" ? null : entero ? parseInt(v(id), 10) : parseFloat(v(id).replace(",", ".")));
    const datos = {
      estado: v("estado"), fecha_examen: v("fecha_examen") || null, lugar: v("lugar"), notas: $("#p_notas").value,
      nota_teorica: numero("nota_teorica"), nota_practica: numero("nota_practica"), nota_final: numero("nota_final"),
      posicion: numero("posicion", true), presentados: numero("presentados", true), aprobados: numero("aprobados", true),
      plazas: numero("plazas", true), nota_corte: numero("nota_corte"),
    };
    if (datos.posicion && datos.presentados && datos.posicion > datos.presentados) { $("#p_error").textContent = "El puesto no puede ser mayor que el número de presentados."; return; }
    try {
      await api(`/api/convocatorias/${encodeURIComponent(convId)}/seguimiento`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(datos) });
      cerrar(); pintarParticipacion(convId);
    } catch (e) { $("#p_error").textContent = e.message.includes("[") ? "Revisa los números: alguno no es válido." : e.message; }
  };
}

/* ---------- «¿Cómo te fue?»: al terminar una oposición (pasó la fecha del examen o apuntó el resultado) ----------
   Se guarda siempre en el aparato (seguimiento.guardar_valoracion). Al autor solo llega si se pulsa «Enviar al autor»:
   el resultado, la valoración del 0 al 10 y el comentario (aviso de privacidad v4). Nunca qué oposición ni las notas. */
const RESULTADOS_V = [["aprobado", "Aprobé", "check", "var(--ok)"], ["plaza", "Aprobé y tengo plaza (o estoy en lista)", "trofeo", "#0ea5e9"],
  ["suspendido", "No aprobé", "cerrar", "var(--danger)"], ["no_presentado", "No me presenté", "pausa", "var(--faint)"]];
const colorV = (n) => (n >= 9 ? "var(--ok)" : n >= 7 ? "var(--warn)" : "var(--danger)");
function terminoOp(c) {
  const s = c.seguimiento || {};
  const hoy = new Date().toLocaleDateString("sv-SE");   // AAAA-MM-DD en hora local
  return s.estado !== "descartada" && (s.terminada || (s.fecha_examen && s.fecha_examen < hoy));
}
const pideValoracion = (c) => terminoOp(c) && !c.seguimiento?.valoracion && Date.now() > Number(localStorage.getItem("valorarLuego|" + c.id) || 0);

/* Inicio: tarjeta para la primera oposición terminada sin valorar («Más tarde» la esconde 3 días) */
function tarjetaValorar(lista) {
  const c = lista.find(pideValoracion);
  if (!c) return "";
  return `<div class="seccion tarjeta valorar-inicio" style="--opm:${colorOp(c.id)}">
    <span class="vi-ico">🎓</span>
    <div class="vi-txt"><b>¿Cómo te fue en «${esc(c.titulo)}»?</b>
      <span class="muted small">Cuéntanos si aprobaste y qué te ha parecido SimulaOpo. Es un momento.</span></div>
    <div class="vi-bot"><button class="btn btn-primario" data-valorar="${esc(c.id)}">Contar cómo me fue</button>
      <button class="btn btn-fantasma" data-valorar-luego="${esc(c.id)}">Más tarde</button></div></div>`;
}
function activarValorar(raiz, lista, alTerminar) {
  raiz.querySelectorAll("[data-valorar]").forEach((b) => b.addEventListener("click", (e) => {
    e.preventDefault(); e.stopPropagation();
    const c = lista.find((x) => x.id === b.dataset.valorar);
    if (c) abrirValoracion(c.id, c.titulo, c.seguimiento?.valoracion, alTerminar);
  }));
  raiz.querySelectorAll("[data-valorar-luego]").forEach((b) => b.addEventListener("click", () => {
    localStorage.setItem("valorarLuego|" + b.dataset.valorarLuego, Date.now() + 3 * 86400000);
    b.closest(".valorar-inicio")?.remove();
  }));
}

function abrirValoracion(convId, titulo, previa, alTerminar) {
  let res = previa?.resultado || "", punt = previa?.puntuacion ?? null;
  $("#capa").innerHTML = `
    <div class="capa" id="fondo"><div class="tarjeta modal ancho valorar" role="dialog" aria-modal="true" aria-labelledby="v_tit">
      <h2 id="v_tit">🎓 ¿Cómo te fue?</h2><p class="muted small" style="margin-top:-6px">${esc(titulo)}</p>
      <div class="etiqueta">¿Aprobaste?</div>
      <div class="v-res">${RESULTADOS_V.map(([k, t, i, c]) => `<button type="button" data-res="${k}" style="--c:${c}" class="${res === k ? "sel" : ""}">${ico(i)}${t}</button>`).join("")}</div>
      <div class="etiqueta">Del 0 al 10, ¿cuánto recomendarías SimulaOpo a alguien que prepara oposiciones?</div>
      <div class="v-punt">${Array.from({ length: 11 }, (_, n) => `<button type="button" data-punt="${n}" style="--c:${colorV(n)}" class="${punt === n ? "sel" : ""}">${n}</button>`).join("")}</div>
      <div class="v-extremos muted small"><span>Nada</span><span>Muchísimo</span></div>
      <label class="v-com"><span class="etiqueta">¿Qué te ha ayudado más o qué mejorarías? (opcional)</span>
        <textarea id="v_com" maxlength="1000" rows="3" placeholder="Por ejemplo: los audios en el coche, los tests por temas…">${esc(previa?.comentario || "")}</textarea></label>
      <div class="aviso info v-priv">${ico("info")}<div>Se guarda en ${AQUI}. Si pulsas <b>Enviar al autor</b>, le llega <b>solo</b> si aprobaste, tu número del 0 al 10 y tu comentario,
        junto a tu nombre y correo del registro. <b>Nunca</b> qué oposición era ni tus notas.</div></div>
      <p id="v_error" class="small" style="color:var(--danger)"></p>
      <div class="fin"><button class="btn btn-fantasma" id="v_cancelar">Cancelar</button>
        <button class="btn btn-sec" id="v_guardar" disabled>Guardar solo para mí</button>
        <button class="btn btn-primario" id="v_enviar" disabled>${ico("carta")}Enviar al autor</button></div>
    </div></div>`;
  const cerrar = () => ($("#capa").innerHTML = "");
  const listo = () => { const ok = !!res && punt !== null; $("#v_guardar").disabled = $("#v_enviar").disabled = !ok; };
  listo();
  $("#v_cancelar").onclick = cerrar;
  $("#fondo").onclick = (e) => e.target.id === "fondo" && cerrar();
  document.querySelectorAll(".valorar [data-res]").forEach((b) => (b.onclick = () => {
    res = b.dataset.res; document.querySelectorAll(".valorar [data-res]").forEach((x) => x.classList.toggle("sel", x === b)); listo(); }));
  document.querySelectorAll(".valorar [data-punt]").forEach((b) => (b.onclick = () => {
    punt = Number(b.dataset.punt); document.querySelectorAll(".valorar [data-punt]").forEach((x) => x.classList.toggle("sel", x === b)); listo(); }));
  const mandar = async (enviar) => {
    $("#v_error").textContent = "";
    $("#v_guardar").disabled = $("#v_enviar").disabled = true;
    let r;
    try {
      r = await api(`/api/convocatorias/${encodeURIComponent(convId)}/valoracion`, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resultado: res, puntuacion: punt, comentario: $("#v_com").value, enviar }) });
    } catch (e) { $("#v_error").textContent = e.message; listo(); return; }
    const bien = ["aprobado", "plaza"].includes(res);
    $(".valorar").innerHTML = `<div class="v-gracias"><div class="v-emoji">${bien ? "🎉" : res === "no_presentado" ? "🤝" : "💪"}</div>
      <h2>${bien ? "¡Enhorabuena!" : "Gracias por contarlo"}</h2>
      <p>${bien ? "Lo has conseguido. Mucha suerte en tu nueva etapa." : res === "no_presentado" ? "Cuando quieras, aquí sigue todo para la próxima." : "Cada examen suma experiencia. Tus tests y apuntes siguen aquí para la próxima."}</p>
      ${r.error_envio ? `<div class="aviso aviso-ambar">${ico("alerta")}<div>Guardado en ${AQUI}, pero no se pudo enviar al autor: ${esc(r.error_envio)}<br>
        <button class="btn btn-sec btn-peq" id="v_reintentar" style="margin-top:8px">Reintentar el envío</button></div></div>`
        : enviar ? `<p class="muted small">${ico("check")} Enviado al autor. ¡Gracias por ayudarle a mejorar SimulaOpo!</p>` : `<p class="muted small">Guardado solo en ${AQUI}.</p>`}
      <div class="fin"><button class="btn btn-primario" id="v_cerrar">Cerrar</button></div></div>`;
    $("#v_cerrar").onclick = () => { cerrar(); alTerminar?.(); };
    $("#v_reintentar") && ($("#v_reintentar").onclick = async () => {
      try {
        const r2 = await api(`/api/convocatorias/${encodeURIComponent(convId)}/valoracion`, { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ resultado: res, puntuacion: punt, comentario: r.valoracion?.comentario || "", enviar: true }) });
        if (r2.error_envio) throw new Error(r2.error_envio);
        $("#v_reintentar").closest(".aviso").outerHTML = `<p class="muted small">${ico("check")} Enviado al autor. ¡Gracias!</p>`;
      } catch (e) { alert(e.message); }
    });
  };
  $("#v_guardar").onclick = () => mandar(false);
  $("#v_enviar").onclick = () => mandar(true);
}

/* ---------- Vista «Mis oposiciones»: todas, con su estado y resultado ---------- */
async function vistaHistorial() {
  pintarNav("historial");
  cabecera(`<b>Mis oposiciones</b>`);
  const [todas, miActiva] = await Promise.all([api("/api/convocatorias"), oposicionActiva()]);
  const lista = ordenarOps(todas);
  const numOp = (c) => lista.indexOf(c) + 1;
  const activas = lista.filter((c) => !c.seguimiento?.terminada);
  const pasadas = lista.filter((c) => c.seguimiento?.terminada);
  const conNota = pasadas.filter((c) => c.seguimiento.nota_final != null);
  const aprob = pasadas.filter((c) => ["aprobado", "plaza"].includes(c.seguimiento.estado)).length;
  const fila = (c) => {
    const s = c.seguimiento, k = s.comparativa || {};
    const esActiva = c.id === miActiva;
    const resultado = s.terminada ? (["aprobado", "plaza"].includes(s.estado) ? "ok" : "ko") : "";
    return `<a class="tarjeta fila-opo${esActiva ? " activa" : ""}${resultado ? " res-" + resultado : ""}" href="#/c/${encodeURIComponent(c.id)}" style="--opm:${colorOp(c.id)}">
      <span class="op-num">${numOp(c)}</span>
      <div class="t"><b>${esc(c.titulo)}</b>${esActiva ? `<span class="chip verde marca-activa">${ico("diana")}La que estás preparando</span>` : ""}<span class="muted small">${esc(c.organismo)}${s.fecha_examen ? ` · ${fechaLarga(s.fecha_examen)}` : ""}</span></div>
      <div class="c">${cuentaAtras(s)}${chipEstado(s)}${s.valoracion ? `<span class="chip v-chip" style="--c:${colorV(s.valoracion.puntuacion)}" title="Tu valoración de SimulaOpo${s.valoracion.enviada ? " (enviada al autor)" : ""}">🎓 ${s.valoracion.puntuacion}/10</span>` : ""}
        ${terminoOp(c) && !s.valoracion ? `<button type="button" class="btn btn-primario btn-peq" data-valorar="${esc(c.id)}">¿Cómo te fue?</button>` : ""}
        ${!s.terminada && !esActiva && !terminoOp(c) ? `<button type="button" class="btn preparar-esta" data-ir-op="${esc(c.id)}">${ico("diana")}Preparar esta</button>` : ""}</div>
      <div class="r">${s.nota_final != null ? `<b>${n2(s.nota_final)}</b><span class="muted small">${s.posicion ? `${s.posicion}º${s.presentados ? ` de ${s.presentados}` : ""}` : "mi nota"}${k.sobre_corte != null ? ` · corte ${n2(s.nota_corte)}` : ""}</span>` : ""}</div>
    </a>`;
  };
  $("#vista").innerHTML = `
    <div class="saludo"><h1>Mis oposiciones</h1><p>Las que preparas ahora y el historial de las que ya hiciste, con tu resultado frente al resto de participantes.</p></div>
    <div class="kpis">
      <div class="tarjeta kpi" style="--k:var(--primary)"><span class="k-ico">${ico("diana")}</span><div class="v">${activas.length}</div><div class="l">En preparación</div></div>
      <div class="tarjeta kpi" style="--k:#8b6cf0"><span class="k-ico">${ico("calendario")}</span><div class="v">${pasadas.length}</div><div class="l">Ya hechas</div></div>
      <div class="tarjeta kpi" style="--k:var(--ok)"><span class="k-ico">${ico("trofeo")}</span><div class="v">${aprob}</div><div class="l">Aprobadas</div></div>
      <div class="tarjeta kpi" style="--k:${conNota.length ? colorNota(conNota.reduce((a, c) => a + c.seguimiento.nota_final, 0) / conNota.length) : "var(--faint)"}"><span class="k-ico">${ico("grafico")}</span><div class="v">${conNota.length ? num(conNota.reduce((a, c) => a + c.seguimiento.nota_final, 0) / conNota.length, 2) : "—"}</div><div class="l">Nota media oficial</div></div>
    </div>
    <section class="seccion" data-abierto><div class="titulo"><h2 class="h-ico" style="--h:var(--primary)">${ico("diana")}En preparación</h2>${activas.length > 1 ? `<span class="muted small">Toca «Preparar esta» para cambiar con un toque</span>` : ""}</div>
      ${activas.length ? `<div class="lista-opo">${activas.map(fila).join("")}</div>` : `<div class="tarjeta vacio"><b>Ninguna</b>Sube unas bases en <a href="#/">Inicio</a>.</div>`}</section>
    <section class="seccion"><div class="titulo"><h2 class="h-ico" style="--h:#8b6cf0">${ico("calendario")}Historial</h2>${pasadas.length ? `<span class="chip">${pasadas.length}</span>` : ""}</div>
      ${pasadas.length ? `<div class="lista-opo">${pasadas.map(fila).join("")}</div>` : `<div class="tarjeta vacio"><b>Aún no hay oposiciones terminadas</b>Cuando hagas el examen, entra en la convocatoria y apunta tu resultado en «Mi participación».</div>`}</section>`;
  document.querySelectorAll("#vista [data-ir-op]").forEach((b) => b.addEventListener("click", (e) => {
    e.preventDefault(); e.stopPropagation(); irAOp(b.dataset.irOp);
  }));
  activarValorar($("#vista"), lista, vistaHistorial);
}

/* ---------- Ayuda + Escribir al autor ---------- */
/* ===== Ayuda: «¿Qué quieres hacer?» — buscador de tareas (sin IA) con botón «Llévame», y si no lo encuentra, «Preguntar a la IA».
   ir: ruta ("conv" = la oposición que preparas); sel: dónde señalar (el primero que exista). k: otras palabras con que se busca. */
const AYUDA_TAREAS = [
  { id: "subir", t: "Añadir una oposición (subir las bases)", k: "nueva añadir crear empezar subir pdf bases convocatoria analizar", r: "En <b>Inicio</b>, arrastra el PDF de las bases o pulsa <b>Elegir PDF</b>. Si el temario va en otro PDF, añádelo con «Añadir otro PDF» antes de analizar.", ir: "#/", sel: ["#subida"] },
  { id: "eliminar", t: "Eliminar una oposición", k: "borrar quitar eliminar suprimir papelera oposicion convocatoria ya no me interesa", r: "Abre la oposición (en <b>Inicio</b>, pulsa su tarjeta) y pulsa la <b>papelera</b> de arriba a la derecha. Se borran su ficha, sus exámenes de otros años y sus audios; no se puede deshacer.", ir: "conv", sel: ["#borrar"] },
  { id: "activa", t: "Cambiar la oposición que estoy preparando", k: "activa preparar cambiar otra siguiente oposicion marcar principal", r: "<b>Un toque</b> para pasar a la siguiente: <b>Siguiente</b> debajo de la tarjeta del menú, en Inicio, o el número de la cabecera en el móvil. En Inicio también puedes tocar su número o <b>Preparar esta</b> en su tarjeta. Al abrir la app sigue la última que elegiste. Para elegir una concreta, <b>Elegir otra</b> en el menú. Estudiar y Practicar trabajarán con ella.", ir: "#/", sel: [".rejilla"] },
  { id: "plaza", t: "Elegir o cambiar la plaza (bases con varias plazas)", k: "plaza especialidad categoria varias plazas temario distinto elegir", r: "En la ficha de la oposición, apartado <b>Plaza</b> (o «¿Qué plaza preparas?» la primera vez): pulsa la tuya. Se queda con la parte común y la de tu plaza.", ir: "conv", sel: ["#pl-plaza", ".elegir-plaza"] },
  { id: "temario-aparte", t: "Añadir el temario de otro PDF", k: "temario otro pdf anexo aparte distinto documento", r: "En la ficha de la oposición, apartado <b>Temario</b> › «¿El temario está en otro PDF? Añadirlo».", ir: "conv", sel: ["#temarioAparte"] },
  { id: "temario", t: "Ver el temario y el PDF del BOE de cada tema", k: "temas temario boe pdf ley norma articulos subrayar apuntes", r: "En la ficha de la oposición, apartado <b>Temario</b>: pulsa un tema para ver sus normas, el PDF del BOE y los apuntes.", ir: "conv", sel: ["#pl-temario"] },
  { id: "buscar-material", t: "Buscar material de un tema del que no tengo apuntes", k: "buscar material internet google apuntes tecnico tema sin apuntes pdf manual guia ia perplexity gemini enlace fuentes", r: "En la ficha de la oposición, <b>Temario</b> › pulsa el tema › recuadro naranja <b>Buscar material de este tema</b>: búsquedas de Google ya escritas, petición para una IA que busca, y pega el enlace de lo que encuentres para añadirlo al tema.", ir: "conv", sel: ["#pl-temario"] },
  { id: "letra-ley", t: "Que los tests pregunten por la letra exacta de la ley", k: "letra ley texto boe boc canarias decreto orden autonomico juriscan literal articulos preguntas tests exacto completo oficial vigente añadir", r: "En la ficha de la oposición, <b>Temario</b> › pulsa el tema › recuadro azul <b>La letra de la ley en tus preguntas</b> › <b>Añadir el texto de la ley</b>. Te dice qué artículos incluye y qué deja fuera. Si tu oposición es de Canarias, trae también sus decretos y órdenes.", ir: "conv", sel: ["#pl-temario"] },
  { id: "mis-archivos", t: "Añadir mis PDF o apuntes a un tema", k: "mis archivos pdf propios apuntes subir añadir documento word tema sin boe material estudio", r: "En la ficha de la oposición, <b>Temario</b> › pulsa el tema › <b>Mis apuntes y archivos</b> › <b>Añadir archivo</b> (PDF, Word, .txt) o <b>Pegar texto</b>. Los tests sacan preguntas también de ahí; útil en temas sin BOE.", ir: "conv", sel: ["#pl-temario"] },
  { id: "test", t: "Hacer un test", k: "test practicar preguntas examen simulacro supuesto completo empezar estudiar", r: "En <b>Practicar</b>, elige el modo (por temas, simulacro, supuesto o examen completo), los temas y el número de preguntas, y pulsa empezar.", ir: "#/practicar", sel: [".modo"] },
  { id: "desarrollo", t: "Practicar preguntas de desarrollo (escribir la respuesta)", k: "desarrollo escribir redactar redaccion pregunta abierta corregir ia tema entero corta escrito nota puntos", r: "En <b>Practicar › Desarrollo</b>, elige pregunta corta o el tema entero, el tema, y pulsa <b>Dame la pregunta</b>. Escribe la respuesta y pulsa <b>Corregir</b>: la IA te dice punto por punto qué has puesto y qué te falta.", ir: "#/practicar", sel: [".modo"] },
  { id: "pendientes", t: "Seguir o descartar un test sin terminar", k: "test sin terminar pendiente seguir continuar descartar a medias", r: "En <b>Practicar</b> (o en Inicio), apartado <b>Tests sin terminar</b>: sigue donde lo dejaste o descártalo.", ir: "#/practicar", sel: ["#pl-pendientes", ".modo"] },
  { id: "progreso", t: "¿Estoy preparado? Mi nota y qué repasar", k: "progreso nota preparado aprobar repasar evolucion puntos debiles estadisticas constancia racha", r: "En <b>Progreso</b>: la nota estimada, el plan de repaso, tus puntos débiles y tu constancia.", ir: "#/progreso", sel: [".veredicto"] },
  { id: "participacion", t: "Apuntar mi participación (inscripción, fecha, nota)", k: "participacion inscrito inscripcion fecha examen nota final aprobado suspendido estado", r: "En la ficha de la oposición, apartado <b>Mi participación</b>.", ir: "conv", sel: ["#pl-participacion"] },
  { id: "historial", t: "Ver mis oposiciones y el historial", k: "mis oposiciones historial pasadas hechas aprobadas lista", r: "En el menú, <b>Mis oposiciones</b>.", ir: "#/historial", sel: [".seccion"] },
  { id: "buscar", t: "Buscar oposiciones nuevas", k: "buscar convocatorias nuevas plazas boe boc anuncios empleo bolsa", r: "En el menú, <b>Buscar oposiciones</b>: dile de qué quieres trabajar y dónde.", ir: "#/buscar", sel: ["#busFiltros"] },
  { id: "escuchar", t: "Escuchar los temas (audios)", k: "escuchar audio audios voz oir coche podcast", r: "En el menú, <b>Escuchar</b>: elige un tema y dale a reproducir; también se preparan solos.", ir: "#/escuchar", sel: ["#escuchar"] },
  { id: "seguir-conv", t: "Seguir una convocatoria (listas, tribunal, fechas)", k: "seguir convocatoria avisar listas admitidos tribunal fechas examen novedades notificacion aviso diario", r: "En <b>Buscar oposiciones</b>, pulsa <b>Seguir</b> en la convocatoria. Sale arriba, en <b>Las que sigues</b>, con lo que vaya saliendo de esa plaza. Con «Buscar sola una vez al día» activado, lo nuevo aparece en Inicio y, en Android, con una notificación. Es una ayuda: comprueba siempre los boletines oficiales.", ir: "#/buscar", sel: ["#busSeguidas", "#busResultados"] },
  { id: "estudios-buscar", t: "Ver solo oposiciones de mis estudios", k: "estudios titulacion grupo eso bachillerato fp universidad requisitos titulo", r: "En <b>Buscar oposiciones › Cambiar</b>, elige <b>¿Qué estudios tienes?</b>: quito las plazas que piden más. Las que no dicen su grupo salen siempre.", ir: "#/buscar", sel: ["#busFiltros"] },
  { id: "cerrar-audio", t: "Parar y cerrar el reproductor de audio", k: "cerrar quitar parar reproductor audio barra abajo tapa salir", r: "Pulsa la <b>✕</b> de la esquina de arriba del reproductor: el audio se para y la barra desaparece. Si cambias de oposición, se cierra solo.", ir: "#/escuchar", sel: ["#repCerrar", "#escuchar"] },
  { id: "cascos", t: "Escuchar con cascos bluetooth", k: "cascos auriculares bluetooth salida audio altavoz sonido coche", r: "En <b>Escuchar</b>, pulsa <b>Elegir salida de audio</b> (o el icono de auriculares del reproductor) y elige tus cascos. Si no están, <b>Ajustes de Bluetooth</b> para conectarlos.", ir: "#/escuchar", sel: [".fila-cascos", "#escuchar"] },
  { id: "nivel", t: "Elegir el nivel de los apuntes y audios", k: "nivel resumen esquema explicado texto boe literal corto largo apuntes audio", r: "En <b>Ajustes</b>, apartado de los audios: elige <b>Texto del BOE</b>, <b>Esquema</b>, <b>Resumen fiel</b> o <b>Explicado</b>.", ir: "#/ajustes", sel: ["#pl-audio"] },
  { id: "notebook", t: "Usar Gemini Notebook (NotebookLM)", k: "notebook notebooklm gemini guia importar resumenes tarjetas google", r: "En el menú, <b>Gemini Notebook</b>: envía los apuntes de un tema y trae aquí lo que te haga.", ir: "#/notebook", sel: ["#pl-deNotebook"] },
  { id: "examenes", t: "Exámenes de otros años", k: "examenes anteriores otros años reales oficiales pasados", r: "En la ficha de la oposición, apartado <b>Exámenes de otros años</b>.", ir: "conv", sel: ["#pl-examenesReales"] },
  { id: "sin-ia", t: "Qué funciona sin IA", k: "sin ia inteligencia artificial clave sin clave funciona gratis límite cupo depende autor empresa", r: "Casi nada: sin IA no se pueden añadir oposiciones ni preparar tests nuevos. Lo tienes explicado en <b>Ayuda › Qué funciona sin IA</b>.", ir: "#/ayuda", sel: ["#ay-sinia"] },
  { id: "clave", t: "Poner o cambiar la clave de la IA", k: "clave ia gemini groq openrouter claude api key añadir cambiar quitar inteligencia artificial", r: "En el menú, <b>Inteligencia artificial</b>: pulsa <b>Añadir</b> o <b>Cambiar</b> en la IA que quieras; ahí sale cómo conseguir la clave gratis.", ir: "#/ia", sel: ["#pl-ia"] },
  { id: "aspecto", t: "Cambiar el aspecto (colores, modo oscuro)", k: "aspecto color colores oscuro claro tema vivo clasico colorido", r: "En <b>Ajustes</b>, apartado <b>Aspecto</b>.", ir: "#/ajustes", sel: ["#pl-aspecto"] },
  { id: "actualizar", t: "Actualizar la app", k: "actualizar actualizacion version nueva instalar", r: "En <b>Ajustes</b>, línea <b>Actualizaciones</b>: «Buscar actualizaciones» y, si hay, «Actualizar ahora».", ir: "#/ajustes", sel: ["#actualizaciones"] },
  { id: "registro", t: "Mis datos: qué tiene el autor y borrarlos", k: "datos privacidad registro borrar mis datos licencia correo nombre", r: "En <b>Ajustes</b>, apartado <b>Tu registro</b>.", ir: "#/ajustes", sel: ["#pl-registro"] },
  { id: "autor", t: "Escribir al autor (fallo o mejora)", k: "autor contacto fallo error mejora sugerencia escribir mensaje", r: "Aquí mismo, en <b>Ayuda</b>, apartado <b>Escribir al autor</b>.", ir: "#/ayuda", sel: ["#pl-escribir"] },
  { id: "movil", soloPC: true, t: "Usar la app en el móvil", k: "movil telefono tablet conectar wifi fuera de casa", r: "Abajo a la izquierda, botón <b>Usar en el móvil</b>: te da la dirección y la contraseña.", ir: "#/ayuda", sel: ["#btnMovil"] },
];
const tareasAyuda = () => AYUDA_TAREAS.filter((t) => !(t.soloPC && ANDROID));
const _norm = (s) => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const _VACIAS = new Set("como hago hacer quiero puedo donde esta para una uno unos unas los las del que por con mis mas esto esta este eso".split(" "));
function buscarTareas(q) {
  const pal = _norm(q).split(/[^a-z0-9ñ]+/).filter((w) => w.length > 2 && !_VACIAS.has(w));
  if (!pal.length) return [];
  return tareasAyuda().map((t) => {
    const tit = _norm(t.t).split(/[^a-z0-9ñ]+/), resto = _norm(t.k + " " + t.r.replace(/<[^>]+>/g, "")).split(/[^a-z0-9ñ]+/);
    let p = 0;
    for (const w of pal) {
      const raiz = w.length <= 4 ? w : w.slice(0, Math.max(4, w.length - 2));
      if (tit.some((x) => x.startsWith(raiz))) p += 3; else if (resto.some((x) => x.startsWith(raiz))) p += 1;
    }
    return { t, p };
  }).filter((x) => x.p > 0).sort((a, b) => b.p - a.p)
    .filter((x, _, l) => x.p >= l[0].p * 0.6).slice(0, 3).map((x) => x.t);   // solo las que encajan casi tanto como la mejor
}
/* Qué funciona sin IA: lo usan Inicio (sin clave) y la Ayuda. La IA es de otras empresas, no del autor. */
function textoSinIA() {
  return `<p><b>SimulaOpo depende de la IA que tú tengas o actives, gratuita o de pago.</b> La app no trae IA propia: analizar las bases, sacar el temario, redactar los apuntes, preparar tests nuevos, pasar a la app los exámenes de otros años, hacer los audios y «Preguntar a la IA» lo hace una IA de <b>otra empresa</b> (Google Gemini, Groq, OpenRouter o Claude), con una clave que creas tú en esa empresa.</p>
  <p><b>Lo que puedas hacer depende de esa IA:</b> con la modalidad gratuita hay límites por minuto y por día (si se agotan, la app espera o usa otra IA que tengas); con una de pago, la que contrates tú con esa empresa, tienes más margen y lo pagas tú a ella.</p>
  <p><b>Sin ninguna IA solo puedes:</b></p>
  <ul><li>buscar convocatorias en los boletines oficiales y seguirlas;</li>
  <li>con las oposiciones que ya tengas en la app: practicar con tu banco de preguntas y con los exámenes de otros años ya añadidos, leer el texto y el PDF del BOE de cada tema, añadir tus propios apuntes, escuchar los audios ya hechos y ver tu progreso;</li>
  <li>la Ayuda, Mis oposiciones y escribir al autor.</li></ul>
  <p><b>Sin IA no se puede añadir ninguna oposición nueva.</b> Si empiezas ahora, la app no te servirá hasta que pongas una clave.</p>
  <p><b>La IA no depende del autor.</b> Esas empresas pueden limitar, cambiar o retirar su uso gratuito cuando quieran y sin avisar. El autor no puede evitarlo ni responde de ello, y lo que contrates o pagues a esas empresas es un acuerdo tuyo con ellas (Condiciones de uso, punto 10).</p>`;
}

/* «Llévame»: va a la pantalla, abre lo plegado y hace parpadear el sitio */
let _senalar = null;
async function llevarA(id, reemplazar = false) {   // reemplazar: atajo del menú (#/examenes…), sin dejar un paso en «atrás»
  const t = AYUDA_TAREAS.find((x) => x.id === id);
  if (!t) return;
  let ir = t.ir, sel = t.sel;
  if (ir === "conv") {
    const c = await oposicionActiva();
    if (c) ir = "#/c/" + encodeURIComponent(c); else { ir = "#/"; sel = ["#subida"]; }
  }
  _senalar = sel;
  if (location.hash === ir) senalarAyuda(); else if (reemplazar) location.replace(ir); else location.hash = ir;
}
function senalarAyuda() {
  const sel = _senalar;
  if (!sel) return;
  _senalar = null;
  const hasta = Date.now() + 8000;
  (function buscar() {
    const el = sel.map((s) => document.querySelector(s)).find(Boolean);
    if (!el) { if (Date.now() < hasta) setTimeout(buscar, 200); return; }
    for (let d = el.closest("details"); d; d = d.parentElement?.closest("details")) d.open = true;
    if (el.matches("details")) el.open = true;
    setTimeout(() => {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.classList.remove("senalado"); void el.offsetWidth; el.classList.add("senalado");
      setTimeout(() => el.classList.remove("senalado"), 3200);
    }, 150);
  })();
}
window.addEventListener("hashchange", () => _senalar && setTimeout(senalarAyuda, 300));
function tarjetaTarea(t, texto) {
  return `<div class="tarjeta tarea-ayuda"><div><b>${esc(t.t)}</b><p>${texto || t.r}</p></div>
    <button class="btn btn-primario btn-peq" data-llevar="${t.id}">${ico("flecha")}Llévame</button></div>`;
}
function guiaParaIA() {
  const tareas = tareasAyuda().map((t) => `[${t.id}] ${t.t}: ${t.r.replace(/<[^>]+>/g, "")}`).join("\n");
  const bloques = [...document.querySelectorAll(".ayudas details.ayuda")].map((d) => d.textContent.replace(/\s+/g, " ").trim()).join("\n\n");
  return `TAREAS (con su id):\n${tareas}\n\nGUÍA COMPLETA:\n${bloques}`;
}
function activarBuscadorAyuda() {
  const caja = $("#buscaAyuda"), res = $("#resAyuda");
  if (!caja) return;
  const pintar = () => {
    const q = caja.value.trim();
    if (q.length < 3) { res.innerHTML = ""; return; }
    const tareas = buscarTareas(q);
    res.innerHTML = (tareas.length ? tareas.map((t) => tarjetaTarea(t)).join("")
      : `<p class="muted small" style="margin:4px 2px">No lo encuentro en la ayuda con esas palabras.</p>`) +
      `<div class="fila-ia-ayuda"><button class="btn btn-sec btn-peq" id="preguntarIA">${ico("rayo")}${tareas.length ? "¿No es esto? Preguntar a la IA" : "Preguntar a la IA"}</button>
        <span class="muted small" id="estadoIAAyuda"></span></div><div id="respIA"></div>`;
    $("#preguntarIA").onclick = async () => {
      $("#preguntarIA").disabled = true;
      $("#estadoIAAyuda").innerHTML = `<span class="spinner peq"></span> Preguntando…`;
      try {
        const r = await api("/api/ayuda/preguntar", { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pregunta: q, guia: guiaParaIA() }) });
        const t = AYUDA_TAREAS.find((x) => x.id === r.tarea);
        $("#respIA").innerHTML = t ? tarjetaTarea(t, esc(r.respuesta)) : `<div class="tarjeta tarea-ayuda"><div><p>${esc(r.respuesta)}</p></div></div>`;
        $("#estadoIAAyuda").textContent = "";
      } catch (e) {
        $("#estadoIAAyuda").innerHTML = `${esc(e.message)}${/clave/i.test(e.message) ? ' <a href="#/ia">Poner la clave</a>' : ""}`;
      }
      $("#preguntarIA").disabled = false;
    };
  };
  let espera;
  caja.oninput = () => { clearTimeout(espera); espera = setTimeout(pintar, 200); };
  caja.onkeydown = (e) => { if (e.key === "Enter") { clearTimeout(espera); pintar(); } };
  $("#zonaAyuda").onclick = (e) => {
    const b = e.target.closest("[data-llevar]");
    if (b) llevarA(b.dataset.llevar);
  };
}

async function vistaAyuda() {
  pintarNav("ayuda");
  cabecera(`<b>Ayuda</b>`);
  let version = "";
  try { version = (await api("/api/version")).version; } catch {}
  const bloque = (icono, titulo, html) => `<details class="tarjeta ayuda"><summary>${ico(icono)}${titulo}</summary><div>${html}</div></details>`;
  $("#vista").innerHTML = `
    <div class="saludo"><h1>Ayuda</h1><p>Escribe qué quieres hacer y te llevo. Debajo, cómo funciona la app, en el mismo orden que el menú.</p>
      <p class="small"><a href="${MANUAL_WEB}" target="_blank" rel="noopener"><b>Manual completo en la web ↗</b></a> (con dibujos; se abre en el navegador)</p>
      <p class="small"><a href="${MANUAL_WEB.replace(/manual\.html$/, "manual/fuentes.html")}" target="_blank" rel="noopener"><b>Todo lo que puedes añadir a la app ↗</b></a> (explicación con audio y subtítulos: bases, apuntes, la ley, tus archivos, buscar material, Notebook, exámenes…)</p></div>
    <div class="seccion" id="zonaAyuda">
      <div class="busca-ayuda">${ico("buscar")}<input id="buscaAyuda" type="search" autocomplete="off"
        placeholder="¿Qué quieres hacer? Por ejemplo: eliminar una oposición"></div>
      <div id="resAyuda"></div>
      <details class="guia-ia"><summary>Todo lo que puedes hacer (con atajo)</summary>
        <div class="todas-tareas">${tareasAyuda().map((t) => `<button class="btn btn-fantasma btn-peq" data-llevar="${t.id}">${esc(t.t)}</button>`).join("")}</div></details>
    </div>
    <div class="ayudas">
    ${bloque("info", "Qué es esta app", `<p>Un preparador de oposiciones en tu ${ANDROID ? "móvil" : "ordenador"}. Le das el PDF de las <b>bases</b> de una convocatoria y:</p>
      <ul><li>saca el temario, las pruebas, el tiempo y la penalización por fallo;</li>
      <li>prepara apuntes de cada tema y te hace <b>tests</b> con el mismo formato del examen real;</li>
      <li>corrige con la penalización de tus bases y te explica cada respuesta;</li>
      <li>te dice en <b>Progreso</b> si estás preparado y qué repasar.</li></ul>
      <p><b>Importante:</b> casi todo lo hace una IA de otra empresa, con tu propia clave. Sin IA, la app apenas funciona: mira «Qué funciona sin IA».</p>
      <p>En muchas pantallas verás un <b>«?»</b> junto a un título o un botón: púlsalo y sale la explicación en un globo (se cierra tocando fuera).</p>`)}
    <details class="tarjeta ayuda" id="ay-sinia"><summary>${ico("alerta")}Qué funciona sin IA</summary><div>${textoSinIA()}</div></details>
    <h3 class="ayuda-grupo">Empezar</h3>
    ${bloque("subir", "Empezar: subir las bases", `<p>En <b>Inicio</b>, arrastra el PDF de las bases (o pulsa «Elegir PDF»). En 1–3 minutos aparece la ficha de la convocatoria con el examen y el temario. Puedes tener varias oposiciones a la vez.</p><p>La app <b>guarda una copia del PDF de las bases</b>: lo tienes siempre en la cabecera de la ficha (botón azul «Bases de la convocatoria»), para leerlo y subrayarlo aunque borres el original. Si una oposición antigua no lo tiene, el recuadro naranja «Guarda aquí el PDF de las bases» te deja añadirlo.</p><p><b>La comunidad de tu oposición</b>: en la cabecera de la ficha, junto a la balanza, sale «Normativa de … y del Estado». Las leyes dependen de quién convoca (un ayuntamiento de Andalucía no estudia leyes de Canarias): la app usa esa comunidad para los apuntes, las preguntas y los enlaces al BOE, y nunca normas de otra. Si no la ha sabido leer, sale en naranja «¿De qué comunidad es?»: elígela en la lista. En el temario, las normas marcadas «añadida por la IA» no las citan tus bases: compruébalas.</p><p><b>Lo que tus bases no dicen, la app te lo pregunta</b> (no se lo inventa): si no aparecen las opciones por pregunta, cuánto resta cada fallo, la nota para aprobar, el número de preguntas o el tiempo, en Practicar sale el recuadro naranja <b>«Antes de practicar: ¿cómo es tu examen?»</b>. Contesta con un toque y los tests saldrán como tu examen. Si no lo sabes, míralo en exámenes de otros años o pregunta en tu academia.</p><p>Si la IA leyó mal un dato (por ejemplo, <b>4 opciones cuando tus bases dicen 3</b>), en la ficha › Cómo es el examen pulsa <b>Corregir</b> en esa prueba: puedes cambiar opciones, penalización, nota para aprobar, preguntas y minutos. También desde Practicar: «¿No es así? Corrígelo».</p><p>En el temario, cada norma es un enlace: las marcadas «BOE ↗» abren su texto oficial vigente en el BOE; las que no están en el BOE (decretos autonómicos, guías técnicas) abren una búsqueda en internet (siempre de la comunidad de tu oposición).</p><p><b>Revisar leyes</b> (botón naranja encima de los temas): mira en el BOE, sin IA, si alguna ley del temario está derogada y qué norma la sustituye, y si lo que ya tienes bajado (apuntes y PDF) es anterior al último cambio de la ley. Desde ahí puedes <b>Rehacer apuntes</b> de un tema (la IA parte del enunciado de las bases y sabe qué ha cambiado) o <b>Bajar el PDF nuevo</b>.</p><p><b>Pregúntale a tu temario</b> (botón violeta): pregunta cualquier duda sobre todos tus temas; la IA contesta solo con tus apuntes y la revisión del BOE, y te dice en qué temas mirarlo.</p><p><b>La letra de la ley en tus preguntas</b> (dentro de cada tema, recuadro azul con la balanza): <b>«Añadir el texto de la ley»</b> trae del BOE el texto vigente de la parte de la ley que es de ese tema y lo suma a tus apuntes, así los tests preguntan también por la letra exacta. Te dice qué <b>incluye</b> (artículos, disposiciones, palabras) y qué <b>deja fuera</b> (lo de otros temas, el preámbulo, las notas de modificación, las imágenes). <b>Buscar material de este tema</b> (dentro de cada tema, recuadro naranja con la lupa): para los temas de los que no tienes apuntes (técnicos, sin ley en el BOE). Trae <b>búsquedas de Google ya escritas</b> con las palabras del tema (apuntes en PDF, guías oficiales, manuales de FP, temarios de otras convocatorias, guía de la norma), una <b>petición para una IA que busca en internet</b> (Gemini o Perplexity: abre tú los enlaces que te dé, a veces se inventan direcciones) y un cuadro para <b>pegar el enlace</b> de lo que encuentres: se añade a «Mis apuntes y archivos» del tema y los tests preguntan también por ello. La app no busca sola: tú eliges el buen documento. Prefiere lo oficial, mira la fecha y no uses temarios de pago copiados. <b>Normas de tu institución</b> (botón verde azulado): muchas oposiciones de Cabildos, Ayuntamientos o Diputaciones preguntan por sus propias normas (reglamento orgánico, ordenanzas, reglamentos de personal o de subvenciones…), que no están en el BOE sino en el <b>portal de transparencia</b> de la institución. Pega su dirección (el botón te ayuda a buscarlo) y la app lo lee: te propone en cada tema las normas que encajan y tiene un buscador con todas. <b>Añadir al tema</b> la guarda en «Mis apuntes y archivos» del tema, y los tests sacan preguntas también de ahí. Puedes tener <b>varios portales</b> («Añadir otro portal»: el del Cabildo y el del Gobierno autonómico, por ejemplo) y añadir un <b>documento suelto</b>: pega el enlace de una norma que no esté en ningún portal (PDF, Word, LibreOffice o la página web con su texto) y elige el tema. Solo lee páginas públicas y no envía nada tuyo.</p>`)}
    ${bloque("reloj", "Analizar bases: sigue aunque cambies de pantalla", `<p>Al subir unas bases, el análisis sigue aunque vayas a otra pantalla: arriba sale una barra con el tiempo y el botón <b>Parar</b> (lo parado no se guarda). Al terminar te avisa con <b>Abrir</b>. Se analiza una a la vez, y si subes otra vez los mismos PDF te abre la que ya tienes, sin crear copias.</p>`)}
    ${bloque("diana", "Bases con varias plazas y temario en otro PDF", `<p>Si las bases convocan varias plazas con temarios distintos, la ficha te pregunta <b>«¿Qué plaza preparas?»</b>: elige la tuya y se queda con la parte común y la suya (se puede cambiar en el apartado <b>Plaza</b>). Si el temario viene en un PDF aparte, súbelo junto a las bases («Añadir otro PDF») o después, en la ficha › <b>Temario</b> › «¿El temario está en otro PDF? Añadirlo».</p>`)}
    ${bloque("papelera", "Eliminar una oposición", `<p>Abre la oposición (en <b>Inicio</b>, pulsa su tarjeta) y pulsa la <b>papelera</b> de arriba a la derecha. Te pide confirmación. Se borran su ficha con el temario, sus exámenes de otros años y sus audios; no se puede deshacer (tendrías que volver a subir las bases).</p>`)}
    <h3 class="ayuda-grupo">Estudiar</h3>
    ${bloque("archivo", "Tus PDF y apuntes en cada tema (temas sin BOE)", `<p>En la ficha de la oposición, <b>Temario</b> › pulsa un tema › <b>Mis apuntes y archivos</b>: <b>Añadir archivo</b> (PDF, Word .docx, .txt, .md o .csv; puedes elegir varios) o <b>Pegar texto</b>. Los PDF se leen en ${AQUI} y se guarda su texto; <b>los tests sacan preguntas también de ahí</b>. Sirve sobre todo para temas sin una norma del BOE. Un PDF escaneado (una foto del papel) no tiene texto: la app te ofrece leerlo con la IA (Gemini o Claude; gasta parte de su cupo). En los temas sin BOE, los resúmenes y audios de todos los niveles salen de tus archivos.</p>`)}
    ${bloque("archivo", "El PDF del BOE en cada tema, con subrayados", `<p>En la ficha de tu oposición (pestaña <b>Temario</b>), abre un tema: en <b>PDF del BOE</b> pulsa <b>Descargar</b> y la app baja el texto consolidado (vigente) de cada norma del tema que está en el BOE. Se baja una sola vez aunque la norma salga en varios temas, y se guarda solo en este ${ANDROID ? "móvil" : "ordenador"}.</p><p>Pulsa <b>Abrir</b> para leerlo dentro de la app: selecciona un texto y pulsa <b>Subrayar</b> (o <b>Subrayar y anotar</b> para añadir tu nota). Elige el color arriba (amarillo, verde, azul o rosa). Toca un subrayado para cambiar su nota o color, o quitarlo. En <b>Subrayados</b> ves la lista y saltas a cada uno. El PDF original no se toca: tus subrayados se guardan aparte y se conservan aunque quites el PDF con la papelera.</p>`)}
    ${bloque("auriculares", "Escuchar los temas (también en el coche)", `<p>Pestaña <b>Escuchar</b> (abajo en el móvil, en el menú en el ordenador; también en la ficha de tu convocatoria). Cada tema, explicado como un pódcast. Encima de la lista ves <b>cuántos temas tienen audio</b> y, en cada tema, <b>de dónde salió</b>: etiqueta verde <b>Gemini Notebook</b> (el que añadiste tú), azul <b>Hecho con IA</b> (lo hizo la app) o <b>Voz del ${ANDROID ? "móvil" : "ordenador"}</b> (provisional). Los que no tienen audio muestran el botón para hacerlo. La misma marca sale en el <b>Temario</b>, debajo del título de cada tema, con una <b>franja de color</b> (verde Notebook, azul IA, naranja provisional, morada preparándose, gris sin audio). Si un tema no tiene audio, pulsa ahí mismo <b>«Hacer el audio»</b>; encima de la lista, <b>«Hacer los que faltan»</b> los prepara todos solos. Cada tema con audio dice también <b>cuánto cubre</b> (en Escuchar, pulsa <b>«¿Qué incluye?»</b> junto a la papelera; ámbar = solo una parte, verde = completo): el de nivel <b>Explicado</b> y el de Gemini Notebook son una <b>introducción</b> (explican lo principal; quedan fuera detalles, que se repasan en el PDF del BOE); el de <b>Texto del BOE</b> lee el tema completo. En los temas largos, el audio Explicado dura más (de unos 13 hasta unos 20 minutos). <b>Dos formas</b> (se elige en <b>Ajustes › Audios de los temas</b>): <b>Automático</b> (por defecto): pulsa <b>Hacer todos los audios</b> y la app los va haciendo sola con la IA gratuita (guion con los apuntes del tema y dos voces de Gemini), tema a tema según haya cupo; si Google dice que no queda cupo, se pausa y sigue sola cuando lo repone. <b>Mientras tanto</b>, cada tema se lee primero con la <b>voz del ${ANDROID ? "móvil" : "ordenador"}</b> (gratis, sin límite, en un par de minutos): ya lo puedes escuchar, y cuando Gemini tiene cupo lo cambia solo por sus voces, más naturales, con el mismo guion. En el modo Gemini Notebook también puedes escucharlo ya con la voz del ${ANDROID ? "móvil" : "ordenador"} (botón <b>Escuchar ya</b>) hasta que añadas el audio de Notebook. Para mejores voces en el móvil: Ajustes de Android › Accesibilidad › Texto a voz › Motor de Google, idioma Español (España), y descarga las voces. Cada audio se hace una vez y queda guardado (unos 2 MB por minuto); la cola avanza mientras la app esté abierta o en segundo plano. Necesita la clave de Gemini. <b>Con Gemini Notebook</b>: el audio lo haces tú con <b>Gemini Notebook</b> (antes NotebookLM, de Google, gratis con tu cuenta) a partir de tus apuntes, y aquí lo escuchas.</p><p>Pulsa <b>Hacer el audio</b> en un tema y sigue los 5 pasos; cada uno tiene su botón: <b>Copiar apuntes</b> › <b>Abrir Gemini Notebook</b> (Crear un notebook nuevo › Texto copiado › pega › Insertar) › en <b>Studio</b>, lápiz de <b>Resumen de audio</b>, Español (España), pega las instrucciones y Generar › menú ⋮ del audio › <b>Descargar</b> › <b>Añadir el audio descargado</b>.</p><p>Hazlo en el <b>navegador</b> (Chrome), no en la app de NotebookLM del móvil: la app no deja guardar el audio como archivo. Lo que pegas en Gemini Notebook queda en tu cuenta de Google según sus condiciones: la app no envía nada, lo haces tú. El audio se guarda solo en este ${ANDROID ? "móvil" : "ordenador"}. Reproductor: tema anterior y siguiente, −15 s, +30 s, barra para saltar y velocidad; recuerda por dónde ibas.</p>${ANDROID ? `<p><b>En el coche (Android Auto)</b>: los temas con audio de la oposición que estás preparando salen en la pantalla del coche, en la app <b>Oposiciones</b>, aunque la app esté cerrada. Como esta app no viene de Google Play, la primera vez hay que permitirlo en el móvil: Android Auto › Ajustes › toca 10 veces en <b>Versión</b> › menú ⋮ › <b>Ajustes para desarrolladores</b> › activa <b>Fuentes desconocidas</b>. Usa solo los mandos del coche mientras conduces. Si al dar a «play» con la app cerrada no empieza, vuelve a pulsar «play».</p>` : `<p>En el móvil (app de Android) también suenan con la pantalla apagada y en el coche con Android Auto.</p>`}`)}
    ${bloque("libro", "Gemini Notebook (antes NotebookLM)", `<p><b>Lo más rápido:</b> en el <b>Temario</b>, cada tema tiene su botón verde <b>Gemini Notebook</b>: el asistente se abre ahí mismo, en el tema (mandarlo, pedir la guía, traerla y traer el mapa mental o la infografía). Al lado ves lo que ya trajiste (palabras de la guía e imágenes).</p><p><b>También</b> en el menú, <b>Gemini Notebook</b>. Te lleva a la sección <b>Gemini Notebook: guías y resúmenes de cada tema</b> de la oposición que preparas. Su web es <a href="https://notebooklm.google.com/" target="_blank" rel="noopener">notebooklm.google.com</a>; se usa con tu cuenta de Google y es gratis.</p><p><b>Pasos:</b> pulsa <b>Usar Gemini Notebook</b> en un tema y luego <b>Enviar a Gemini Notebook</b>: se mandan los apuntes del tema (.txt) y los PDF del BOE que hayas descargado, sin copiar nada. ${ANDROID ? 'En el móvil se abre el menú <b>Compartir</b>: toca <b>NotebookLM</b> (si no sale, instala su app de Play Store) y le llegan los apuntes del tema en PDF. Todos los PDF (apuntes y BOE) quedan también en <b>Descargas › SimulaOpo</b>, para el botón <b>PDF</b> de NotebookLM.' : 'En el PC se abre la carpeta <b>Para Gemini Notebook</b>: pulsa <b>Abrir Gemini Notebook</b> › Crear y arrastra los archivos a <b>Subir archivos</b>.'} Después estudia allí; si quieres, <b>Copiar petición de guía</b>, pégala en su chat y trae la respuesta a la app (<b>Guardar en el tema</b>). Los tests sacan preguntas también de ahí; si un tema solo tiene lo traído de Gemini Notebook, la app no gasta la IA en prepararle sus apuntes.</p><p><b>Otras formas:</b> informes y guías con ⋮ › <b>Exportar a Docs</b> y descargarlo como Word (.docx) o texto (.txt); tablas con ⋮ › <b>Exportar a Sheets</b> › .csv. En el asistente, <b>o elegir un archivo</b>.</p><p><b>Mapas mentales e infografías:</b> en Notebook (mejor en la web), ábrelos y usa su botón de descargar (⤓ o ⋮ › Descargar). En la app, en el tema, botón <b>Imagen</b> › elige qué es (mapa mental, infografía, diapositiva) y el archivo PNG o JPG. Se ven en grande tocándolas, y también en el <b>Temario</b> al abrir el tema. La <b>presentación</b> se descarga en PDF y se añade en Temario › el tema › Mis apuntes y archivos (su texto va a los tests). Tarjetas y cuestionarios: practícalos allí (o cópialos si te deja). El vídeo, míralo en Notebook.</p><p>Cada vez se añade a lo que ya tenía el tema; la papelera lo quita sin tocar los apuntes de la app. La app no se conecta a tu cuenta de Google: tú copias y lo traes, y se guarda solo en este ${ANDROID ? "móvil" : "ordenador"}.</p>`)}
    <h3 class="ayuda-grupo">Practicar</h3>
    ${bloque("diana", "Practicar: tipos de test", `<ul><li><b>Test por temas</b>: elige temas y nº de preguntas. Ideal para estudiar. Cada número de tema lleva el color de tu nota (verde 7 o más, naranja 5–7, rojo menos de 5, discontinuo sin practicar); <b>«Mis puntos débiles»</b> marca de un toque los rojos y <b>«Sin practicar»</b> los que no has tocado.</li>
      <li><b>Simulacro</b>: la parte tipo test completa, con su tiempo. Sale con las preguntas que puntúan, <b>sin las de reserva</b> (solo cuentan si el tribunal anula alguna). Si tus bases no dejan claro cuántas son, te lo pregunta.</li>
      <li><b>Supuesto práctico</b>: un caso con sus preguntas. Si no eliges temas, la app coge uno de los que menos has practicado y los que tratan de lo mismo (misma ley o mismo bloque); si las bases dicen de qué temas va el supuesto, solo de esos. Debajo del caso te dice por qué son esos temas.</li>
      <li><b>Examen completo</b>: todas las partes seguidas, como el día real; la nota se ve al final.</li>
      <li><b>Desarrollo</b>: escribes la respuesta y la IA te la corrige punto por punto (se explica más abajo).</li></ul>
      <p><b>Dificultad</b>: «Normal» mezcla preguntas fáciles, medias y difíciles; «Difícil» pregunta por plazos, cifras, excepciones y matices, con opciones muy parecidas; «Máxima» combina varias normas y casos que obligan a razonar. Se recuerda para la próxima vez.</p>
      <p>Al corregir, cada pregunta tiene el botón <b>«Leer art. …»</b>: abre dentro de la app el texto vigente de ese artículo (del BOE) con el apartado de la pregunta resaltado. Si la norma no está en el BOE, el botón la busca en internet.</p>
      <p><b>«Lo dice el texto»</b>: cada pregunta corregida trae, copiada, la frase de tu material que demuestra la respuesta correcta y de dónde sale (apuntes de la IA, texto oficial del BOE, norma de tu institución, documento añadido…). La app comprueba al crearla que esa frase está de verdad en tu material: si no está, la pregunta se descarta. Las preguntas de antes de esta comprobación lo indican.</p><p><b>Solo lo que pide tu temario</b>: la IA recibe el título literal de cada tema de tus bases y pregunta solo por lo que ese título pide, aunque tus apuntes traigan la ley entera. Si tus apuntes de la IA y el texto oficial (BOE o norma de tu institución) no dicen lo mismo, manda el texto oficial.</p><p><b>Apuntes de memoria</b>: la IA gratuita no busca en internet, escribe lo que sabe. No debe adivinar: lo que no tiene seguro lo marca y la app no lo pregunta en los tests ni lo lee en los audios. En Temario, al abrir un tema, el recuadro naranja «La IA escribió estos apuntes de memoria» te dice qué falta por comprobar; lo mejor es añadir ahí mismo el texto de la ley. Si los apuntes son antiguos, pulsa «Rehacer los apuntes».</p>
      <p><b>«Esta pregunta está mal»</b> (debajo de cada pregunta corregida): si tiene dos opciones iguales, ninguna o más de una correcta, o no tiene sentido, márcala. Como cuando el tribunal anula una pregunta, no cuenta en la nota (se recalcula sobre las que quedan) y sale de tu banco: no te volverá a salir. «Volver a contarla» lo deshace. Tampoco cuenta para el nivel del tema. Las preguntas rotas (opciones repetidas o texto sin sentido) se descartan solas.</p><p><b>Quién hizo cada pregunta</b>: debajo de cada una, al corregir, pone qué IA la redactó; en Practicar, <b>«¿Quién las hizo?»</b> las cuenta por IA, con las que marcaste como malas. Los modelos pequeños (los que más se equivocan) no se usan para redactar preguntas.</p>
      <p>${ANDROID ? "" : "Atajos: A/B/C (o 1/2/3) para responder, ← → para moverte. "}Si se acaba el tiempo, se entrega solo. La primera vez que se usa un tema, la IA prepara sus apuntes (tarda un poco más).</p>`)}
    ${bloque("lapiz", "Preguntas de desarrollo: escribe y te lo corrige la IA", `<p>En <b>Practicar › Desarrollo</b> eliges <b>Una pregunta corta</b> o <b>El tema entero</b>, el tema (si no eliges, el que menos has practicado) y pulsas <b>Dame la pregunta</b>. Escribe tu respuesta: se guarda sola, puedes salir y seguir otro día.</p>
      <p><b>Corregir</b>: ves cada punto que tenía que llevar la respuesta, si lo has puesto <b>bien</b>, <b>incompleto</b>, <b>mal</b> o si <b>falta</b>, el trozo tuyo donde está y la frase de tus apuntes que lo dice. <b>Ver la guía y corregirme yo</b> te enseña los puntos sin nota y sin gastar la IA. <b>Repetir esta pregunta</b> la deja en blanco para volver a escribirla.</p>
      <p><b>De dónde sale la corrección</b>: solo de tus apuntes. La app comprueba que cada punto está de verdad en ellos y que lo que la IA dice que has escrito está en tu respuesta; lo que no se puede comprobar sale como dudoso y no cuenta.</p>
      <p><b>La nota es orientativa</b> y no cuenta en Progreso: es la parte de los puntos que has puesto (los esenciales valen doble). Un tribunal valora también el orden, la claridad y la redacción.</p>`)}
    ${bloque("archivo", "Tu banco de preguntas y el nivel automático", `<p>Cada pregunta que redacta la IA se guarda en tu <b>banco de preguntas</b> (también las de los tests que ya hiciste). Con <b>Preguntas › Repaso + nuevas</b>, el test sale primero del banco: las que fallaste, las que aún no has visto y las que hace más tiempo que no ves; las que aciertas 3 veces seguidas se dan por sabidas. La IA solo redacta las que falten, así se gasta mucha menos. <b>Solo nuevas</b> las pide todas a la IA.</p><p><b>Todo el temario</b>: en los tests de varios temas, las preguntas van primero a los temas que menos has practicado; a la IA se le dice qué artículos ya tienen pregunta para que pregunte por los demás epígrafes, y con Groq los apuntes se recorren por orden, test a test, en vez de al azar.</p><p><b>Dificultad Automática</b>: cada tema empieza en Normal; cuando aciertas el 75 % o más de tus últimas respuestas (al menos 10) sube a Difícil y luego a Máxima, y si en el nivel subido bajas del 50 % vuelve al anterior. En <b>Practicar › Sugerencias</b> verás los temas que dominas, con un botón para practicarlos en el nivel siguiente con preguntas nuevas.</p><p>En <b>Progreso › Nivel por tema</b> ves en qué nivel está cada tema, tu % de aciertos en ese nivel (últimas 20 respuestas) y cuántas te faltan para poder subir.</p>`)}
    ${bloque("reloj", "Tests sin terminar", `<p>Los tests que generas se guardan hasta que los entregas: si sales, cierras la app o se apaga el móvil, sigues después donde lo dejaste, con tus respuestas. El reloj se para mientras estás fuera. Los verás en <b>Tests sin terminar</b> (Inicio y Practicar): <b>Continuar</b> para seguir o ✕ para descartarlo.</p>`)}
    ${bloque("archivo", "Exámenes de otros años", `<p>En la ficha de tu convocatoria, <b>Exámenes de otros años</b>: los botones de búsqueda te llevan a donde suelen estar (no salen en el BOE: cada organismo los cuelga en su web o sede electrónica). Descarga el PDF del examen y súbelo; si la plantilla de respuestas va en otro PDF, súbela también. La IA copia las preguntas tal cual con la respuesta oficial y el tema de cada una.</p><p>Pulsa <b>Hacer</b> para practicarlo con lo que restaba cada fallo <b>en aquel examen</b>: si el PDF no lo dice, te lo pregunta (si no lo sabes, elige «como en mis bases»). Las anuladas no cuentan, y las que no tienen <b>respuesta oficial</b> tampoco: esa respuesta la propone la IA y puede estar mal. Si no hay ninguna oficial, la nota es solo <b>orientativa</b> y no cuenta en Progreso.</p><p> <b>Lo que más cae</b> te dice qué temas han salido más. Un examen real completo aprobado cuenta como simulacro para el veredicto.</p>`)}
    ${bloque("grafico", "Progreso: ¿estoy preparado?", `<p>En <b>Tu constancia</b> ves tu racha de días seguidos y el tiempo que estudias: solo cuenta mientras usas la app (se para si la dejas más de 2 minutos sin tocar, 5 durante un test). Si pasan 2 días sin estudiar, Inicio te lo recuerda.</p><p>Nota estimada con tus últimos 5 tests y la penalización de las bases, temas practicados, puntos débiles y un <b>plan de repaso</b> con botón para practicarlo. Para el veredicto «Sí, vas preparado» hace falta más de un 7, casi todo el temario practicado y un simulacro (o un examen real completo de otro año) aprobado con 6 o más.</p>`)}
    <h3 class="ayuda-grupo">Mis oposiciones</h3>
    ${bloque("calendario", "Mis oposiciones e historial", `<p>En cada convocatoria, «<b>Mi participación</b>»: estado (inscrito, examinado, aprobado…), fecha del examen con cuenta atrás y, cuando salgan las listas, tu nota oficial, tu puesto, presentados, aprobados, plazas y nota de corte. En <b>Mis oposiciones</b> ves todas juntas y tu historial comparado con el resto de participantes.</p><p><b>¿Cómo te fue?</b> Cuando una oposición termina (pasa la fecha del examen o apuntas tu resultado), Inicio te pregunta si aprobaste y, del 0 al 10, cuánto recomendarías SimulaOpo. <b>Guardar solo para mí</b> lo deja en ${AQUI}; <b>Enviar al autor</b> le manda solo eso y tu comentario, nunca qué oposición ni tus notas.</p>`)}
    ${bloque("diana", "La oposición que estás preparando (número y cuenta atrás)", `<p>Si tienes varias oposiciones, la que estás preparando sale <b>arriba del menú</b>, en una tarjeta de su color: «Preparando · 2 de 3», su título y la <b>cuenta atrás</b> («Faltan 74 días»). <b>Temario, Escuchar, Gemini Notebook, Practicar, Exámenes de otros años y Progreso</b> (los apartados con la raya de ese color) trabajan solo con ella. En el móvil, su número sale también arriba, junto al logo.</p><p><b>El número</b>: cada oposición lleva uno, el mismo en Inicio, en el menú y en las barras. El <b>1 es la del examen más próximo</b>; las que no tienen fecha (o ya pasó) van detrás. La fecha se apunta en la ficha › <b>Mi participación</b>.</p><p><b>Para cambiarla</b>: en el menú, <b>Elegir otra</b> (debajo de la tarjeta), en la barra «Estás preparando» de Practicar, Progreso y Escuchar, o con <b>Preparar esta</b>. <b>Un toque</b> para pasar a la siguiente: <b>Siguiente</b> debajo de la tarjeta del menú, en Inicio, o el número de la cabecera en el móvil. En Inicio también puedes tocar su número o <b>Preparar esta</b> en su tarjeta. Al abrir la app sigue la última que elegiste.</p>`)}
    ${bloque("buscar", "Buscar oposiciones nuevas", `<p>En el menú, <b>Buscar oposiciones</b>. Se rellena en <b>4 pasos de colores</b>: <b>1 ¿De qué quieres trabajar?</b> (toca las profesiones: ＋ sin elegir, ✓ elegida), <b>2 ¿Dónde?</b>, <b>3 ¿Qué estudios tienes?</b> y <b>4 Cómo buscar</b>, y <b>Guardar y buscar</b>. Después queda arriba la tarjeta <b>Lo que busco</b> con tres cuadros (Trabajo, Dónde, Tus estudios): toca uno para cambiarlo, o <b>Cambiar lo que busco</b>.</p><p>Dile a la app de qué quieres trabajar (mecánico, administrativo, enfermería…) y dónde: en <b>¿Dónde?</b> añade tu comunidad, tu provincia o, en Canarias, tu isla (cada zona se quita con su ✕; sin ninguna, busca en toda España). Mira el <b>BOE</b>, donde salen las convocatorias del Estado, de las comunidades, de las universidades y de todos los ayuntamientos, diputaciones y Cabildos; si eliges algo de Canarias, también el <b>Boletín Oficial de Canarias</b> y los <b>boletines de sus dos provincias</b>. Te enseña solo lo que encaja contigo.</p>
      <p><b>¿Qué estudios tienes?</b> quita las plazas que piden más. <b>Seguir</b> (en cada convocatoria) te enseña arriba, en «Las que sigues», sus listas, tribunal y fechas cuando salgan. Con <b>«Buscar sola una vez al día»</b> lo nuevo aparece en Inicio y, en Android, con una notificación.</p>
      <p><b>Importante:</b> es una ayuda más, no un servicio oficial. Puede fallar y dejarse alguna convocatoria o equivocarse con el plazo. No sustituye a mirar los boletines oficiales ni la sede del organismo: comprueba siempre las bases antes de presentarte.</p>
      <ul><li><b>Convocatorias</b>: plazas nuevas, bases y bolsas de empleo. Las del BOE y las del BOC traen el plazo para apuntarse (aproximado: confírmalo en las bases). Si pone «empieza con el anuncio en el BOE», las bases ya están publicadas pero el plazo se abre cuando salga su anuncio en el BOE.</li>
      <li><b>Añadir a mis oposiciones</b> (en cada convocatoria): la app descarga el boletín y la IA lee las bases ella sola, sin que tengas que bajar, recortar ni subir nada; en los BOP (boletín entero del día) saca solo ese anuncio. Además la <b>sigue</b> (te avisa de listas, tribunal y fechas). Si ya la tenías, la abre. Si el BOE dice que las bases están en otro boletín (p. ej. «BOP de Málaga nº 233»), el mismo botón te lo explica en la tarjeta: <b>Buscar ese boletín</b>, descarga su PDF y <b>Elegir el PDF de las bases</b> (aunque sea el boletín entero). Mientras se prepara, su tarjeta se pone <b>ámbar con un reloj de arena ⏳</b>; cuando acaba, <b>verde</b> con «En Mis oposiciones» y el botón <b>Abrir</b>. Las que sigues llevan una raya azul.</li>
      <li><b>Otros anuncios</b>: listas de admitidos, tribunales, fechas de examen, cambios en las bases…</li>
      <li>«<b>Nueva</b>» marca lo que no estaba la última vez que buscaste.</li></ul>
      <p>Cuando encuentres la tuya, descarga el PDF de las bases y súbelo en Inicio para preparar el temario y los tests. La app solo descarga los boletines públicos: no envía nada tuyo.</p>`)}
    <h3 class="ayuda-grupo">La app</h3>
    ${bloque("llave", "La clave de la IA", `<p>La app usa la IA de Google (Gemini), gratis. En el menú, <b>Inteligencia artificial</b>, pega tu clave de <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> y pulsa «Guardar y comprobar». La versión gratuita tiene un límite por minuto y por día: si sale el aviso, espera un poco. Los apuntes gratuitos se redactan sin buscar en internet: contrasta artículos y cifras con el BOE.</p>${guiaDibujosGemini()}<p class="small"><b>Si por Wi-Fi no se comprueba y con datos del móvil sí</b>: es el router (a menudo un IPv6 mal configurado o un filtro). La app ya intenta esquivarlo; si sigue fallando, pulsa <b>Comprobar conexión</b> en Inteligencia artificial, que dice qué pasa y qué hacer.</p><p><b>Otra opción gratis: Groq</b> (sin tarjeta ni teléfono). Crea la clave en <a href="https://console.groq.com/keys" target="_blank" rel="noopener">console.groq.com/keys</a> (empieza por <code>gsk_</code>) y pégala igual en Ajustes. Tiene menos margen: los tests se preparan en bloques de 12 preguntas, a veces con una pausa de un minuto, cada test usa un trozo distinto de los apuntes y hay un tope de unas 300 preguntas al día. No lee PDF: para analizar las bases añade también la clave de Gemini (manda la última que guardes).</p><p><b>Mejor con las dos</b> (Gemini y Groq): si una gasta su uso gratuito del día, se queda en su límite por minuto o no responde, la app sigue sola con la otra. Arriba sale un aviso con qué IA no da servicio, hasta cuándo y cuál se usa mientras. Si no queda ninguna, los tests salen de tu banco de preguntas.</p><p><b>Reserva: OpenRouter</b> (gratis, clave <code>sk-or-</code> de <a href="https://openrouter.ai/keys" target="_blank" rel="noopener">openrouter.ai/keys</a>). Unas 50 peticiones al día con sus modelos gratuitos. Al guardarla no pasa a mandar: solo entra cuando la principal no da servicio. Útil si Groq no te deja registrarte.</p>`)}
    ${ANDROID ? bloque("movil", "Esta app en el móvil", `<p>Funciona entera en el móvil: no necesita el PC ni la Wi-Fi de casa, solo internet para la IA. Es independiente de la app del PC: lo que hagas aquí no aparece allí, ni al revés.</p><p><b>Mientras la IA prepara un test puedes salir de la app</b> o apagar la pantalla: sigue trabajando y sale una notificación con lo que lleva. Al terminar te avisa («Tu test está listo»): tócala y se abre. Lo que no debes hacer es cerrarla del todo desde las apps recientes. Si no ves los avisos, permite las notificaciones de SimulaOpo en los Ajustes de Android.</p>`)
    : bloque("movil", "Usarla en el móvil", `<p>Con la app abierta en el PC, pulsa «Usar en el móvil» (abajo a la izquierda): verás la dirección y la contraseña. En casa, el móvil tiene que estar en la misma Wi-Fi. Para instalarla como app: en iPhone, Safari › Compartir › «Añadir a pantalla de inicio»; en Android, Chrome › menú ⋮ › «Añadir a pantalla de inicio».</p><p><b>Fuera de casa:</b> instala <a href="https://tailscale.com/download" target="_blank" rel="noopener">Tailscale</a> (gratis) en el PC y en el móvil y entra en los dos con la misma cuenta. Cierra y abre la app: en «Usar en el móvil» saldrá la dirección «Fuera de casa». Es una red privada solo entre tus aparatos; la app no queda abierta a internet. El PC tiene que seguir encendido.</p>`)}
    ${bloque("ojo", "Aspecto: Clásico o Colorido", `<p>En <b>Ajustes › Aspecto</b> eliges cómo se ve la app. <b>Clásico</b> es el de siempre. <b>Colorido</b> da a cada oposición su color (en su tarjeta, su ficha y la barra de arriba; lo cambias en la ficha, en <b>Su color</b>), un color a cada sección del menú, los botones de <b>descargar</b> en verde azulado y los de <b>subir</b> en morado, y cuando hay versión nueva lo verás con una barra naranja y un punto en <b>Ajustes</b>. Puedes cambiarlo cuando quieras: no se pierde nada. Debajo, <b>Tamaño de la letra</b>: <b>Normal</b>, <b>Grande</b> o <b>Muy grande</b> agranda toda la app (textos y botones), útil en tablets y móviles; se combina con cualquier aspecto.</p>`)}
    ${ANDROID ? bloque("rayo", "Actualizaciones", `<p>La app busca versiones nuevas al abrirse y después cada hora. Para buscar a mano, pulsa la línea de la versión al pie del menú («App al día · versión…») o ve a Ajustes › Actualizaciones. Cuando hay versión nueva sale un aviso arriba y, en el menú, <b>Actualizar la app</b> destellando en rojo. Púlsalo (o ve a <b>Ajustes › Actualizaciones › Actualizar ahora</b>): la app la descarga, comprueba que es del autor y Android te pide confirmar. La primera vez, Android te pedirá permitir que SimulaOpo instale apps («Permitir de esta fuente»). No se pierde nada.</p>`)
    : bloque("rayo", "Actualizaciones", `<p>La app busca versiones nuevas al abrirse y después cada hora. Para buscar a mano, pulsa la línea de la versión al pie del menú («App al día · versión…») o ve a Ajustes › Actualizaciones. Cuando hay versión nueva sale un aviso arriba y, en el menú, <b>Actualizar la app</b> destellando en rojo. Púlsalo (o ve a <b>Ajustes › Actualizaciones › Actualizar ahora</b>, desde el PC). No se pierde nada y se guarda copia de la versión anterior.</p>`)}
    ${bloque("info", "Tus datos y privacidad", `<p>Tus convocatorias, tests, notas, apuntes y tu clave de la IA se guardan <b>solo en ${AQUI}</b> (${ANDROID ? "dentro de la app; si la desinstalas, se borran" : "carpeta <code>datos</code>"}). Al autor solo le llegan tu nombre, tu correo, la versión de la app (de PC o de Android), la fecha de último uso, cuántas oposiciones y tests tienes (solo las cifras, nunca cuáles), qué IA tienes puesta (Gemini, Groq, OpenRouter o Claude) y si funciona, con el día en que contestó bien por última vez (nunca tu clave ni lo que le pides), para poder ayudarte si la app no te va, un código cifrado de ${AQUI} que impide copiar la licencia a otro equipo (no dice cuál es), los mensajes que le escribas y si has visto los que él te escriba en la app (el autor puede escribirte: lo verás en Inicio) y, solo si tú pulsas «Enviar al autor» al terminar una oposición, si aprobaste y tu valoración del 0 al 10 con tu comentario (nunca qué oposición ni tus notas). La app comprueba tu acceso cada hora; si pasa varios días sin internet (7, salvo que el autor te diga otra cosa), se bloquea hasta que vuelva a conectarse, sin perder nada. Tu tiempo de estudio no sale de ${AQUI}. Para saber si hay versión nueva, la app consulta al abrirse y cada hora un archivo público del autor en GitHub: no envía ningún dato tuyo (GitHub, como cualquier web, ve la dirección de internet de ${AQUI}). Puedes borrar tu registro en Ajustes › Tu registro.</p><p><a href="${PRIVACIDAD_WEB}" target="_blank" rel="noopener"><b>Política de privacidad completa ↗</b></a> (se abre en el navegador)</p>`)}
    ${bloque("alerta", "Problemas frecuentes", `<ul><li><b>«Falta la clave de la IA»</b>: menú › Inteligencia artificial › pega la clave › Guardar y comprobar.</li><li><b>La clave no se comprueba o sale «sin conexión» aunque haya internet</b>: Ajustes › <b>Comprobar conexión</b> dice qué servicio bloquea la red y qué hacer (casi siempre: DNS privado <code>dns.google</code> en el aparato, o el control parental o filtro del router; con los datos del móvil suele funcionar).</li>
      <li><b>«Límite de uso de Gemini»</b>: espera unos minutos (la capa gratuita limita por minuto y por día).</li><li><b>Gemini está saturado</b>: la app prueba sola con otro modelo de Gemini. Si tampoco responde, sigue con tu otra IA (Groq, si la tienes puesta) o con tu banco de preguntas.</li>
      ${ANDROID ? `<li><b>La IA no responde</b>: comprueba que tienes internet (datos o Wi-Fi).</li>
      <li><b>La app se queda en blanco</b>: ciérrala del todo (desde las apps recientes) y vuelve a abrirla.</li>`
      : `<li><b>El móvil no conecta</b>: misma Wi-Fi y permitir Python en el Firewall de Windows.</li>
      <li><b>La app no abre</b>: ábrela con el icono del escritorio (se abre en el navegador, sin ventana negra). Si no sale nada, haz doble clic en <b>iniciar.bat</b> de la carpeta de la app: se abre con ventana y enseña el error. Para cerrarla del todo, usa el botón de apagar de arriba a la derecha.</li>`}</ul>`)}
    </div>

    <section class="seccion tarjeta pad" id="escribir">
      <div class="titulo-tarjeta">${ico("carta")}<h2>Escribir al autor</h2></div>
      <p class="muted" style="margin:6px 0 12px">¿Has encontrado un fallo o se te ocurre una mejora? Cuéntaselo al autor. Te contestará a tu correo de registro.</p>
      <div class="segmentado" id="tipoMsg">${[["mejora", "Mejora"], ["fallo", "Fallo"], ["otra", "Otra cosa"]].map(([k, l], i) => `<button data-t="${k}" class="${i === 0 ? "sel" : ""}">${l}</button>`).join("")}</div>
      <textarea id="textoMsg" rows="5" maxlength="3000" placeholder="Escribe aquí tu mensaje…" style="width:100%;margin-top:12px"></textarea>
      <div class="empezar" style="margin-top:10px"><button class="btn btn-primario" id="enviarMsg">${ico("carta")}Enviar</button><span class="muted small" id="estadoMsg"></span></div>
      <p class="muted small" style="margin-top:8px">No incluyas contraseñas ni tu clave de la IA.</p>
    </section>

    <p class="pie-autor">SimulaOpo ${esc(version)} · © VicH. · autor y propietario · <a href="#/licencia">Condiciones de uso</a></p>`;

  activarBuscadorAyuda();
  if (!$("#escribir")) return;
  let tipo = "mejora";
  document.querySelectorAll("#tipoMsg button").forEach((b) => (b.onclick = () => {
    tipo = b.dataset.t; document.querySelectorAll("#tipoMsg button").forEach((x) => x.classList.toggle("sel", x === b));
  }));
  $("#enviarMsg").onclick = async () => {
    const texto = $("#textoMsg").value.trim();
    if (texto.length < 5) { $("#estadoMsg").textContent = "Escribe un poco más."; return; }
    $("#enviarMsg").disabled = true; $("#estadoMsg").textContent = "Enviando…";
    try {
      await api("/api/mensaje", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tipo, texto }) });
      $("#textoMsg").value = ""; $("#estadoMsg").textContent = "¡Enviado! Gracias.";
    } catch (e) { $("#estadoMsg").textContent = e.message; }
    $("#enviarMsg").disabled = false;
  };
}

async function vistaLicencia() {
  pintarNav("ayuda");
  cabecera(`<a href="#/ayuda">Ayuda</a>${ico("flecha")}<b>Condiciones de uso</b>`);
  const txt = await (await fetch("./static/LICENCIA.txt", { cache: "no-store" })).text();
  // Texto plano (static/LICENCIA.txt): 1.ª línea = título; «N. Apartado» y «En pocas palabras» = encabezados
  // «IMPORTANTE: …» abre un recuadro destacado hasta la siguiente línea en blanco (la advertencia de la IA)
  let destacado = false;
  const html = txt.replace(/\r/g, "").split("\n").map((l, i) => {
    if (i === 0) return `<h2 style="margin-top:0">${esc(l)}</h2>`;
    if (l.startsWith("IMPORTANTE:")) { destacado = true; return `<div class="aviso aviso-ambar licencia-importante">${ico("alerta")}<div><h3>${esc(l)}</h3>`; }
    if (destacado && !l) { destacado = false; return "</div></div>"; }
    if (/^\d{1,2}\. \S/.test(l) || l === "En pocas palabras") return `<h3 style="margin:18px 0 6px">${esc(l)}</h3>`;
    return l ? `<p style="margin:4px 0">${esc(l).replace(/https:\/\/\S+/, (u) => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`)}</p>` : "";
  }).join("") + (destacado ? "</div></div>" : "");
  $("#vista").innerHTML = `<div class="tarjeta pad licencia-texto">${html}</div>`;
}

/* ---------- Ánimo, racha, recordatorio y tiempo de estudio ---------- */
const FRASES = [
  "📚 Cada test que haces es una pregunta menos que te pillará por sorpresa.",
  "💪 La constancia gana a la inspiración: un poco cada día.",
  "🎯 No hace falta saberlo todo: hace falta saber más que ayer.",
  "🌱 Los fallos de hoy son los aciertos del día del examen.",
  "🚀 Diez preguntas ahora valen más que cien «mañana».",
  "🧠 Repasar lo que fallas es la forma más rápida de subir nota.",
  "⏱️ Practica con reloj: el día del examen el tiempo también cuenta.",
  "🏆 Tu plaza se construye tema a tema.",
  "☕ Un café, un test y a seguir. ¡Tú puedes!",
  "📈 Mira tu Progreso: lo que se mide, mejora.",
  "🔥 Mantén la racha: un test corto también cuenta.",
  "✨ Hoy es un buen día para dominar un tema nuevo.",
  "🧩 Los temas difíciles se vuelven fáciles a fuerza de verlos.",
  "🙌 Estudiar cansa, pero aprobar compensa.",
];
const fraseDelDia = () => FRASES[Math.floor(Date.now() / 86400000) % FRASES.length];
const duracion = (s) => (s < 60 ? "0 min" : s < 3600 ? `${Math.round(s / 60)} min` : `${Math.floor(s / 3600)} h ${String(Math.round((s % 3600) / 60)).padStart(2, "0")} min`);

function mensajeNota(nota, minimo = 5) {   // minimo = nota para aprobar de tus bases (sobre 10)
  if (nota < minimo) return nota >= minimo - 2 ? "🌱 Casi. Revisa las explicaciones: cada fallo es un aprendizaje."
    : "🧗 Empezar cuesta. Repasa los apuntes de estos temas y repite: la próxima irá mejor.";
  if (nota >= 9) return "🏆 ¡Espectacular! Así se llega al examen.";
  if (nota >= 7.5 && nota >= minimo + 1.5) return "🎉 ¡Muy buena nota! Vas por el buen camino.";
  if (nota >= minimo + 1) return "💪 ¡Bien! Aprobado con margen: a por más.";
  return "👍 Aprobado. Repasa los fallos para ganar margen.";
}

function saludo() {
  const h = new Date().getHours();
  return h < 6 ? "Buenas noches" : h < 14 ? "Buenos días" : h < 21 ? "Buenas tardes" : "Buenas noches";
}

async function pintarAnimo() {
  const caja = $("#animo");
  if (!caja) return;
  let a;
  try { a = await api("/api/actividad"); } catch { return; }
  const sin = a.dias_sin_estudiar;
  const aviso = a.ultimo_dia == null
    ? `<div class="recordatorio">🚀 <div><b>¡Empieza hoy!</b> Sube unas bases o haz tu primer test: diez minutos bastan para arrancar.</div></div>`
    : sin >= 2
      ? `<div class="recordatorio fuerte">😴 <div><b>Hace ${sin} días que no estudias.</b> Un test rápido de 10 preguntas y vuelves al ritmo. ¡Venga!</div>
          <button class="btn btn-primario" id="testRapido">${ico("diana")}Test rápido</button></div>`
      : sin === 1
        ? `<div class="recordatorio">👋 <div>Ayer estudiaste: hoy te toca mantener la racha.</div></div>` : "";
  caja.innerHTML = `
    <div class="tarjeta animo">
      <div class="hola">${saludo()}${a.nombre ? `, <b>${esc(a.nombre)}</b>` : ""} 👋</div>
      <div class="frase">${fraseDelDia()}</div>
      <div class="cifras-animo">
        <div><span class="e">🔥</span><b>${a.racha}</b><small>${a.racha === 1 ? "día seguido" : "días seguidos"}</small></div>
        <div><span class="e">⏱️</span><b>${duracion(a.hoy)}</b><small>estudiado hoy</small></div>
        <div><span class="e">📅</span><b>${duracion(a.total_7)}</b><small>últimos 7 días</small></div>
      </div>
      ${aviso}
    </div>`;
  $("#testRapido") && ($("#testRapido").onclick = () => {
    const cfg = JSON.parse(localStorage.getItem("cfgPractica") || "{}");
    localStorage.setItem("cfgPractica", JSON.stringify({ ...cfg, modo: "temas", num: 10 }));
    location.hash = "#/practicar";
  });
}

async function pintarConstancia() {
  const caja = $("#constancia");
  if (!caja) return;
  let a;
  try { a = await api("/api/actividad"); } catch { return; }
  const max = Math.max(1800, ...a.semana.map((d) => d.segundos));
  const nombreDia = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("es-ES", { weekday: "short" }).replace(".", "");
  caja.innerHTML = `
    <div class="titulo"><h2 class="h-ico" style="--h:#2a9db0">${ico("calendario")}Tu constancia</h2><span class="muted">solo cuenta el tiempo con actividad</span></div>
    <div class="tarjeta constancia">
      <div class="cifras-animo">
        <div><span class="e">🔥</span><b>${a.racha}</b><small>${a.racha === 1 ? "día seguido" : "días seguidos"}</small></div>
        <div><span class="e">⏱️</span><b>${duracion(a.hoy)}</b><small>hoy</small></div>
        <div><span class="e">📅</span><b>${duracion(a.total_7)}</b><small>7 días</small></div>
        <div><span class="e">🗓️</span><b>${duracion(a.total_30)}</b><small>30 días</small></div>
      </div>
      <div class="semana" role="img" aria-label="Tiempo de estudio por día">${a.semana.map((d) => `
        <div class="dia" title="${duracion(d.segundos)}"><div class="barra-dia"><i style="height:${Math.max(d.segundos ? 4 : 0, (100 * d.segundos) / max)}%"></i></div>
          <small>${nombreDia(d.dia)}</small><span>${d.segundos >= 60 ? duracion(d.segundos).replace(" min", "′") : ""}</span></div>`).join("")}</div>
      ${ayudaLinea("Cuenta el tiempo que la app está a la vista y la usas. Se para solo si la dejas sin tocar más de 2 minutos (5 durante un test) o cambias de ventana.", "¿Cómo se cuenta el tiempo?")}
    </div>`;
}

/* Contador de tiempo de estudio: un latido cada 30 s solo si hay actividad reciente y la app está a la vista */
(() => {
  let ultima = Date.now();
  ["mousemove", "mousedown", "keydown", "wheel", "scroll", "touchstart"].forEach((ev) =>
    window.addEventListener(ev, () => (ultima = Date.now()), { passive: true, capture: true }));
  setInterval(() => {
    if (document.visibilityState !== "visible") return;
    const enTest = typeof examen !== "undefined" && examen && examen.t;
    if (Date.now() - ultima > (enTest ? 5 : 2) * 60000) return;
    fetch("/api/actividad", { method: "POST", headers: { "Content-Type": "application/json" }, body: '{"segundos":30}' }).catch(() => {});
  }, 30000);
})();
