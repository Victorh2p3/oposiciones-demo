/* Exámenes de años anteriores (ficha de la convocatoria): buscarlos, importar su PDF (y la plantilla si va aparte),
   hacerlos como test y ver qué temas caen más.  © VicH. · autor y propietario. */
async function pintarExamenes(convId) {
  const caja = $("#examenesReales");
  if (!caja) return;
  const base = `/api/convocatorias/${encodeURIComponent(convId)}/examenes`;
  let L;
  try { L = await api(base); } catch { caja.remove(); return; }
  const top = L.temas.slice(0, 8), max = Math.max(1, ...top.map((t) => t.preguntas));
  const plantilla = (x) => !x.sin_plantilla ? "con plantilla oficial"
    : x.orientativa ? "sin plantilla: respuestas de la IA, nota orientativa"
      : `${x.sin_plantilla} sin respuesta oficial (no cuenta${x.sin_plantilla > 1 ? "n" : ""} en la nota)`;
  // Cuánto restaba cada fallo en AQUEL examen: lo dice su PDF o se pregunta (no se supone que sea lo de tus bases)
  const cuanto = (x) => x.penal === "0" ? "los fallos no restan" : `cada fallo resta ${esc(x.penal)}`;
  const deDonde = { examen: "lo dice el examen", "tú": "lo has puesto tú", bases: "como en tus bases" };
  const penalEx = (x, abierto) => x.penal != null && !abierto
    ? `<div class="penal-ex small">${ico("check")}<span>En este examen <b>${cuanto(x)}</b> <span class="muted">(${deDonde[x.penal_de] || ""})</span></span>
        <button class="btn btn-fantasma btn-peq" data-cambiar-penal="${esc(x.id)}">Cambiar</button></div>`
    : `<div class="penal-ex falta"><b>${ico("alerta")}¿Cuánto restaba cada fallo en este examen?</b>
        <p class="small">${x.penal == null ? "No consta. " : ""}Suele estar en la portada del cuestionario o en las bases de aquel año.</p>
        <div class="segmentado">${[...PENALES_TXT, ["bases", "No lo sé: como en mis bases"]].map(([k, l]) =>
          `<button data-penal="${k}" data-ex="${esc(x.id)}" class="${x.penal != null && (x.penal_de === "bases" ? "bases" : x.penal) === k ? "sel" : ""}">${l}</button>`).join("")}</div></div>`;
  caja.innerHTML = `
    <h2 class="tit-ex h-ico" style="--h:#d9546c">${ico("archivo")}Exámenes de otros años ${ayudaIco("Practicar con exámenes reales es la mejor forma de saber cómo pregunta el tribunal. No salen en el BOE: cada organismo los cuelga (si lo hace) en su web o sede electrónica.", "Exámenes de otros años")}</h2>

    <div class="etiqueta paso-ex"><span class="paso-n" style="--p:#3b7dd8">1</span>Búscalos</div>
    <div class="botones-ex">${L.busquedas.map((b) => `<a class="btn btn-sec" href="${esc(b.url)}" target="_blank" rel="noopener">${ico("buscar")}${esc(b.texto)}</a>`).join("")}</div>

    <div class="etiqueta paso-ex"><span class="paso-n" style="--p:#8b6cf0">2</span>Sube el PDF del examen</div>
    <div class="botones-ex">
      <label class="btn btn-sec">${ico("subir")}<span id="exNom">Elegir examen (PDF)</span><input type="file" id="exPdf" accept="application/pdf,.pdf" hidden></label>
      <label class="btn btn-fantasma">${ico("lista")}<span id="exPlNom">Plantilla de respuestas (opcional)</span><input type="file" id="exPl" accept="application/pdf,.pdf" hidden></label>
      <button class="btn btn-primario" id="exSubir" disabled>Importar</button>
    </div>
    ${ayudaLinea("<p>Si la plantilla de respuestas va en otro PDF, súbela también: es lo que dice cuál es la respuesta buena.</p><p>Sin ella, la IA propone la respuesta y puede equivocarse. Por eso:</p><ul><li>Las preguntas <b>sin respuesta oficial no cuentan en la nota</b>.</li><li>Si <b>ninguna</b> la tiene, la nota es solo <b>orientativa</b> y no cuenta para saber si estás preparado.</li></ul>", "¿Y la plantilla de respuestas?")}
    <p id="exEstado" class="small"></p>

    ${L.examenes.length ? `<div class="etiqueta paso-ex"><span class="paso-n" style="--p:#2f9e6e">3</span>Hazlos · tus exámenes</div>
    <div class="lista-ex">${L.examenes.map((x) => `
      <div class="item-ex${x.sin_plantilla ? " sin-pl" : ""}">
        <div>${x.anio ? `<span class="anio-ex">${esc(x.anio)}</span>` : ""}<b>${esc(x.titulo)}</b>
          <div class="muted small">${x.preguntas} preguntas${x.reserva ? ` + ${x.reserva} de reserva` : ""}${x.anuladas ? ` · ${x.anuladas} anulada${x.anuladas > 1 ? "s" : ""}` : ""} · ${plantilla(x)}</div></div>
        <div class="acciones-ex">
          <button class="btn btn-primario" data-hacer="${esc(x.id)}" ${x.penal == null ? 'disabled title="Antes di cuánto restaba cada fallo"' : ""}>${ico("diana")}Hacer</button>
          <button class="btn btn-fantasma" data-borrar-ex="${esc(x.id)}" title="Borrar este examen" aria-label="Borrar">✕</button>
        </div>
        <div class="penal-caja" data-penal-de="${esc(x.id)}">${penalEx(x)}</div>
      </div>`).join("")}</div>` : ""}

    ${top.length ? `<div class="etiqueta paso-ex"><span class="paso-n" style="--p:#d9546c">${ico("rayo")}</span>Lo que más cae · ${L.total} preguntas de ${L.examenes.length} examen${L.examenes.length > 1 ? "es" : ""}</div>
    <div class="cae">${top.map((t) => `
      <div class="cae-fila"><div class="cae-tit"><b>${t.tema ? `Tema ${t.tema}` : "Otros"}</b> <span class="muted">${esc(t.titulo)}</span></div>
        <div class="pista"><i style="width:${(100 * t.preguntas) / max}%;background:${t.preguntas / max > 0.66 ? "var(--danger)" : t.preguntas / max > 0.33 ? "var(--warn)" : "#3b7dd8"}"></i></div>
        <span class="muted small">${t.preguntas} · ${String(t.porcentaje).replace(".", ",")} %</span></div>`).join("")}</div>` : ""}`;

  const nombre = (inp, span, defecto) => inp.addEventListener("change", () => {
    $(span).textContent = inp.files[0]?.name || defecto;
    $("#exSubir").disabled = !$("#exPdf").files[0];
  });
  nombre($("#exPdf"), "#exNom", "Elegir examen (PDF)");
  nombre($("#exPl"), "#exPlNom", "Plantilla de respuestas (opcional)");

  $("#exSubir").onclick = async () => {
    const fd = new FormData();
    fd.append("archivo", $("#exPdf").files[0]);
    if ($("#exPl").files[0]) fd.append("plantilla", $("#exPl").files[0]);
    $("#exSubir").disabled = true;
    $("#exEstado").style.color = "";
    $("#exEstado").textContent = "La IA está leyendo el examen y su plantilla… Puede tardar 1–3 minutos; no cierres la app.";
    try {
      const x = await api(base, { method: "POST", body: fd });
      await pintarExamenes(convId);
      $("#exEstado").textContent = `Importado: ${x.titulo}${x.anio ? ` (${x.anio})` : ""}, ${x.preguntas} preguntas. Pulsa «Hacer» para practicarlo.`;
    } catch (e) {
      $("#exEstado").style.color = "var(--danger)";
      $("#exEstado").textContent = e.message;
      $("#exSubir").disabled = false;
    }
  };
  const activarPenal = () => {
    caja.querySelectorAll("[data-cambiar-penal]").forEach((b) => (b.onclick = () => {
      const x = L.examenes.find((y) => y.id === b.dataset.cambiarPenal);
      caja.querySelector(`[data-penal-de="${CSS.escape(x.id)}"]`).innerHTML = penalEx(x, true);
      activarPenal();
    }));
    caja.querySelectorAll("[data-penal]").forEach((b) => (b.onclick = async () => {
      const est = $("#exEstado");
      est.textContent = "";
      try {
        await api(`${base}/${encodeURIComponent(b.dataset.ex)}`, {
          method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ penal: b.dataset.penal }) });
        await pintarExamenes(convId);
      } catch (e) {   // el aviso, junto a los botones que se han tocado
        let p = b.closest(".penal-ex").querySelector(".penal-error");
        if (!p) { p = document.createElement("p"); p.className = "penal-error small"; b.closest(".penal-ex").append(p); }
        p.textContent = e.message;
      }
    }));
  };
  activarPenal();
  caja.querySelectorAll("[data-hacer]").forEach((b) => (b.onclick = async () => {
    b.disabled = true;
    try {
      const d = await api(`${base}/${encodeURIComponent(b.dataset.hacer)}/practicar`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      location.hash = "#/practicar/" + d.id;
    } catch (e) { b.disabled = false; $("#exEstado").style.color = "var(--danger)"; $("#exEstado").textContent = e.message; }
  }));
  caja.querySelectorAll("[data-borrar-ex]").forEach((b) => (b.onclick = async () => {
    if (!confirm("¿Borrar este examen importado? Tus resultados de cuando lo hiciste se conservan.")) return;
    await api(`${base}/${encodeURIComponent(b.dataset.borrarEx)}`, { method: "DELETE" });
    pintarExamenes(convId);
  }));
}
