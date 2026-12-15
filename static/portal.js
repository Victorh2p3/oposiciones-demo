/* Temario › «Normas de tu institución»: ordenanzas, reglamentos… del portal de transparencia del Cabildo, Ayuntamiento,
   Diputación… que convoca. Servidor: app/portal.py.
   - panelPortal(panel, convId, conv, abrirTema, alCambiar): el panel del tercer botón grande del Temario (static/consulta.js):
     uno o varios portales y «documentos sueltos» (el enlace de una norma concreta: PDF, Word, .odt o página web).
   - pintarPortalTema(convId, n, caja): dentro de cada tema, las normas de la institución que encajan con él.
   «Añadir» las guarda en «Mis apuntes y archivos» del tema (los tests sacan preguntas de ahí). Si el portal solo da PDF,
   se lee aquí con pdf.js (textoDePdf, static/pdfs.js), igual que un PDF tuyo.
   © VicH. · autor y propietario. Todos los derechos reservados. */

const _portalCache = {};
function estadoPortal(convId, forzar) {
  if (forzar || !_portalCache[convId]) {
    _portalCache[convId] = api(`/api/convocatorias/${encodeURIComponent(convId)}/portal`)
      .catch((e) => { delete _portalCache[convId]; throw e; });
  }
  return _portalCache[convId];
}

/* Añade la norma d al tema n. avisar(texto) enseña el avance. */
async function anadirDelPortal(convId, n, d, avisar = () => {}) {
  const base = `/api/convocatorias/${encodeURIComponent(convId)}`;
  avisar("Bajando del portal…");
  const r = await api(`${base}/temas/${n}/portal/${d.i}`, { method: "POST" });
  await _ptSiPdf(convId, n, d, r, avisar);
  delete _portalCache[convId];   // para que salga como añadida
  return true;
}

/* Documento suelto: su enlace, al tema n. Devuelve {i, origen}. */
async function anadirSuelto(convId, n, url, avisar = () => {}) {
  const base = `/api/convocatorias/${encodeURIComponent(convId)}`;
  avisar("Abriendo el enlace…");
  const r = await api(`${base}/portal/suelto`, { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url, tema: n }) });
  const titulo = (r.origen || "").replace(/^Documento:\s*/, "") || "documento";
  try { await _ptSiPdf(convId, n, { i: r.i, titulo }, r, avisar); }
  finally { delete _portalCache[convId]; }   // aunque falle la lectura, ya está en la lista
  return r;
}

/* Si el servidor no puede sacar el texto (solo hay PDF), se lee aquí con pdf.js y se manda como texto. */
async function _ptSiPdf(convId, n, d, r, avisar) {
  const base = `/api/convocatorias/${encodeURIComponent(convId)}`;
  if (r.necesita_pdf) {
    const resp = await fetch(`${base}/portal/${d.i}/archivo`);
    if (!resp.ok) {
      let m = "";
      try { m = (await resp.json()).detail; } catch { /* no es JSON */ }
      throw new Error(m || "No se ha podido bajar el PDF del portal.");
    }
    const f = new File([await resp.blob()], `${d.titulo.slice(0, 80)}.pdf`, { type: "application/pdf" });
    let paginas = 0;
    const t = await textoDePdf(f, (i, tot) => { paginas = tot; avisar(`Leyendo el PDF: página ${i} de ${tot}…`); });
    const fd = new FormData();
    if (t.replace(/\s+/g, "").length < 40 * Math.max(1, Math.min(paginas, 5))) {
      if (!confirm(`«${d.titulo}» es un PDF escaneado: es una imagen y no tiene texto que leer aquí.\n\n¿Leerlo con la IA? ` +
        "Usa Gemini o Claude (las que leen PDF), gasta parte de su cupo y tarda un poco.")) {
        throw new Error("No se ha añadido (el PDF es escaneado).");
      }
      avisar("La IA está leyendo el PDF… (puede tardar un par de minutos)");
      fd.append("archivo", f);
      fd.append("con_ia", "1");
    } else fd.append("texto", t);
    fd.append("origen", r.origen);
    await api(`${base}/temas/${n}/mis-apuntes`, { method: "POST", body: fd });
  }
}

