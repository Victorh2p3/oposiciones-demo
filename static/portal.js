/* Temario › «Normas de tu institución»: ordenanzas, reglamentos… del portal de transparencia del Cabildo, Ayuntamiento,
   Diputación… que convoca. Servidor: app/portal.py.
   - panelPortal(panel, convId, conv, abrirTema, alCambiar): el panel del tercer botón grande del Temario (static/consulta.js).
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
  delete _portalCache[convId];   // para que salga como añadida
  return true;
}

const _ptFormatos = (d) => d.formatos.map((f) => `<span class="pt-fmt">${f === "doc" ? "ODT" : f.toUpperCase()}</span>`).join("");
const _ptVer = (d) => (d.enlace ? `<a class="pt-ver" href="${esc(d.enlace)}" target="_blank" rel="noopener" title="Abrir en el portal">Ver ↗</a>` : "");
const _ptHost = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };

/* Fila de una norma con su botón: ya añadida al tema n, o «Añadir». */
function _ptFila(d, n, ya) {
  return `<div class="pt-doc${ya ? " hecha" : ""}">
    <span class="pt-tit">${esc(d.titulo)} ${_ptFormatos(d)}</span>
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
async function panelPortal(panel, convId, conv, abrirTema, alCambiar) {
  const base = `/api/convocatorias/${encodeURIComponent(convId)}`;
  let e;
  try { e = await estadoPortal(convId); } catch (er) { panel.innerHTML = `<div class="aviso error">${esc(er.message)}</div>`; return; }
  const titulos = Object.fromEntries((conv.temas || []).map((t) => [t.numero, t.titulo]));
  const chip = (n) => `<button type="button" class="chip-tema" data-ir-tema="${n}">Tema ${n}</button>`;
  const org = conv.organismo || "la institución que convoca";

  const formulario = (valor = "") => `
    <div class="pt-url">
      <input type="url" id="ptUrl" inputmode="url" placeholder="https://transparencia…" value="${esc(valor)}" autocomplete="off">
      <button type="button" class="btn btn-portal" id="ptLeer">${ico("buscar")}Leer el portal</button>
    </div>
    <p class="muted small">Solo lee páginas públicas de ese portal y no envía nada tuyo. Tarda entre unos segundos y un minuto.</p>
    <div id="ptError"></div>`;

  const leer = async () => {
    const url = panel.querySelector("#ptUrl")?.value.trim();
    if (!url) { panel.querySelector("#ptUrl")?.focus(); return; }
    const b = panel.querySelector("#ptLeer");
    b.disabled = true;
    b.innerHTML = `<span class="reloj-arena">⏳</span>Leyendo el portal…`;
    try {
      e = await api(`${base}/portal`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url }) });
      _portalCache[convId] = Promise.resolve(e);
      cambiando = false;
      pintar();
      alCambiar?.();
    } catch (er) {
      b.disabled = false;
      b.innerHTML = `${ico("buscar")}Leer el portal`;
      panel.querySelector("#ptError").innerHTML = `<div class="aviso error">${esc(er.message)}</div>`;
    }
  };

  let cambiando = false, filtro = "";
  const pintar = () => {
    if (!e.leido || cambiando) {
      panel.innerHTML = `
        <div class="pt-intro">
          <p>Muchas oposiciones de Cabildos, Ayuntamientos o Diputaciones preguntan por sus <b>propias normas</b>: reglamento
            orgánico, ordenanzas, reglamento de personal, de subvenciones… No están en el BOE, sino en el
            <b>portal de transparencia</b> de la institución. La app lo lee y te propone las que encajan con cada tema.</p>
          <ol class="pt-pasos">
            <li><a href="${esc(e.busqueda)}" target="_blank" rel="noopener">${ico("buscar")}Busca el portal de ${esc(org)} ↗</a></li>
            <li>Copia la dirección de su portal de transparencia y pégala aquí:</li>
          </ol>
          ${formulario(cambiando ? e.leido?.url : "")}
          ${cambiando ? `<button type="button" class="btn btn-fantasma btn-mini" id="ptCancelar">Cancelar</button>` : ""}
        </div>`;
      panel.querySelector("#ptLeer").onclick = leer;
      panel.querySelector("#ptUrl").addEventListener("keydown", (ev) => ev.key === "Enter" && leer());
      panel.querySelector("#ptCancelar")?.addEventListener("click", () => { cambiando = false; pintar(); });
      return;
    }
    const dia = new Date(e.leido.fecha * 1000).toLocaleDateString("es-ES", { day: "numeric", month: "long" });
    const porI = Object.fromEntries(e.docs.map((d) => [d.i, d]));
    const temasSug = Object.keys(e.temas).map(Number).sort((a, b) => a - b);
    const yaEn = (n, i) => (e.anadidos[n] || []).includes(i);
    panel.innerHTML = `
      <div class="pt-cab">
        <span class="pt-cab-ico">${ico("edificio")}</span>
        <div><b>${esc(_ptHost(e.leido.url))}</b>
          <div class="muted small">${e.docs.length} normas · leído el ${esc(dia)}</div></div>
        <span class="pt-cab-acc">
          <button type="button" class="btn btn-fantasma btn-mini" id="ptReleer">${ico("atras")}Volver a leer</button>
          <button type="button" class="btn btn-fantasma btn-mini" id="ptCambiar">Cambiar de portal</button></span>
      </div>
      <div id="ptError"></div>
      <h3 class="pt-h">${ico("diana")}Encajan con tus temas</h3>
      ${temasSug.length ? temasSug.map((n) => `
        <div class="pt-grupo">
          <div class="pt-grupo-cab">${chip(n)}<span class="small">${esc(titulos[n] || "")}</span></div>
          ${e.temas[n].map((i) => porI[i] && _ptFila(porI[i], n, yaEn(n, i))).join("")}
        </div>`).join("")
        : `<p class="muted small">Ninguna norma del portal encaja claramente con los títulos de tus temas. Es lo normal si tu temario
            es de leyes estatales; si buscas una en concreto, usa el buscador de abajo.</p>`}
      <h3 class="pt-h">${ico("buscar")}Todas las normas del portal (${e.docs.length})</h3>
      <input type="search" id="ptBuscar" class="pt-buscar" placeholder="Busca: reglamento orgánico, subvenciones, personal…" value="${esc(filtro)}">
      <div id="ptLista"></div>`;
    panel.querySelector("#ptReleer").onclick = async () => {
      const b = panel.querySelector("#ptReleer");
      b.disabled = true;
      b.innerHTML = `<span class="reloj-arena">⏳</span>Leyendo…`;
      try {
        e = await api(`${base}/portal`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: e.leido.url }) });
        _portalCache[convId] = Promise.resolve(e);
        pintar();
        alCambiar?.();
      } catch (er) {
        b.disabled = false;
        b.innerHTML = `${ico("atras")}Volver a leer`;
        panel.querySelector("#ptError").innerHTML = `<div class="aviso error">${esc(er.message)}</div>`;
      }
    };
    panel.querySelector("#ptCambiar").onclick = () => { cambiando = true; pintar(); };
    panel.querySelectorAll("[data-ir-tema]").forEach((b) => (b.onclick = () => abrirTema(Number(b.dataset.irTema))));
    const refrescado = async (n) => {
      _ptRefrescarTema(convId, n);
      try { e = await estadoPortal(convId, true); } catch { /* se queda como está */ }
      alCambiar?.();
    };
    _ptActivar(panel, convId, e.docs, refrescado);
    const lista = panel.querySelector("#ptLista");
    const normal = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    const opciones = (conv.temas || []).map((t) => `<option value="${t.numero}">Tema ${t.numero}. ${esc(t.titulo.slice(0, 70))}</option>`).join("");
    const pintarLista = () => {
      const pal = normal(filtro).split(/\s+/).filter((w) => w.length > 1);
      if (!pal.length) {
        lista.innerHTML = `<p class="muted small pt-pista">${ico("buscar")}Escribe una o dos palabras del nombre de la norma y te salen aquí, con su botón para añadirla al tema que quieras.</p>`;
        return;
      }
      const hallados = e.docs.filter((d) => pal.every((w) => normal(d.titulo).includes(w)));
      const vistos = hallados.slice(0, 40);
      lista.innerHTML = !hallados.length ? `<p class="muted small">Ninguna norma con esas palabras.</p>` : `
        ${vistos.map((d) => `<div class="pt-doc">
          <span class="pt-tit">${esc(d.titulo)} ${_ptFormatos(d)}</span>
          <span class="pt-acc">${_ptVer(d)}
            <select class="pt-a-tema" data-pt-elegir="${d.i}" aria-label="Añadir a un tema">
              <option value="">Añadir a un tema…</option>${opciones}</select></span>
        </div>`).join("")}
        ${hallados.length > vistos.length ? `<p class="muted small">… y ${hallados.length - vistos.length} más: escribe otra palabra para afinar.</p>` : ""}`;
      lista.querySelectorAll("[data-pt-elegir]").forEach((s) => (s.onchange = async () => {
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
  if (!e.leido || !ids.length) { caja.innerHTML = ""; return; }
  const porI = Object.fromEntries(e.docs.map((d) => [d.i, d]));
  caja.innerHTML = `
    <div class="pt-tema-caja">
      <div class="pt-tc-cab">${ico("edificio")}<b>Normas de tu institución</b>
        <span class="muted small">de ${esc(_ptHost(e.leido.url))}, encajan con este tema</span></div>
      ${ids.map((i) => porI[i] && _ptFila(porI[i], n, (e.anadidos[n] || []).includes(i))).join("")}
    </div>`;
  _ptActivar(caja, convId, e.docs, () => _ptRefrescarTema(convId, n));
}
