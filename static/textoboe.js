"use strict";
/* © VicH. · autor y propietario. Todos los derechos reservados. */
/* ===== Temario › cada tema › «La letra de la ley en tus preguntas» (app/textoboe.py)
   Añade a los apuntes del tema el texto oficial vigente del BOE (la parte de la ley que es de ese tema) y enseña
   qué entró y qué se quedó fuera. Las preguntas de los tests salen después también de ese texto. ===== */

const _TB_COMO = {
  citados: "los artículos que dice el título del tema",
  encaja: "elegidos por las palabras del título del tema (puede sobrar o faltar algún artículo: revísalo abajo)",
  entera: "la ley entera (el tema no dice una parte concreta)",
};

function _tbAyuda() {
  return ayudaIco(`<p>Sin esto, las preguntas de este tema salen de los <b>apuntes</b> (los de la IA y lo que hayas añadido).
    Los apuntes resumen: algún plazo, cifra o excepción de la ley puede no estar.</p>
    <p>Al pulsar <b>«Añadir el texto de la ley»</b> la app baja del BOE el <b>texto vigente</b> de las normas de este tema,
    se queda con <b>la parte que es del tema</b> y la añade a tus apuntes. Desde entonces las preguntas salen también de la
    <b>letra de la ley</b>, palabra por palabra.</p>
    <p><b>Siempre se queda fuera:</b> el preámbulo (la exposición de motivos), las notas de «modificado por…», las versiones
    antiguas y las imágenes. Las normas que no están en el BOE (ordenanzas, muchas autonómicas) tampoco: añádelas con
    «Documento suelto» en <b>Normas de tu institución</b>.</p>
    <p>Con una IA gratuita de poco margen (Groq, OpenRouter) cada test usa solo un trozo del texto; el siguiente test sigue por
    donde se quedó el anterior, así que en varios tests se repasa todo.</p>`, "La letra de la ley en tus preguntas");
}

// Apuntes que la IA escribió de memoria (sin internet): qué no tenía seguro. Eso no se pregunta en los tests.
function _tbMemoria(m, conLey, hecho) {
  if (!m || (hecho && !m.dudas.length && !m.antiguos)) return "";
  const remedio = conLey ? (hecho ? "Compruébalo en el texto de la ley que has añadido." : "Añade aquí debajo el texto de la ley y las preguntas saldrán también de él.")
    : "Añade el texto oficial con «Buscar material de este tema» o «Mis apuntes y archivos», aquí debajo.";
  return `<div class="tb-memoria">
    <div class="tb-mcab">${ico("alerta")}<b>La IA escribió estos apuntes de memoria</b>${ayudaIco(`<p>Tu IA gratuita no puede buscar en
      internet: escribe lo que sabe. Por eso se le pide que <b>no adivine</b>: lo que no tiene seguro lo marca para comprobarlo.</p>
      <p>Lo marcado <b>no se pregunta</b> en los tests ni sale en los audios. Lo más seguro es añadir el <b>texto oficial</b> del tema.</p>`, "Apuntes de memoria")}</div>
    ${m.antiguos ? `<p class="small">Son de antes de que la IA marcara lo que no tiene seguro. Puede haber datos sin confirmar: rehazlos.</p>
      <button class="btn btn-sec btn-peq" data-tb-rehacer>${ico("atras")}Rehacer los apuntes</button>`
    : m.dudas.length ? `<details><summary class="small"><b>${m.dudas.length} ${m.dudas.length > 1 ? "cosas" : "cosa"} por comprobar</b> (no se ${m.dudas.length > 1 ? "preguntan" : "pregunta"} en los tests)</summary>
      <ul class="small">${m.dudas.map((d) => `<li>${esc(d)}</li>`).join("")}</ul></details>` : ""}
    <p class="small">${remedio}</p></div>`;
}

