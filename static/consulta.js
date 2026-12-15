/* Temario › «Revisar leyes» (BOE, sin IA) y «Pregúntale a tu temario» (IA con tus apuntes). Servidor: app/consulta.py.
   pintarConsulta(caja, convId, conv, abrirTema): tres botones grandes encima de la lista de temas y su panel debajo
   (el tercero, «Normas de tu institución», lo pinta static/portal.js).
   © VicH. · autor y propietario. Todos los derechos reservados. */

const fechaBoe = (s) => (s && s.length >= 8 ? `${s.slice(6, 8)}/${s.slice(4, 6)}/${s.slice(0, 4)}` : "");

async function pintarConsulta(caja, convId, conv, abrirTema) {
  if (!caja) return;
  const base = `/api/convocatorias/${encodeURIComponent(convId)}`;
  let ultima = null, abierto = "", historial = [], trabajando = false;
  try { ultima = (await api(`${base}/leyes`)).revision; } catch { /* sin revisión todavía */ }

  const estadoBoton = () => {
    if (!ultima) return "¿Alguna derogada o cambiada? Lo mira en el BOE";
    const der = ultima.temario.filter((f) => f.estado === "derogada").length;
    const av = ultima.avisos.length;
    const dia = new Date(ultima.fecha * 1000).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
    if (der || av) return `<b>${[der ? `${der} derogada${der > 1 ? "s" : ""}` : "", av ? `${av} aviso${av > 1 ? "s" : ""} en lo bajado` : ""].filter(Boolean).join(" · ")}</b> · revisado el ${dia}`;
    return `Todo en vigor · revisado el ${dia}`;
  };
  const marcaBoton = () => (!ultima ? "" : (ultima.temario.some((f) => f.estado === "derogada") || ultima.avisos.length ? "hay-aviso" : "todo-ok"));

  // «Normas de tu institución» (static/portal.js): su resumen en el botón
  let portalE = null;
  const textoPortal = () => {
    if (!portalE?.docs?.length) return "Reglamentos y ordenanzas de su portal de transparencia";
    const n = Object.keys(portalE.temas || {}).length;
    const p = portalE.portales?.length || 0;
    return `<b>${portalE.docs.length} norma${portalE.docs.length === 1 ? "" : "s"}</b>${p > 1 ? ` de ${p} portales` : ""} · ` +
      (n ? `encajan con ${n} tema${n === 1 ? "" : "s"}` : p ? "búscalas por tema" : "documentos sueltos");
  };
  const refrescarPortal = () => {
    if (typeof estadoPortal !== "function") return;
    estadoPortal(convId).then((x) => {
      portalE = x;
      const s = caja.querySelector('[data-panel="portal"] small');
      if (s) s.innerHTML = textoPortal();
    }).catch(() => {});
  };
  refrescarPortal();

  const pintar = () => {
    caja.innerHTML = `
      <div class="consulta-botones">
        <button type="button" class="btn-consulta leyes ${marcaBoton()} ${abierto === "leyes" ? "sel" : ""}" data-panel="leyes">
          <span class="bc-ico">${ico("balanza")}</span>
          <span><b>Revisar leyes</b><small>${estadoBoton()}</small></span>
        </button>
        <button type="button" class="btn-consulta pregunta ${abierto === "pregunta" ? "sel" : ""}" data-panel="pregunta">
          <span class="bc-ico">${ico("chat")}</span>
          <span><b>Pregúntale a tu temario</b><small>Dudas sobre todos tus temas, con la IA</small></span>
        </button>
        ${typeof panelPortal === "function" ? `<button type="button" class="btn-consulta portal ${abierto === "portal" ? "sel" : ""}" data-panel="portal">
          <span class="bc-ico">${ico("edificio")}</span>
          <span><b>Normas de tu institución</b><small>${textoPortal()}</small></span>
        </button>` : ""}
      </div>
      <div class="panel-consulta" id="panelConsulta"></div>`;
    caja.querySelectorAll("[data-panel]").forEach((b) => (b.onclick = () => {
      abierto = abierto === b.dataset.panel ? "" : b.dataset.panel;
      pintar();
      if (abierto === "leyes" && !ultima && !trabajando) revisar();
    }));
    const panel = caja.querySelector("#panelConsulta");
    if (abierto === "leyes") pintarLeyes(panel);
    else if (abierto === "pregunta") pintarPregunta(panel);
    else if (abierto === "portal") panelPortal(panel, convId, conv, abrirTema, alCambiarPortal);
  };
  // al leer el portal o añadir una norma: el botón y los temas abiertos se ponen al día
  const alCambiarPortal = () => {
    refrescarPortal();
    document.querySelectorAll("#listaTemas .portal-tema[data-cargado]").forEach((c) => pintarPortalTema(convId, Number(c.dataset.portalTema), c));
  };

  /* ---------------- Revisar leyes ---------------- */
  const revisar = async () => {
    trabajando = true;
    pintar();
    try {
      ultima = (await api(`${base}/leyes`, { method: "POST" })).revision;
    } catch (e) {
      trabajando = false; pintar();
      const p = caja.querySelector("#panelConsulta");
      if (p) p.insertAdjacentHTML("afterbegin", `<div class="aviso error">${esc(e.message)}</div>`);
      return;
    }
    trabajando = false;
    pintar();
  };

  const chipTema = (n) => `<button type="button" class="chip-tema" data-ir-tema="${n}">Tema ${n}</button>`;
  const enlace = (url, txt) => (url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(txt)} ↗</a>` : esc(txt));
  const sustituta = (s) => (!s ? "" : `<div class="cl-sus">${ico("flecha")}La deroga o deja sin efecto: ${enlace(s.url, s.texto)}${s.detalle ? ` <span class="muted">(en cuanto a ${esc(s.detalle)})</span>` : ""}</div>`);

  const pintarLeyes = (panel) => {
    if (trabajando) {
      panel.innerHTML = `<div class="cl-cargando"><span class="reloj-arena">⏳</span><div><b>Consultando el BOE…</b>
        <div class="muted small">Mira cada ley del temario y las que citan tus apuntes. La primera vez tarda un poco; no gasta IA.</div></div></div>`;
      return;
    }
    if (!ultima) { panel.innerHTML = ""; return; }
    const r = ultima;
    const der = r.temario.filter((f) => f.estado === "derogada");
    const vig = r.temario.filter((f) => f.estado === "vigente");
    const sin = r.temario.filter((f) => f.estado === "sin_boe" || f.estado === "desconocido");
    const citas = r.avisos.filter((a) => a.tipo === "cita_derogada");
    const viejos = r.avisos.filter((a) => a.tipo === "apuntes_viejos");
    const pdfs = r.avisos.filter((a) => a.tipo === "pdf_viejo");
    const dia = new Date(r.fecha * 1000).toLocaleString("es-ES", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
    const agrupar = (lista) => {   // la misma norma en varios temas: una tarjeta con todos sus temas
      const m = new Map();
      lista.forEach((f) => { const k = f.id || f.norma; if (!m.has(k)) m.set(k, { ...f, temas: [] }); m.get(k).temas.push(f.tema); });
      return [...m.values()];
    };

    panel.innerHTML = `
      <div class="cl-resumen">
        <span class="cl-cifra ok">${ico("check")}<b>${agrupar(vig).length}</b> en vigor</span>
        <span class="cl-cifra ${agrupar(der).length ? "mal" : "ok"}">${ico(agrupar(der).length ? "alerta" : "check")}<b>${agrupar(der).length}</b> derogada${agrupar(der).length === 1 ? "" : "s"}</span>
        <span class="cl-cifra gris">${ico("ayuda")}<b>${agrupar(sin).length}</b> sin comprobar</span>
        <span class="cl-cifra azul">${ico("archivo")}<b>${r.avisos.length}</b> aviso${r.avisos.length === 1 ? "" : "s"} en lo bajado</span>
      </div>
      ${r.sin_red ? `<div class="aviso info">No se pudo consultar alguna ley en el BOE (¿sin conexión?). Vuelve a revisar más tarde.</div>` : ""}

      ${der.length ? `<h3 class="cl-h mal">${ico("alerta")}Derogadas: no las estudies como vigentes</h3>
        ${agrupar(der).map((f) => `<div class="cl-item mal">
          <div class="cl-cab">${f.temas.map(chipTema).join("")}<b>${enlace(f.url, f.titulo || f.norma)}</b></div>
          ${f.fecha_derogacion ? `<div class="small muted">Sin vigor desde el ${fechaBoe(f.fecha_derogacion)}</div>` : ""}
          ${sustituta(f.sustituta)}
          <div class="small">Las bases la citan así; si tu tribunal no dice otra cosa, estudia la norma que la sustituye.
            ${f.temas.map((n) => `<button type="button" class="btn btn-fantasma btn-mini" data-rehacer="${n}">${ico("atras")}Rehacer apuntes del tema ${n}</button>`).join("")}</div>
        </div>`).join("")}` : `<div class="cl-bien">${ico("check")}<b>Ninguna ley del temario está derogada.</b></div>`}

      <h3 class="cl-h azul">${ico("archivo")}Lo que ya tienes bajado</h3>
      ${!r.temas_con_apuntes && !pdfs.length ? `<p class="muted small">Aún no tienes apuntes ni PDF bajados: cuando los tengas, esta revisión también los mira.</p>` : ""}
      ${r.temas_con_apuntes && !r.avisos.length ? `<div class="cl-bien">${ico("check")}Tus apuntes (${r.temas_con_apuntes} tema${r.temas_con_apuntes === 1 ? "" : "s"}) no citan leyes derogadas y son posteriores al último cambio de sus leyes.</div>` : ""}
      ${citas.map((a) => `<div class="cl-item mal">
          <div class="cl-cab">${chipTema(a.tema)}<span>Tus apuntes${a.origen.includes("Notebook") ? (a.origen.includes("IA") ? " (de la IA y de Notebook)" : " de Notebook") : " de la IA"} citan una ley <b>derogada</b>:</span></div>
          <div>${enlace(a.url, a.norma)}</div>${sustituta(a.sustituta)}
          <div class="small muted">Puede que solo la mencionen como antecedente; compruébalo.
            ${a.origen.includes("IA") ? `<button type="button" class="btn btn-fantasma btn-mini" data-rehacer="${a.tema}">${ico("atras")}Rehacer apuntes del tema ${a.tema}</button>` : ""}</div>
        </div>`).join("")}
      ${viejos.map((a) => `<div class="cl-item ambar">
          <div class="cl-cab">${chipTema(a.tema)}Apuntes hechos antes del último cambio de la ley</div>
          <div>${enlace(a.url, a.norma)} cambió el <b>${fechaBoe(a.cambio)}</b>; tus apuntes son del ${fechaBoe(a.fecha_archivo)}.</div>
          <div class="small muted">Si el cambio toca lo que entra en el tema, rehazlos.
            <button type="button" class="btn btn-fantasma btn-mini" data-rehacer="${a.tema}">${ico("atras")}Rehacer apuntes del tema ${a.tema}</button></div>
        </div>`).join("")}
      ${pdfs.map((a) => `<div class="cl-item azul">
          <div class="cl-cab">${chipTema(a.tema)}PDF del BOE bajado antes del último cambio</div>
          <div>${enlace(a.url, a.norma)} cambió el <b>${fechaBoe(a.cambio)}</b>; tu PDF es del ${fechaBoe(a.fecha_archivo)}.</div>
          <div class="small muted">Tus subrayados se conservan, pero si cambian las páginas pueden quedar descolocados.
            <button type="button" class="btn btn-fantasma btn-mini" data-rebajar="${esc(a.id)}" data-tema-pdf="${a.tema}">${ico("bajar")}Bajar el PDF nuevo</button></div>
        </div>`).join("")}

      ${sin.length ? `<h3 class="cl-h gris">${ico("ayuda")}Sin comprobar (no están en el BOE consolidado) ${ayudaIco("Normas autonómicas que solo están en su boletín, normas europeas, guías técnicas… La app no puede revisarlas: compruébalas en su fuente oficial.", "Sin comprobar")}</h3>
        ${agrupar(sin).map((f) => `<div class="cl-item gris"><div class="cl-cab">${f.temas.map(chipTema).join("")}${enlace(f.url, f.norma)}</div></div>`).join("")}` : ""}

      ${vig.length ? `<details class="cl-vigor"><summary>${ico("check")}En vigor (${agrupar(vig).length})</summary>
        ${agrupar(vig).map((f) => `<div class="cl-item ok"><div class="cl-cab">${f.temas.map(chipTema).join("")}${enlace(f.url, f.titulo || f.norma)}</div>
          ${f.cambio ? `<div class="small muted">Último cambio de su texto: ${fechaBoe(f.cambio)}</div>` : ""}</div>`).join("")}
      </details>` : ""}

      <div class="cl-pie"><span class="muted small">Revisado con el BOE el ${esc(dia)} · sin IA</span>
        <button type="button" class="btn btn-sec" data-revisar>${ico("atras")}Volver a revisar</button></div>`;

    panel.querySelectorAll("[data-ir-tema]").forEach((b) => (b.onclick = () => abrirTema(Number(b.dataset.irTema))));
    panel.querySelector("[data-revisar]").onclick = revisar;
    panel.querySelectorAll("[data-rehacer]").forEach((b) => (b.onclick = async () => {
      const n = Number(b.dataset.rehacer);
      if (!confirm(`¿Rehacer con la IA los apuntes del tema ${n}?\n\nLa IA parte del enunciado del tema en las bases y sabrá qué leyes están derogadas o han cambiado. Tus apuntes de Notebook no se tocan. Tarda uno o dos minutos.`)) return;
      panel.querySelectorAll(`[data-rehacer="${n}"]`).forEach((x) => { x.disabled = true; x.innerHTML = `<span class="reloj-arena">⏳</span>Rehaciendo el tema ${n}…`; });
      try {
        await api(`${base}/temas/${n}/rehacer-apuntes`, { method: "POST" });
        panel.querySelectorAll(`[data-rehacer="${n}"]`).forEach((x) => { x.classList.add("hecho"); x.innerHTML = `${ico("check")}Tema ${n} rehecho`; });
      } catch (e) {
        alert(e.message);
        panel.querySelectorAll(`[data-rehacer="${n}"]`).forEach((x) => { x.disabled = false; x.innerHTML = `${ico("atras")}Rehacer apuntes del tema ${n}`; });
      }
    }));
    panel.querySelectorAll("[data-rebajar]").forEach((b) => (b.onclick = async () => {
      b.disabled = true;
      b.innerHTML = `<span class="reloj-arena">⏳</span>Bajando…`;
      try {
        await api(`${base}/pdf/${encodeURIComponent(b.dataset.rebajar)}`, { method: "DELETE" });
        await api(`${base}/temas/${b.dataset.temaPdf}/pdfs`, { method: "POST" });
        b.classList.add("hecho");
        b.innerHTML = `${ico("check")}Bajándose: lo verás en el tema`;
      } catch (e) { alert(e.message); b.disabled = false; b.innerHTML = `${ico("bajar")}Bajar el PDF nuevo`; }
    }));
  };

  /* ---------------- Pregúntale a tu temario ---------------- */
  const EJEMPLOS = ["¿Hay leyes derogadas en todo el temario?", "¿Qué temas tratan de plazos?",
    `¿En qué se diferencian el tema 1 y el tema 2?`];
  const formato = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
    .split(/\n/).map((l) => (/^\s*[-•*]\s+/.test(l) ? `<li>${l.replace(/^\s*[-•*]\s+/, "")}</li>` : l ? `<p>${l}</p>` : ""))
    .join("").replace(/(<li>.*?<\/li>)+/g, (m) => `<ul>${m}</ul>`);

  const pintarPregunta = (panel) => {
    panel.innerHTML = `
      <div class="cp-caja">
        <textarea id="cpTexto" rows="2" maxlength="600" placeholder="Escribe tu duda sobre el temario…"></textarea>
        <button type="button" class="btn btn-pregunta" id="cpEnviar">${ico("chat")}Preguntar</button>
      </div>
      <div class="cp-ejemplos">${EJEMPLOS.map((e) => `<button type="button" class="chip" data-ejemplo="${esc(e)}">${esc(e)}</button>`).join("")}</div>
      ${ayudaLinea("Contesta solo con tus apuntes y la revisión de leyes del BOE: si no lo encuentra, te lo dice. Usa tu IA.", "¿De dónde saca la respuesta?", "Pregúntale a tu temario")}
      <div id="cpRespuestas">${historial.map(tarjetaRespuesta).join("")}</div>`;
    const t = panel.querySelector("#cpTexto");
    panel.querySelectorAll("[data-ejemplo]").forEach((b) => (b.onclick = () => { t.value = b.dataset.ejemplo; t.focus(); }));
    t.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); enviar(); } });
    const enviar = async () => {
      const q = t.value.trim();
      if (q.length < 3) { t.focus(); return; }
      const btn = panel.querySelector("#cpEnviar");
      btn.disabled = true;
      btn.innerHTML = `<span class="reloj-arena">⏳</span>Pensando…`;
      try {
        const r = await api(`${base}/preguntar`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pregunta: q }) });
        historial.unshift({ q, ...r });
        historial = historial.slice(0, 10);
        t.value = "";
      } catch (e) {
        historial.unshift({ q, error: e.message });
      }
      btn.disabled = false;
      btn.innerHTML = `${ico("chat")}Preguntar`;
      panel.querySelector("#cpRespuestas").innerHTML = historial.map(tarjetaRespuesta).join("");
      activarRespuestas(panel);
    };
    panel.querySelector("#cpEnviar").onclick = enviar;
    activarRespuestas(panel);
  };
  const tarjetaRespuesta = (h) => `
    <div class="cp-resp ${h.error ? "error" : h.encontrado === false ? "dudosa" : ""}">
      <div class="cp-q">${ico("chat")}${esc(h.q)}</div>
      ${h.error ? `<div class="aviso error">${esc(h.error)}</div>` : `
        <div class="cp-a">${formato(h.respuesta)}</div>
        ${h.temas?.length ? `<div class="cp-temas"><span class="muted small">Míralo en:</span>${h.temas.map(chipTema).join("")}</div>` : ""}
        <div class="muted small">${h.sin_apuntes ? "Aún no tienes apuntes: solo ha visto el índice del temario y la revisión de leyes."
          : `Ha leído ${h.fragmentos} de ${h.total_fragmentos} trozos de tus apuntes${h.fragmentos < h.total_fragmentos ? " (los que tienen que ver con tu pregunta)" : ""}.`}
          ${h.encontrado === false ? " <b>No lo ha encontrado en tus apuntes.</b>" : ""}</div>`}
    </div>`;
  const activarRespuestas = (panel) => panel.querySelectorAll("#cpRespuestas [data-ir-tema]")
    .forEach((b) => (b.onclick = () => abrirTema(Number(b.dataset.irTema))));

  pintar();
}