const _PT_FMT = { doc: "ODT", odt: "ODT", html: "WEB" };
const _ptFormatos = (d) => d.formatos.map((f) => `<span class="pt-fmt">${_PT_FMT[f] || f.toUpperCase()}</span>`).join("");
const _ptVer = (d) => (d.enlace ? `<a class="pt-ver" href="${esc(d.enlace)}" target="_blank" rel="noopener" title="Abrir en el portal">Ver ↗</a>` : "");
const _ptHost = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };

/* Fila de una norma con su botón: ya añadida al tema n, o «Añadir». */
function _ptFila(d, n, ya, conFuente) {
  return `<div class="pt-doc${ya ? " hecha" : ""}">
    <span class="pt-tit">${esc(d.titulo)} ${_ptFormatos(d)}${conFuente && d.fuente ? ` <span class="pt-fuente">${esc(d.fuente)}</span>` : ""}</span>
    <span class="pt-acc">${_ptVer(d)}
      ${ya ? `<span class="pt-ok">${ico("check")}Añadida</span>`
        : `<button type="button" class="btn btn-portal btn-mini" data-pt-anadir="${d.i}" data-pt-tema="${n}">${ico("bajar")}Añadir al tema ${n}</button>`}</span>
  </div>`;
}

/* Activa los botones «Añadir» de una caja; alTerminar(n) tras añadir. */
function _ptActivar(caja, convId, docs, alTerminar) {
  caja.querySelectorAll("[data-pt-anadir]").forEach((b) => (b.onclick = async (e) => {
    e.stopPropagation();
    const d = docs.find((x) => x.i === Number(b.dataset.ptAnadir));
    const n = Number(b.dataset.ptTema);
    if (!d || !n) return;
    b.disabled = true;
    const poner = (t) => (b.innerHTML = `<span class="reloj-arena">⏳</span>${esc(t)}`);
    try {
      await anadirDelPortal(convId, n, d, poner);
      b.outerHTML = `<span class="pt-ok">${ico("check")}Añadida al tema ${n}</span>`;
      alTerminar?.(n);
    } catch (er) {
      alert(er.message);
      b.disabled = false;
      b.innerHTML = `${ico("bajar")}Añadir al tema ${n}`;
    }
  }));
}

/* Repinta «Mis apuntes y archivos» del tema n si está abierto en la lista (para que se vea lo añadido). */
function _ptRefrescarTema(convId, n) {
  const mis = document.querySelector(`#listaTemas .mis-archivos[data-mis="${n}"]`);
  if (mis && mis.dataset.cargado && typeof pintarMisArchivos === "function") pintarMisArchivos(convId, n, mis);
}

/* ---------------- el panel del Temario ---------------- */
/* Tus fuentes (uno o varios portales + documentos sueltos), «Añadir otro portal» / «Documento suelto», lo que encaja
   con cada tema y el buscador de todas las normas. */