async function pintarBoeTema(convId, n, caja) {
  caja.onclick = (ev) => ev.stopPropagation();
  caja.onkeydown = (ev) => ev.stopPropagation();
  const url = `/api/convocatorias/${encodeURIComponent(convId)}/temas/${n}/texto-boe`;
  let e;
  try { e = await api(url); } catch { caja.innerHTML = ""; return; }
  const activarRehacer = () => {
    const b = caja.querySelector("[data-tb-rehacer]");
    if (b) b.onclick = async () => {
      if (!confirm(`¿Rehacer con la IA los apuntes del tema ${n}?\n\nLo que hayas añadido tú no se toca. Tarda uno o dos minutos.`)) return;
      b.disabled = true;
      b.innerHTML = `<span class="spinner peq"></span> Rehaciendo…`;
      try {
        await api(`/api/convocatorias/${encodeURIComponent(convId)}/temas/${n}/rehacer-apuntes`, { method: "POST" });
        e = await api(url);
        pintar();
      } catch (err) { b.disabled = false; b.textContent = "Rehacer los apuntes"; alert(err.message); }
    };
  };
  const pintar = (aviso = "") => {
    const conBoe = (e.normas || []).filter((x) => x.id && !x.derogada);
    const h = e.anadido, memoria = _tbMemoria(e.memoria, conBoe.length > 0, !!h);
    if (!conBoe.length && !h) { caja.innerHTML = memoria; activarRehacer(); return; }
    caja.innerHTML = `${memoria}
      <div class="tb-caja${h ? " hecho" : ""}">
        <div class="tb-cab">${ico("balanza")}<b>La letra de la ley en tus preguntas</b>${_tbAyuda()}</div>
        ${h ? _tbInforme(h) : `
          <p class="small tb-intro">Ahora las preguntas salen de los apuntes. Añade el texto oficial del BOE de
            ${conBoe.map((x) => `<b>${esc(x.texto)}</b>`).join(", ")}</p>`}
        <div class="tb-botones">
          ${h ? `<button class="btn btn-sec btn-peq" data-tb="anadir" title="Vuelve a bajar el texto vigente (por si la ley ha cambiado)">${ico("bajar")}Volver a traer</button>
                 <button class="btn btn-fantasma btn-peq" data-tb="quitar">${ico("papelera")}Quitar el texto de la ley</button>`
              : `<button class="btn btn-ley" data-tb="anadir">${ico("balanza")}Añadir el texto de la ley</button>`}
        </div>
        <p class="small tb-aviso" aria-live="polite">${aviso}</p>
      </div>`;
    activarRehacer();
    caja.querySelectorAll("[data-tb]").forEach((b) => b.onclick = async () => {
      const accion = b.dataset.tb, av = caja.querySelector(".tb-aviso");
      if (accion === "quitar" && !confirm("¿Quitar de los apuntes de este tema el texto de la ley? Lo demás que hayas añadido se queda.")) return;
      caja.querySelectorAll("[data-tb]").forEach((x) => x.disabled = true);
      av.innerHTML = accion === "anadir" ? `<span class="spinner peq"></span> Leyendo el BOE… (unos segundos por ley)` : "Quitando…";
      try {
        e = await api(url, { method: accion === "anadir" ? "POST" : "DELETE" });
        pintar(accion === "anadir" ? (e.ok ? "✓ Hecho. Los próximos tests de este tema ya preguntan también por la letra de la ley."
          : "No se ha podido añadir ninguna ley: mira el motivo arriba.") : "Quitado. Las preguntas vuelven a salir solo de los apuntes.");
        // la lista «Mis archivos y apuntes» del tema cambia: se vuelve a pintar si está a la vista
        const mis = caja.closest(".tema")?.querySelector(".mis-archivos[data-cargado]");
        if (mis && typeof pintarMisArchivos === "function") pintarMisArchivos(convId, n, mis);
      } catch (err) {
        caja.querySelectorAll("[data-tb]").forEach((x) => x.disabled = false);
        av.textContent = err.message;
      }
    });
  };
  pintar();
}

function _tbInforme(h) {
  const fecha = h.fecha ? new Date(h.fecha + "T12:00").toLocaleDateString("es-ES") : "";
  const filas = (h.normas || []).map((x) => {
    if (x.estado !== "ok") return `<div class="tb-norma no"><b>${esc(x.norma)}</b><span class="small">No añadida: ${esc(x.motivo || "")}</span></div>`;
    const siempre = ["el preámbulo", x.notas ? `${x.notas} notas de «modificado por…»` : "", "las versiones antiguas",
      x.imagenes ? `${x.imagenes} ${x.imagenes > 1 ? "imágenes" : "imagen"}` : ""].filter(Boolean).join(", ");
    return `<div class="tb-norma">
      <b>${esc(x.norma)}</b>
      <div class="tb-dentro"><span class="tb-et si">${ico("check")}Incluye</span>
        <span><b>${esc(x.incluye)}</b> · ${Number(x.palabras || 0).toLocaleString("es-ES")} palabras<br>
        <span class="muted small">${esc(_TB_COMO[x.como] || "")}</span>
        ${x.capitulos?.length ? `<br><span class="muted small">${x.capitulos.slice(0, 5).map(esc).join(" · ")}${x.capitulos.length > 5 ? ` · y ${x.capitulos.length - 5} más` : ""}</span>` : ""}</span></div>
      <div class="tb-dentro"><span class="tb-et no">${ico("cerrar")}Deja fuera</span>
        <span>${x.fuera_tema ? `De otros temas: ${esc(x.fuera_tema)}.<br>` : ""}
        ${x.fuera_largo ? `Por tamaño (la parte de este tema es muy larga): ${esc(x.fuera_largo)}.<br>` : ""}
        <span class="muted small">Siempre: ${esc(siempre)}.</span></span></div>
    </div>`;
  }).join("");
  const sin = (h.sin_boe || []).map((x) => `<div class="tb-norma no"><b>${esc(x.norma)}</b><span class="small">No añadida: ${esc(x.motivo)}.
    Si la necesitas, añádela con «Documento suelto» en Normas de tu institución.</span></div>`).join("");
  return `<p class="small tb-intro">${ico("check")}Añadido${fecha ? ` el ${fecha}` : ""}: las preguntas de este tema salen también de este texto.</p>${filas}${sin}`;
}
