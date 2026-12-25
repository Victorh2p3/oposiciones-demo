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
    antiguas y las imágenes.</p>
    <p><b>Decretos y órdenes de Canarias</b> que no están en el BOE: si tu oposición es de Canarias, la app los busca en
    <b>Juriscan</b> (la base de normas del Gobierno de Canarias) y coge su texto consolidado o, si nadie los ha cambiado, el del
    <b>BOC</b>. Si la norma está derogada, ha cambiado sin texto consolidado o hay duda de cuál es, no la añade y te dice por qué.</p>
    <p>Las demás (ordenanzas, normas de otras comunidades que no estén en el BOE): añádelas con «Documento suelto» en
    <b>Normas de tu institución</b>.</p>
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

/* Normas de Canarias con texto consolidado en PDF: se baja, se lee aquí con pdf.js y se manda el texto (app/juriscan.py). */
async function _tbLeerCanarias(url, e, avisar) {
  for (const x of (e.anadido?.normas || []).filter((y) => y.estado === "leer")) {
    const corto = x.norma.split(",")[0];
    avisar(`Bajando el texto oficial de ${corto}…`);
    try {
      const resp = await fetch(`${url}/${x.jid}/pdf`);
      if (!resp.ok) throw new Error((await resp.json().catch(() => ({}))).detail || "No se ha podido bajar el PDF.");
      const f = new File([await resp.blob()], "norma.pdf", { type: "application/pdf" });
      const texto = await textoDePdf(f, (i, tot) => avisar(`Leyendo ${corto}: página ${i} de ${tot}…`), "\f");
      const r = await api(`${url}/${x.jid}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ texto }) });
      e = { ...r, ok: e.ok || r.ok };
    } catch (err) {
      e.anadido.normas = e.anadido.normas.map((y) => (y.jid === x.jid ? { ...y, motivo: `${err.message} Pulsa «Volver a traer» para probar otra vez` } : y));
    }
  }
  return e;
}

/* Lo que se está trayendo ahora, por tema: la lista del Temario se puede repintar a mitad (llegan normas, audios…) y el
   recuadro nuevo tiene que seguir enseñando el avance y el resultado. */
const _tbCurso = new Map();

async function pintarBoeTema(convId, n, caja, avisoFinal = "") {
  caja.onclick = (ev) => ev.stopPropagation();
  caja.onkeydown = (ev) => ev.stopPropagation();
  const url = `/api/convocatorias/${encodeURIComponent(convId)}/temas/${n}/texto-boe`;
  const curso = _tbCurso.get(url);
  if (curso) {
    curso.caja = caja;
    caja.innerHTML = `<div class="tb-caja"><div class="tb-cab">${ico("balanza")}<b>La letra de la ley en tus preguntas</b></div>
      <p class="small tb-aviso" aria-live="polite">${curso.aviso}</p></div>`;
    return;
  }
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
    const conBoe = (e.normas || []).filter((x) => (x.id && !x.derogada) || x.canarias);
    const hayBoe = conBoe.some((x) => x.id), hayCan = conBoe.some((x) => x.canarias);
    const fuente = [hayBoe ? "del BOE" : "", hayCan ? "del Gobierno de Canarias" : ""].filter(Boolean).join(" y ");
    const h = e.anadido, memoria = _tbMemoria(e.memoria, conBoe.length > 0, !!h);
    if (!conBoe.length && !h) { caja.innerHTML = memoria; activarRehacer(); return; }
    caja.innerHTML = `${memoria}
      <div class="tb-caja${h ? " hecho" : ""}">
        <div class="tb-cab">${ico("balanza")}<b>La letra de la ley en tus preguntas</b>${_tbAyuda()}</div>
        ${h ? _tbInforme(h) : `
          <p class="small tb-intro">Ahora las preguntas salen de los apuntes. Añade el texto oficial (${fuente}) de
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
      const accion = b.dataset.tb;
      if (accion === "quitar" && !confirm("¿Quitar de los apuntes de este tema el texto de la ley? Lo demás que hayas añadido se queda.")) return;
      caja.querySelectorAll("[data-tb]").forEach((x) => x.disabled = true);
      const c = { caja, aviso: "" };
      const avisar = (html) => { c.aviso = html; const av = c.caja.querySelector(".tb-aviso"); if (av) av.innerHTML = html; };
      _tbCurso.set(url, c);
      avisar(accion === "anadir" ? `<span class="spinner peq"></span> Buscando el texto oficial… (unos segundos por norma)` : "Quitando…");
      try {
        e = await api(url, { method: accion === "anadir" ? "POST" : "DELETE" });
        if (accion === "anadir") {
          e = await _tbLeerCanarias(url, e, (t) => avisar(`<span class="spinner peq"></span> ${esc(t)}`));
        }
        _tbCurso.delete(url);
        const fin = (accion === "anadir" ? (e.ok ? "✓ Hecho. Los próximos tests de este tema ya preguntan también por la letra de la ley."
          : "No se ha podido añadir ninguna ley: mira el motivo arriba.") : "Quitado. Las preguntas vuelven a salir solo de los apuntes.");
        if (c.caja === caja) pintar(fin);
        else pintarBoeTema(convId, n, c.caja, fin);      // la lista se repintó mientras tanto
        // la lista «Mis archivos y apuntes» del tema cambia: se vuelve a pintar si está a la vista
        const mis = c.caja.closest(".tema")?.querySelector(".mis-archivos[data-cargado]");
        if (mis && typeof pintarMisArchivos === "function") pintarMisArchivos(convId, n, mis);
      } catch (err) {
        _tbCurso.delete(url);
        if (c.caja === caja) {
          caja.querySelectorAll("[data-tb]").forEach((x) => x.disabled = false);
          avisar(esc(err.message));
        } else pintarBoeTema(convId, n, c.caja, esc(err.message));
      }
    });
  };
  pintar(avisoFinal);
}

function _tbInforme(h) {
  const fecha = h.fecha ? new Date(h.fecha + "T12:00").toLocaleDateString("es-ES") : "";
  const ficha = (x) => (x.enlace ? ` <a href="${esc(x.enlace)}" target="_blank" rel="noopener">Ver su ficha ↗</a>` : "");
  const filas = (h.normas || []).map((x) => {
    if (x.estado !== "ok") return `<div class="tb-norma no"><b>${esc(x.norma)}</b><span class="small">No añadida: ${esc(x.motivo || "")}.${ficha(x)}</span></div>`;
    const siempre = ["el preámbulo", x.notas ? `${x.notas} notas de «modificado por…»` : "", "las versiones antiguas",
      x.imagenes ? `${x.imagenes} ${x.imagenes > 1 ? "imágenes" : "imagen"}` : ""].filter(Boolean).join(", ");
    return `<div class="tb-norma">
      <b>${esc(x.norma)}</b>
      ${x.fuente ? `<span class="small muted">${esc(x.fuente)}.${ficha(x)}</span>` : ""}
      ${x.aviso ? `<div class="tb-ojo small">${ico("alerta")}<span>${esc(x.aviso)}</span></div>` : ""}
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
  const algo = (h.normas || []).some((x) => x.estado === "ok");
  return `<p class="small tb-intro">${algo ? `${ico("check")}Añadido${fecha ? ` el ${fecha}` : ""}: las preguntas de este tema salen también de este texto.`
    : `${ico("alerta")}No se ha podido añadir ninguna norma. Las preguntas siguen saliendo de los apuntes.`}</p>${filas}${sin}`;
}