async function panelPortal(panel, convId, conv, abrirTema, alCambiar) {
  const base = `/api/convocatorias/${encodeURIComponent(convId)}`;
  let e;
  try { e = await estadoPortal(convId); } catch (er) { panel.innerHTML = `<div class="aviso error">${esc(er.message)}</div>`; return; }
  const titulos = Object.fromEntries((conv.temas || []).map((t) => [t.numero, t.titulo]));
  const chip = (n) => `<button type="button" class="chip-tema" data-ir-tema="${n}">Tema ${n}</button>`;
  const org = conv.organismo || "la institución que convoca";
  const opcionesTemas = () => (conv.temas || []).map((t) => `<option value="${t.numero}">Tema ${t.numero}. ${esc(t.titulo.slice(0, 70))}</option>`).join("");
  let abierto = null, filtro = "", okSuelto = "";        // abierto: "portal" | "suelto" | null

  const nuevoEstado = (x) => { e = x; _portalCache[convId] = Promise.resolve(x); alCambiar?.(); };
  const error = (msg) => { const c = panel.querySelector("#ptError"); if (c) c.innerHTML = msg ? `<div class="aviso error">${esc(msg)}</div>` : ""; };
  const ocupado = (b, t) => { b.disabled = true; b.dataset.antes = b.innerHTML; b.innerHTML = `<span class="reloj-arena">⏳</span>${esc(t)}`; };
  const libre = (b) => { b.disabled = false; if (b.dataset.antes) b.innerHTML = b.dataset.antes; };
  const dia = (s) => new Date(s * 1000).toLocaleDateString("es-ES", { day: "numeric", month: "long" });

  const formPortal = () => `
    <div class="pt-form pt-form-portal">
      <div class="pt-form-tit">${ico("edificio")}<b>${e.portales.length ? "Añadir otro portal" : "El portal de tu institución"}</b></div>
      <ol class="pt-pasos">
        <li><a href="${esc(e.busqueda)}" target="_blank" rel="noopener">${ico("buscar")}Busca el portal de ${esc(org)} ↗</a></li>
        <li>Copia la dirección de su portal de transparencia y pégala aquí:</li>
      </ol>
      <div class="pt-url">
        <input type="url" id="ptUrl" inputmode="url" placeholder="https://transparencia…" autocomplete="off">
        <button type="button" class="btn btn-portal" id="ptLeer">${ico("buscar")}Leer el portal</button>
      </div>
      ${ayudaLinea("Solo lee páginas públicas y no envía nada tuyo. Tarda entre unos segundos y un minuto. Puedes tener varios portales: el del Cabildo y el del Gobierno autonómico, por ejemplo.", "¿Qué hace y cuánto tarda?")}
    </div>`;
  const formSuelto = () => `
    <div class="pt-form pt-form-suelto">
      <div class="pt-form-tit">${ico("archivo")}<b>Añadir un documento suelto</b></div>
      <p class="small con-ayuda">Pega el enlace de una norma concreta y elige el tema. ${ayudaIco("Para una norma que no está en ningún portal. Vale el enlace de un PDF, un Word, un LibreOffice o la página web con su texto (BOC, BOP, la web del Ayuntamiento…). Se guarda en «Mis apuntes y archivos» del tema y queda en «Tus documentos sueltos» por si quieres añadirla a otro tema.", "Documento suelto")}</p>
      <div class="pt-url pt-url-3">
        <input type="url" id="ptSueltoUrl" inputmode="url" placeholder="https://…/ordenanza.pdf" autocomplete="off">
        <select id="ptSueltoTema" class="pt-a-tema" aria-label="Tema"><option value="">¿A qué tema?</option>${opcionesTemas()}</select>
        <button type="button" class="btn btn-suelto" id="ptSueltoAnadir">${ico("bajar")}Añadir</button>
      </div>
      <div id="ptSueltoOk">${okSuelto}</div>
    </div>`;

  const fuente = (p) => `
    <div class="pt-cab">
      <span class="pt-cab-ico">${ico("edificio")}</span>
      <div><b>${esc(_ptHost(p.url))}</b>
        <div class="muted small">${p.normas} normas · leído el ${esc(dia(p.fecha))}</div></div>
      <span class="pt-cab-acc">
        <button type="button" class="btn btn-fantasma btn-mini" data-pt-releer="${esc(p.url)}">${ico("atras")}Volver a leer</button>
        <button type="button" class="btn btn-fantasma btn-mini" data-pt-quitar="${esc(p.url)}" data-pt-que="el portal ${esc(_ptHost(p.url))} y sus ${p.normas} normas">${ico("papelera")}Quitar</button></span>
    </div>`;

  const selectTema = (d) => `<select class="pt-a-tema" data-pt-elegir="${d.i}" aria-label="Añadir a un tema">
      <option value="">Añadir a un tema…</option>${opcionesTemas()}</select>`;
  const enTemas = (i) => Object.entries(e.anadidos || {}).filter(([, l]) => l.includes(i)).map(([n]) => Number(n)).sort((a, b) => a - b);
  let varios = false;

  const pintar = () => {
    varios = e.portales.length > 1;
    const sueltos = e.docs.filter((d) => d.suelto);
    const hay = e.portales.length || sueltos.length;
    const porI = Object.fromEntries(e.docs.map((d) => [d.i, d]));
    const temasSug = Object.keys(e.temas).map(Number).sort((a, b) => a - b);
    const yaEn = (n, i) => (e.anadidos[n] || []).includes(i);
    panel.innerHTML = `
      ${!hay ? `<div class="pt-intro"><p class="con-ayuda">Trae a tus temas los reglamentos y ordenanzas de tu institución. ${ayudaIco(`Muchas oposiciones de Cabildos,
          Ayuntamientos o Diputaciones preguntan por sus <b>propias normas</b>: reglamento orgánico, ordenanzas, reglamento de personal,
          de subvenciones… No están en el BOE, sino en el <b>portal de transparencia</b> de la institución. La app lo lee y te propone las que
          encajan con cada tema; lo que añadas va a «Mis apuntes y archivos» del tema y los tests sacan preguntas también de ahí.`, "Normas de tu institución")}</p></div>` : ""}
      ${e.portales.length ? `<div class="pt-fuentes">${e.portales.map(fuente).join("")}</div>` : ""}
      <div id="ptError"></div>
      ${!hay ? `${formPortal()}<div class="pt-o"><span>o bien</span></div>${formSuelto()}` : `
        <div class="pt-anadir">
          <button type="button" class="pt-mas${abierto === "portal" ? " sel" : ""}" data-pt-abrir="portal">${ico("edificio")}
            <span><b>${e.portales.length ? "Añadir otro portal" : "Leer un portal"}</b><small>Otra institución: Gobierno autonómico, Diputación…</small></span></button>
          <button type="button" class="pt-mas suelto${abierto === "suelto" ? " sel" : ""}" data-pt-abrir="suelto">${ico("archivo")}
            <span><b>Documento suelto</b><small>El enlace de una norma concreta (PDF, Word, página web)</small></span></button>
        </div>
        ${abierto === "portal" ? formPortal() : abierto === "suelto" ? formSuelto() : ""}`}
      ${e.portales.length ? `<h3 class="pt-h">${ico("diana")}Encajan con tus temas</h3>
        ${temasSug.length ? temasSug.map((n) => `
          <div class="pt-grupo">
            <div class="pt-grupo-cab">${chip(n)}<span class="small">${esc(titulos[n] || "")}</span></div>
            ${e.temas[n].map((i) => porI[i] && _ptFila(porI[i], n, yaEn(n, i), varios)).join("")}
          </div>`).join("")
          : `<p class="muted small">Ninguna norma de tus portales encaja claramente con los títulos de tus temas. Es lo normal si tu temario
              es de leyes estatales; si buscas una en concreto, usa el buscador de abajo.</p>`}` : ""}
      ${sueltos.length ? `<h3 class="pt-h pt-h-suelto">${ico("archivo")}Tus documentos sueltos (${sueltos.length})</h3>
        <div class="pt-sueltos">${sueltos.map((d) => `<div class="pt-doc">
          <span class="pt-tit">${esc(d.titulo)} ${_ptFormatos(d)}
            ${enTemas(d.i).map((n) => `<span class="pt-en">${ico("check")}tema ${n}</span>`).join("")}</span>
          <span class="pt-acc">${_ptVer(d)}${selectTema(d)}
            <button type="button" class="btn btn-fantasma btn-mini pt-quitar" data-pt-quitar="${esc(d.pagina)}" data-pt-que="«${esc(d.titulo)}» de la lista" title="Quitar de la lista" aria-label="Quitar de la lista">${ico("papelera")}</button></span>
        </div>`).join("")}</div>` : ""}
      ${e.portales.length ? `<h3 class="pt-h">${ico("buscar")}Todas las normas de tus portales (${e.docs.length - sueltos.length})</h3>
        <input type="search" id="ptBuscar" class="pt-buscar" placeholder="Busca: reglamento orgánico, subvenciones, personal…" value="${esc(filtro)}">
        <div id="ptLista"></div>` : ""}`;

    // ---- añadir otro portal / documento suelto
    panel.querySelectorAll("[data-pt-abrir]").forEach((b) => (b.onclick = () => {
      abierto = abierto === b.dataset.ptAbrir ? null : b.dataset.ptAbrir;
      okSuelto = "";
      pintar();
      panel.querySelector(abierto === "portal" ? "#ptUrl" : "#ptSueltoUrl")?.focus();
    }));
    const leer = () => {
      const url = panel.querySelector("#ptUrl").value.trim();
      if (!url) { panel.querySelector("#ptUrl").focus(); return; }
      const b = panel.querySelector("#ptLeer");
      ocupado(b, "Leyendo el portal…");
      error("");
      api(`${base}/portal`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url }) })
        .then((x) => { nuevoEstado(x); abierto = null; pintar(); })
        .catch((er) => { libre(b); error(er.message); });
    };
    panel.querySelector("#ptLeer")?.addEventListener("click", leer);
    panel.querySelector("#ptUrl")?.addEventListener("keydown", (ev) => ev.key === "Enter" && leer());
    const suelto = async () => {
      const url = panel.querySelector("#ptSueltoUrl").value.trim();
      const n = Number(panel.querySelector("#ptSueltoTema").value);
      if (!url) { panel.querySelector("#ptSueltoUrl").focus(); return; }
      if (!n) { panel.querySelector("#ptSueltoTema").focus(); error("Elige a qué tema va el documento."); return; }
      const b = panel.querySelector("#ptSueltoAnadir");
      ocupado(b, "Añadiendo…");
      error("");
      try {
        const r = await anadirSuelto(convId, n, url, (t) => (b.innerHTML = `<span class="reloj-arena">⏳</span>${esc(t)}`));
        okSuelto = `<p class="pt-ok">${ico("check")}Añadido al tema ${n}: ${esc((r.origen || "").replace(/^Documento:\s*/, ""))}</p>`;
        _ptRefrescarTema(convId, n);
      } catch (er) {
        libre(b);
        error(er.message);
        try { e = await estadoPortal(convId, true); } catch { /* sigue igual */ }   // puede haber quedado en la lista
        return;
      }
      try { nuevoEstado(await estadoPortal(convId, true)); } catch { /* sigue igual */ }
      abierto = "suelto";
      pintar();
    };
    panel.querySelector("#ptSueltoAnadir")?.addEventListener("click", suelto);
    panel.querySelector("#ptSueltoUrl")?.addEventListener("keydown", (ev) => ev.key === "Enter" && suelto());

    // ---- volver a leer / quitar
    panel.querySelectorAll("[data-pt-releer]").forEach((b) => (b.onclick = () => {
      ocupado(b, "Leyendo…");
      error("");
      api(`${base}/portal`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: b.dataset.ptReleer }) })
        .then((x) => { nuevoEstado(x); pintar(); })
        .catch((er) => { libre(b); error(er.message); });
    }));
    panel.querySelectorAll("[data-pt-quitar]").forEach((b) => (b.onclick = async () => {
      if (!confirm(`¿Quitar ${b.dataset.ptQue}?\n\nLo que ya añadiste a tus temas se queda en «Mis apuntes y archivos».`)) return;
      ocupado(b, "");
      try {
        nuevoEstado(await api(`${base}/portal?url=${encodeURIComponent(b.dataset.ptQuitar)}`, { method: "DELETE" }));
        pintar();
      } catch (er) { libre(b); error(er.message); }
    }));

    panel.querySelectorAll("[data-ir-tema]").forEach((b) => (b.onclick = () => abrirTema(Number(b.dataset.irTema))));
    const refrescado = async (n) => {
      _ptRefrescarTema(convId, n);
      try { e = await estadoPortal(convId, true); } catch { /* se queda como está */ }
      alCambiar?.();
    };
    _ptActivar(panel, convId, e.docs, refrescado);

    // ---- «Añadir a un tema…» (buscador y documentos sueltos)
    const activarSelects = (caja) => caja.querySelectorAll("[data-pt-elegir]").forEach((s) => (s.onchange = async () => {
      const n = Number(s.value);
      const d = porI[Number(s.dataset.ptElegir)];
      if (!n || !d) return;
      s.disabled = true;
      const fila = s.closest(".pt-acc");
      const aviso = document.createElement("span");
      aviso.className = "small";
      fila.append(aviso);
      try {
        await anadirDelPortal(convId, n, d, (t) => (aviso.innerHTML = `<span class="reloj-arena">⏳</span>${esc(t)}`));
        aviso.innerHTML = `<span class="pt-ok">${ico("check")}Añadida al tema ${n}</span>`;
        s.value = "";
        s.disabled = false;
        refrescado(n);
      } catch (er) {
        aviso.remove();
        alert(er.message);
        s.value = "";
        s.disabled = false;
      }
    }));
    const sueltosCaja = panel.querySelector(".pt-sueltos");
    if (sueltosCaja) activarSelects(sueltosCaja);

    const lista = panel.querySelector("#ptLista");
    if (!lista) return;
    const normal = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    const pintarLista = () => {
      const pal = normal(filtro).split(/\s+/).filter((w) => w.length > 1);
      if (!pal.length) {
        lista.innerHTML = `<p class="muted small pt-pista">${ico("buscar")}Escribe una o dos palabras del nombre de la norma y te salen aquí, con su botón para añadirla al tema que quieras.</p>`;
        return;
      }
      const hallados = e.docs.filter((d) => !d.suelto && pal.every((w) => normal(d.titulo).includes(w)));
      const vistos = hallados.slice(0, 40);
      lista.innerHTML = !hallados.length ? `<p class="muted small">Ninguna norma con esas palabras.</p>` : `
        ${vistos.map((d) => `<div class="pt-doc">
          <span class="pt-tit">${esc(d.titulo)} ${_ptFormatos(d)}${varios ? ` <span class="pt-fuente">${esc(d.fuente)}</span>` : ""}</span>
          <span class="pt-acc">${_ptVer(d)}${selectTema(d)}</span>
        </div>`).join("")}
        ${hallados.length > vistos.length ? `<p class="muted small">… y ${hallados.length - vistos.length} más: escribe otra palabra para afinar.</p>` : ""}`;
      activarSelects(lista);
    };
    panel.querySelector("#ptBuscar").addEventListener("input", (ev) => { filtro = ev.target.value; pintarLista(); });
    pintarLista();
  };
  pintar();
}

/* ---------------- dentro de cada tema ---------------- */
async function pintarPortalTema(convId, n, caja) {
  caja.onclick = (ev) => ev.stopPropagation();
  caja.onkeydown = (ev) => ev.stopPropagation();
  let e;
  try { e = await estadoPortal(convId); } catch { caja.innerHTML = ""; return; }
  const ids = e.temas?.[n] || [];
  if (!e.portales?.length || !ids.length) { caja.innerHTML = ""; return; }
  const porI = Object.fromEntries(e.docs.map((d) => [d.i, d]));
  const varios = e.portales.length > 1;
  caja.innerHTML = `
    <div class="pt-tema-caja">
      <div class="pt-tc-cab">${ico("edificio")}<b>Normas de tu institución</b>
        <span class="muted small">${varios ? "de tus portales" : `de ${esc(_ptHost(e.portales[0].url))}`}, encajan con este tema</span></div>
      ${ids.map((i) => porI[i] && _ptFila(porI[i], n, (e.anadidos[n] || []).includes(i), varios)).join("")}
    </div>`;
  _ptActivar(caja, convId, e.docs, () => _ptRefrescarTema(convId, n));
}
