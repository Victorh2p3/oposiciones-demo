/* ===== PDF del BOE de cada tema (app/pdfs.py) y visor propio con subrayado y notas (pdf.js, static/pdfjs.*).
   - En el temario, al abrir un tema: sus normas con PDF en el BOE, «Descargar los PDF del BOE» y «Abrir».
   - El visor dibuja las páginas según se acercan (los PDF del BOE pueden tener cientos de páginas), permite
     seleccionar texto, subrayarlo en 4 colores y ponerle una nota. Los subrayados se guardan en la app
     (no se toca el PDF) y valen para todos los temas que usan esa norma.
   © VicH. · autor y propietario. Todos los derechos reservados. */

const COLORES_PDF = { amarillo: "#fde047", verde: "#86efac", azul: "#93c5fd", rosa: "#f9a8d4" };
let _pdfjs = null;
async function cargarPdfjs() {
  if (!_pdfjs) {
    _pdfjs = await import("./pdfjs.min.js");
    _pdfjs.GlobalWorkerOptions.workerSrc = "./static/pdfjs.worker.min.js";
  }
  return _pdfjs;
}
const mb = (b) => (b / 1048576).toLocaleString("es-ES", { maximumFractionDigits: 1 }) + " MB";

/* ---------------------------------------------------------------- lista del tema */
async function pintarPdfsTema(convId, n, caja) {
  const base = `/api/convocatorias/${encodeURIComponent(convId)}`;
  caja.innerHTML = `<div class="muted small">Buscando las normas del tema en el BOE…</div>`;
  let d;
  try { d = await api(`${base}/temas/${n}/pdfs`); }
  catch (e) { caja.innerHTML = `<div class="muted small">${esc(e.message)}</div>`; return; }
  const conPdf = d.normas.filter((x) => x.boe);
  const faltan = conPdf.filter((x) => !x.descargado);
  const t = d.trabajo || {};
  const bajando = t.estado === "descargando";
  if (!d.normas.length) { caja.innerHTML = ""; return; }
  caja.innerHTML = `
    <div class="pdfs-cab"><b>${ico("archivo")} PDF del BOE</b>
      ${faltan.length && !bajando ? `<button class="btn btn-sec btn-peq descarga" data-bajar-pdfs>${ico("subir")}Descargar ${faltan.length === 1 ? "el PDF" : `los ${faltan.length} PDF`}</button>` : ""}</div>
    ${bajando ? `<div class="trabajo-ia" role="status"><div class="trabajo-txt small"><span class="girando" aria-hidden="true"></span>
      <span><b>Descargando ${t.hechos + 1} de ${t.total}</b>: ${esc(t.actual || "")}${t.total_bytes ? ` · ${Math.round(100 * t.bytes / t.total_bytes)} %` : t.bytes ? ` · ${mb(t.bytes)}` : ""}</span></div>
      ${(() => { const parte = t.total_bytes ? t.bytes / t.total_bytes : null;   // sin tamaño conocido: barra en movimiento
        return parte === null ? `<div class="barra-trabajo indet"><i style="width:35%"></i></div>`
          : `<div class="barra-trabajo"><i style="width:${Math.max(3, Math.round((100 * (t.hechos + parte)) / Math.max(1, t.total)))}%"></i></div>`; })()}</div>` : ""}
    ${(t.errores || []).length && !bajando ? `<div class="small" style="color:#dc2626">No se pudo descargar: ${t.errores.map(esc).join("; ")}</div>` : ""}
    <ul class="lista-pdfs">${d.normas.map((x) => `
      <li><span class="nombre">${esc(x.norma)}</span>
        ${!x.boe ? `<span class="small muted">sin PDF en el BOE (es de otro boletín o no se ha encontrado)</span>`
          : x.descargado ? `<span class="small muted">${mb(x.tamano)}${x.notas ? ` · ${x.notas} subrayado${x.notas === 1 ? "" : "s"}` : ""}</span>
              <button class="btn btn-primario btn-peq" data-abrir-pdf="${esc(x.boe)}" data-titulo="${esc(x.titulo || x.norma)}">${ico("libro")}Abrir</button>
              <button class="btn btn-fantasma btn-peq icono" data-quitar-pdf="${esc(x.boe)}" title="Quitar el PDF (tus subrayados se guardan)">${ico("papelera")}</button>`
          : `<span class="small muted">${bajando ? "en cola…" : "sin descargar"}</span>`}</li>`).join("")}</ul>
    ${conPdf.length ? ayudaLinea(`Texto consolidado y vigente del BOE. Ábrelo, selecciona un texto y pulsa «Subrayar»; tus subrayados y notas se guardan en ${AQUI}.`, "¿Cómo subrayo?") : ""}`;
  caja.onclick = (e) => e.stopPropagation();   // no plegar el tema al pulsar dentro
  caja.querySelector("[data-bajar-pdfs]")?.addEventListener("click", async () => {
    try { await api(`${base}/temas/${n}/pdfs`, { method: "POST" }); } catch (e) { return alert(e.message); }
    pintarPdfsTema(convId, n, caja);
  });
  caja.querySelectorAll("[data-abrir-pdf]").forEach((b) => b.addEventListener("click", () =>
    abrirVisorPdf(convId, b.dataset.abrirPdf, b.dataset.titulo, () => pintarPdfsTema(convId, n, caja))));
  caja.querySelectorAll("[data-quitar-pdf]").forEach((b) => b.addEventListener("click", async () => {
    if (!confirm("¿Quitar este PDF del aparato? Tus subrayados y notas se guardan por si lo vuelves a descargar.")) return;
    try { await api(`${base}/pdf/${b.dataset.quitarPdf}`, { method: "DELETE" }); } catch (e) { return alert(e.message); }
    pintarPdfsTema(convId, n, caja);
  }));
  if (bajando) setTimeout(() => caja.isConnected && pintarPdfsTema(convId, n, caja), 1500);
}

/* ---------------------------------------------------------------- visor */
async function abrirVisorPdf(convId, boe, titulo, alCerrar) {
  const url = `/api/convocatorias/${encodeURIComponent(convId)}/pdf/${boe}`;
  $("#capa").innerHTML = `
    <div class="visor-pdf" id="visorPdf">
      <div class="barra-pdf">
        <button class="btn btn-sec btn-cerrar-pdf" id="pdfCerrar" title="Cerrar el PDF">${ico("cerrar")}Cerrar</button>
        <b class="tit" title="${esc(titulo)}">${esc(titulo)}</b>
        <span class="pag"><input id="pdfPag" type="number" min="1" value="1" aria-label="Página"> / <span id="pdfTotal">…</span></span>
        <button class="btn btn-fantasma icono" id="pdfMenos" title="Reducir">−</button>
        <button class="btn btn-fantasma icono" id="pdfMas" title="Ampliar">+</button>
        <span class="colores-pdf" role="radiogroup" aria-label="Color del subrayado">${Object.entries(COLORES_PDF).map(([k, c], i) =>
          `<button type="button" class="punto-op ${i ? "" : "sel"}" data-color-pdf="${k}" style="--c:${c}" title="${k}" aria-label="Subrayar en ${k}"></button>`).join("")}</span>
        <button class="btn btn-sec btn-peq" id="pdfNotasBtn">${ico("lista")}Subrayados <span id="pdfNumNotas">0</span></button>
        <span class="estado-guardado muted small" id="pdfGuardado" aria-live="polite"></span>
      </div>
      <div class="cuerpo-pdf">
        <div class="hoja-pdf" id="hojaPdf"><div class="muted" style="padding:30px;text-align:center">Abriendo el PDF…</div></div>
        <aside class="panel-notas hidden" id="panelNotas"></aside>
      </div>
      <div class="accion-sel hidden" id="accionSel">
        <button class="btn btn-primario" id="pdfSubrayar">${ico("check")}Subrayar</button>
        <button class="btn btn-sec" id="pdfSubrayarNota">${ico("carta")}Subrayar y anotar</button>
      </div>
    </div>`;
  const hoja = $("#hojaPdf");
  let color = "amarillo", zoom = 1, notas = [], doc = null, guardando = null, pendiente = false, cerrado = false;
  let vista = null, ajuste = null;
  const paginas = [];   // {div, n, hecha, tarea, ancho, alto}
  const estadoGuardado = (txt, mal = false) => {
    const e = $("#pdfGuardado");
    if (e) { e.textContent = txt; e.classList.toggle("mal", mal); }
  };

  const cerrar = async () => {
    if (cerrado) return;
    cerrado = true;
    try { window.getSelection()?.removeAllRanges(); } catch { /* nada */ }
    document.removeEventListener("selectionchange", alSeleccionar);
    window.removeEventListener("popstate", alAtras);
    if (pendiente) {   // los últimos cambios se guardan antes de cerrar (si no, la lista del tema no los cuenta)
      estadoGuardado("Guardando…");
      try { await guardarYa(); } catch (e) { alert("No se han podido guardar los últimos subrayados: " + e.message); }
    }
    vista?.disconnect();
    ajuste?.disconnect();
    try { doc?.destroy(); } catch { /* nada */ }
    $("#capa").innerHTML = "";
    if (history.state?.visorPdf) history.back();   // quita la entrada que se puso al abrir
    alCerrar && alCerrar();
  };
  // Botón Atrás de Android (o del navegador): cierra el visor en vez de cambiar de pantalla por detrás
  const alAtras = () => { if (!cerrado) { history.replaceState(null, ""); cerrar(); } };
  history.pushState({ visorPdf: true }, "");
  window.addEventListener("popstate", alAtras);
  // Con un texto seleccionado, Android usa el primer toque para quitar la selección: se cierra al tocar, sin esperar al clic
  $("#pdfCerrar").addEventListener("pointerup", (e) => { e.preventDefault(); cerrar(); });
  $("#pdfCerrar").onclick = cerrar;
  document.querySelectorAll("[data-color-pdf]").forEach((b) => (b.onclick = () => {
    color = b.dataset.colorPdf;
    document.querySelectorAll("[data-color-pdf]").forEach((x) => x.classList.toggle("sel", x === b));
  }));

  /* notas: se cargan, se pintan sobre cada página y se guardan (agrupado) al cambiar */
  try { notas = (await api(`${url}/notas`)).notas || []; } catch { notas = []; }
  // Los subrayados y notas se guardan en la app (no dentro del archivo PDF), agrupados, y se avisa en la barra
  const guardarYa = async () => {
    clearTimeout(guardando);
    pendiente = false;
    await api(`${url}/notas`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ notas }) });
    const e = $("#pdfGuardado");
    if (e) { e.classList.remove("mal"); e.innerHTML = `${ico("check")}Guardado`; }
  };
  const guardar = () => {
    clearTimeout(guardando);
    pendiente = true;
    estadoGuardado("Guardando…");
    guardando = setTimeout(() => guardarYa().catch((e) => {
      pendiente = true;
      estadoGuardado("Sin guardar", true);
      alert("No se han podido guardar los subrayados: " + e.message);
    }), 400);
    $("#pdfNumNotas").textContent = notas.length;
    if (!$("#panelNotas").classList.contains("hidden")) pintarPanel();
  };
  const pintarSubrayados = (p) => {
    p.div.querySelector(".capa-sub")?.remove();
    const capa = document.createElement("div");
    capa.className = "capa-sub";
    for (const x of notas.filter((x) => x.pagina === p.n)) {
      for (const [l, t, w, h] of x.rects) {
        const r = document.createElement("div");
        r.className = "sub" + (x.nota ? " con-nota" : "");
        r.style.cssText = `left:${l * 100}%;top:${t * 100}%;width:${w * 100}%;height:${h * 100}%;background:${COLORES_PDF[x.color]}`;
        r.title = x.nota || "Pulsa para anotar, cambiar el color o quitar";
        r.onclick = (e) => { e.stopPropagation(); editarNota(x); };
        capa.appendChild(r);
      }
    }
    p.div.appendChild(capa);
  };
  const repintarTodos = () => paginas.forEach(pintarSubrayados);

  /* el documento */
  let pdfjs;
  try {
    pdfjs = await cargarPdfjs();
    doc = await pdfjs.getDocument({ url, disableAutoFetch: true, isEvalSupported: false }).promise;
  } catch (e) {
    hoja.innerHTML = `<div class="aviso error" style="margin:20px">${ico("alerta")}<div>No se ha podido abrir el PDF: ${esc(e.message || String(e))}</div></div>`;
    return;
  }
  $("#pdfTotal").textContent = doc.numPages;
  $("#pdfPag").max = doc.numPages;
  const primera = await doc.getPage(1);
  const base1 = primera.getViewport({ scale: 1 });
  const escala = () => Math.max(0.3, ((hoja.clientWidth - 40) / base1.width) * zoom);   // 40: márgenes y la barra de desplazamiento

  const vaciar = (p) => {
    p.tarea?.cancel?.();
    p.div.querySelector("canvas")?.remove();
    p.div.querySelector(".textLayer")?.remove();
    p.hecha = false;
  };
  const dibujar = async (p) => {
    if (p.hecha) return;
    p.hecha = true;
    try {
      const page = await doc.getPage(p.n);
      const vp = page.getViewport({ scale: escala() });
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      p.div.style.width = vp.width + "px";
      p.div.style.height = vp.height + "px";
      p.div.style.setProperty("--total-scale-factor", vp.scale);
      const lienzo = document.createElement("canvas");
      lienzo.width = Math.floor(vp.width * dpr);
      lienzo.height = Math.floor(vp.height * dpr);
      lienzo.style.width = vp.width + "px";
      lienzo.style.height = vp.height + "px";
      p.div.prepend(lienzo);
      p.tarea = page.render({ canvas: lienzo, viewport: vp, transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : null });
      await p.tarea.promise;
      if (!p.hecha) return;
      const capa = document.createElement("div");
      capa.className = "textLayer";
      p.div.appendChild(capa);
      await new pdfjs.TextLayer({ textContentSource: page.streamTextContent(), container: capa, viewport: vp }).render();
    } catch (e) {
      if (e?.name !== "RenderingCancelledException") p.hecha = false;
    }
  };
  const montar = () => {
    hoja.innerHTML = "";
    paginas.length = 0;
    const s = escala();
    for (let i = 1; i <= doc.numPages; i++) {
      const div = document.createElement("div");
      div.className = "pagina-pdf";
      div.dataset.n = i;
      div.style.width = base1.width * s + "px";
      div.style.height = base1.height * s + "px";
      hoja.appendChild(div);
      const p = { div, n: i, hecha: false };
      paginas.push(p);
      pintarSubrayados(p);
    }
    paginas.forEach((p) => vista.observe(p.div));
  };
  // Dibuja las páginas cercanas a la vista y libera las lejanas (memoria del móvil)
  vista = new IntersectionObserver((entradas) => {
    for (const e of entradas) {
      const p = paginas[Number(e.target.dataset.n) - 1];
      if (!p) continue;
      if (e.isIntersecting) dibujar(p); else vaciar(p);
    }
  }, { root: hoja, rootMargin: "1200px 0px" });
  montar();

  /* página actual y salto */
  hoja.addEventListener("scroll", () => {
    const y = hoja.scrollTop + hoja.clientHeight / 3;
    const p = paginas.find((p) => p.div.offsetTop + p.div.offsetHeight > y);
    if (p && document.activeElement !== $("#pdfPag")) $("#pdfPag").value = p.n;
  }, { passive: true });
  const irA = (n) => paginas[Math.min(Math.max(1, n), paginas.length) - 1]?.div.scrollIntoView({ block: "start" });
  $("#pdfPag").onchange = () => irA(Number($("#pdfPag").value));
  const rezoom = (f) => {
    const actual = Number($("#pdfPag").value) || 1;
    zoom = Math.min(4, Math.max(0.4, zoom * f));
    paginas.forEach((p) => { vista.unobserve(p.div); vaciar(p); });
    montar();
    irA(actual);
  };
  // Si cambia el ancho (panel de notas, girar la tablet, ventana), se vuelve a ajustar al nuevo ancho
  let anchoPrevio = hoja.clientWidth, tReajuste = null;
  ajuste = new ResizeObserver(() => {
    if (cerrado || !hoja.isConnected) return;
    if (Math.abs(hoja.clientWidth - anchoPrevio) < 30) return;
    anchoPrevio = hoja.clientWidth;
    clearTimeout(tReajuste);
    tReajuste = setTimeout(() => rezoom(1), 250);
  }).observe(hoja);
  $("#pdfMenos").onclick = () => rezoom(1 / 1.2);
  $("#pdfMas").onclick = () => rezoom(1.2);

  /* subrayar la selección */
  function alSeleccionar() {
    const s = window.getSelection();
    const hay = s && !s.isCollapsed && s.rangeCount && hoja.contains(s.anchorNode) && s.toString().trim().length > 1;
    $("#accionSel")?.classList.toggle("hidden", !hay);
  }
  document.addEventListener("selectionchange", alSeleccionar);
  const subrayar = (anotar) => {
    const s = window.getSelection();
    if (!s || s.isCollapsed || !s.rangeCount) return;
    const rango = s.getRangeAt(0);
    const texto = s.toString().replace(/\s+/g, " ").trim().slice(0, 3000);
    const porPagina = new Map();
    for (const r of rango.getClientRects()) {
      if (r.width < 1 || r.height < 1) continue;
      const p = paginas.find((p) => { const b = p.div.getBoundingClientRect(); return r.top + r.height / 2 >= b.top && r.top + r.height / 2 <= b.bottom; });
      if (!p) continue;
      const b = p.div.getBoundingClientRect();
      const lista = porPagina.get(p.n) || [];
      lista.push([(r.left - b.left) / b.width, (r.top - b.top) / b.height, r.width / b.width, r.height / b.height].map((v) => Math.round(v * 1e5) / 1e5));
      porPagina.set(p.n, lista);
    }
    s.removeAllRanges();
    $("#accionSel").classList.add("hidden");
    let ultima = null;
    for (const [pagina, rects] of porPagina) {
      ultima = { id: "n" + Date.now() + Math.random().toString(36).slice(2, 6), pagina, rects: rects.slice(0, 200), color, texto, nota: "",
                 fecha: new Date().toISOString().slice(0, 10) };
      notas.push(ultima);
      pintarSubrayados(paginas[pagina - 1]);
    }
    if (!ultima) return;
    guardar();
    if (anotar) editarNota(ultima);
  };
  $("#pdfSubrayar").onclick = () => subrayar(false);
  $("#pdfSubrayarNota").onclick = () => subrayar(true);

  /* editar un subrayado: nota, color o quitar */
  function editarNota(x) {
    $("#visorPdf").insertAdjacentHTML("beforeend", `
      <div class="fondo-nota" id="fondoNota"><div class="caja-nota tarjeta pad">
        <div class="small muted">Página ${x.pagina}${x.fecha ? ` · ${esc(x.fecha)}` : ""}</div>
        <blockquote style="border-left:4px solid ${COLORES_PDF[x.color]}">${esc(x.texto || "(sin texto)")}</blockquote>
        <label class="etiqueta" for="textoNota">Tu nota</label>
        <textarea id="textoNota" rows="4" placeholder="Por ejemplo: entra siempre en el examen; plazo de 5 años…">${esc(x.nota)}</textarea>
        <div class="colores-pdf" style="margin:10px 0">${Object.entries(COLORES_PDF).map(([k, c]) =>
          `<button type="button" class="punto-op ${k === x.color ? "sel" : ""}" data-color-nota="${k}" style="--c:${c}" aria-label="${k}"></button>`).join("")}</div>
        <div class="empezar">
          <button class="btn btn-primario" id="guardarNota">${ico("check")}Guardar</button>
          <button class="btn btn-fantasma btn-peligro" id="quitarNota">${ico("papelera")}Quitar subrayado</button>
          <button class="btn btn-fantasma" id="cancelarNota">Cancelar</button>
        </div></div></div>`);
    let nuevoColor = x.color;
    document.querySelectorAll("[data-color-nota]").forEach((b) => (b.onclick = () => {
      nuevoColor = b.dataset.colorNota;
      document.querySelectorAll("[data-color-nota]").forEach((y) => y.classList.toggle("sel", y === b));
    }));
    const fuera = () => $("#fondoNota")?.remove();
    $("#cancelarNota").onclick = fuera;
    $("#fondoNota").onclick = (e) => e.target.id === "fondoNota" && fuera();
    $("#guardarNota").onclick = () => { x.nota = $("#textoNota").value.slice(0, 6000); x.color = nuevoColor; fuera(); pintarSubrayados(paginas[x.pagina - 1]); guardar(); };
    $("#quitarNota").onclick = () => { notas = notas.filter((y) => y !== x); fuera(); pintarSubrayados(paginas[x.pagina - 1]); guardar(); };
    setTimeout(() => $("#textoNota")?.focus(), 50);
  }

  /* panel con todos los subrayados (para repasar) */
  function pintarPanel() {
    const orden = [...notas].sort((a, b) => a.pagina - b.pagina || a.rects[0]?.[1] - b.rects[0]?.[1]);
    $("#panelNotas").innerHTML = `<div class="pdfs-cab"><b>Tus subrayados</b>
        <button class="btn btn-fantasma icono" id="cerrarPanel" title="Cerrar">${ico("cerrar")}</button></div>
      ${orden.length ? orden.map((x) => `<button class="item-nota" data-ir="${x.pagina}" data-id="${esc(x.id)}">
          <span class="marca" style="background:${COLORES_PDF[x.color]}"></span>
          <span><span class="small muted">Pág. ${x.pagina}</span><br>${esc((x.texto || "").slice(0, 160))}${x.nota ? `<br><i>✎ ${esc(x.nota.slice(0, 200))}</i>` : ""}</span>
        </button>`).join("") : `<p class="small muted">Aún no has subrayado nada. Selecciona un texto del PDF y pulsa «Subrayar».</p>`}`;
    $("#cerrarPanel").onclick = () => $("#panelNotas").classList.add("hidden");
    document.querySelectorAll("[data-ir]").forEach((b) => (b.onclick = () => {
      irA(Number(b.dataset.ir));
      if (window.innerWidth < 900) $("#panelNotas").classList.add("hidden");
    }));
  }
  $("#pdfNotasBtn").onclick = () => { $("#panelNotas").classList.toggle("hidden"); pintarPanel(); };
  $("#pdfNumNotas").textContent = notas.length;
  repintarTodos();
}

/* ===== Mis apuntes y archivos de un tema: tus PDF, Word, texto o lo que pegues (app/notebook.py, «mis-apuntes»).
   Para temas sin un BOE claro. Los PDF se leen aquí mismo con pdf.js (no salen del aparato) y se guarda su texto;
   los tests sacan preguntas también de aquí. */
async function textoDePdf(archivo, avance, entrePaginas = "\n\n") {
  const pdfjs = await cargarPdfjs();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await archivo.arrayBuffer()) }).promise;
  const paginas = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const c = await (await doc.getPage(i)).getTextContent();
    let linea = "", texto = "", y = null;
    for (const it of c.items) {
      const yy = it.transform?.[5];
      if (y !== null && yy !== undefined && Math.abs(yy - y) > 2) { texto += linea.trim() + "\n"; linea = ""; }
      linea += it.str + (it.hasEOL ? "\n" : "");
      if (yy !== undefined) y = yy;
    }
    paginas.push((texto + linea).replace(/[ \t]+\n/g, "\n").trim());
    avance?.(i, doc.numPages);
  }
  return paginas.join(entrePaginas);
}
async function pintarMisArchivos(convId, n, caja) {
  caja.onclick = (e) => e.stopPropagation();   // que pulsar aquí no cierre el tema
  caja.onkeydown = (e) => e.stopPropagation();
  const url = `/api/convocatorias/${encodeURIComponent(convId)}/temas/${n}/mis-apuntes`;
  let texto = "";
  try { texto = (await api(url)).texto || ""; } catch { /* sin apuntes */ }
  const piezas = [...texto.matchAll(/^## (.+?) \(importado el ([\d-]+)\)$/gm)].map((m) => `${m[1]} · ${m[2]}`);
  const palabras = texto.trim() ? texto.trim().split(/\s+/).length : 0;
  const sinBoe = caja.dataset.sinBoe === "1";
  caja.innerHTML = `
    <div class="mis-cab">${ico("archivo")}<b>Mis apuntes y archivos</b>
      <span class="muted small">${palabras ? `${palabras.toLocaleString("es-ES")} palabras · los tests sacan preguntas también de aquí` : "vacío"}</span></div>
    ${!palabras && sinBoe ? `<p class="small aviso-mis">Este tema no tiene una norma del BOE. Añade tus PDF o apuntes y los tests y repasos saldrán de ellos.</p>` : ""}
    ${piezas.length ? `<ul class="lista-mis small">${piezas.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>` : ""}
    <div class="fila-mis">
      <label class="btn btn-sec btn-peq">${ico("subir")}Añadir archivo<input type="file" class="misArchivo" multiple hidden
        accept=".pdf,.docx,.odt,.txt,.md,.csv,.tsv,application/pdf,text/plain,text/csv,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.oasis.opendocument.text"></label>
      <button class="btn btn-fantasma btn-peq misPegar">Pegar texto</button>
      ${palabras ? `<button class="btn btn-fantasma btn-peq misVer">Ver</button><button class="btn btn-fantasma btn-peq btn-peligro misQuitar" title="Quitar todo">${ico("papelera")}</button>` : ""}
    </div>
    ${ayudaLinea(`PDF (si es escaneado, te ofrece leerlo con la IA), Word (.docx), LibreOffice (.odt), .txt, .md o .csv. Se guardan solo en ${AQUI}, y los tests sacan preguntas también de ahí.`, "¿Qué archivos valen?")}
    <div class="misPanel"></div><span class="small misEstado"></span>`;
  const est = caja.querySelector(".misEstado"), panel = caja.querySelector(".misPanel");
  const repintar = () => pintarMisArchivos(convId, n, caja);
  const enviar = async (fd) => api(url, { method: "POST", body: fd });
  caja.querySelector(".misArchivo").onchange = async (e) => {
    const lista = [...e.target.files];
    let bien = 0;
    for (const f of lista) {
      est.style.color = ""; est.textContent = `Leyendo «${f.name}»…`;
      try {
        const fd = new FormData();
        if (/\.pdf$/i.test(f.name) || f.type === "application/pdf") {
          let paginas = 0;
          const t = await textoDePdf(f, (i, tot) => { paginas = tot; est.textContent = `Leyendo «${f.name}»: página ${i} de ${tot}…`; });
          if (t.replace(/\s+/g, "").length < 40 * Math.max(1, Math.min(paginas, 5))) {
            // escaneado (fotos del papel): sin texto que leer aquí. Se ofrece leerlo con la IA que admite PDF.
            const largo = paginas > 30 ? `\n\nTiene ${paginas} páginas: puede que la IA no llegue a todo; mejor por partes.` : "";
            if (!confirm(`«${f.name}» es un PDF escaneado: es una imagen y no tiene texto que leer aquí.\n\n¿Leerlo con la IA? ` +
              `Usa Gemini o Claude (las que leen PDF), gasta parte de su cupo y tarda un poco.${largo}`)) {
              throw new Error(`«${f.name}» no se ha añadido (es escaneado). Si lo tienes en Word o en texto, súbelo así.`);
            }
            if (f.size > 20 * 1048576) throw new Error(`«${f.name}» pasa de 20 MB: la IA no puede leerlo entero. Divídelo en partes.`);
            est.innerHTML = `<span class="spinner peq"></span> La IA está leyendo «${esc(f.name)}»… (puede tardar un par de minutos)`;
            fd.append("archivo", f);
            fd.append("con_ia", "1");
          } else {
            fd.append("archivo", new Blob([t], { type: "text/plain" }), f.name.replace(/\.pdf$/i, "") + ".txt");
          }
          fd.append("origen", f.name);
        } else fd.append("archivo", f);
        await enviar(fd);
        bien++;
      } catch (er) { est.style.color = "var(--danger)"; est.textContent = er.message; await repintarTrasError(); return; }
    }
    await repintar();
    const e2 = caja.querySelector(".misEstado"); e2.style.color = "var(--success, #16a34a)";
    e2.textContent = bien === 1 ? "Añadido." : `Añadidos ${bien} archivos.`;
    async function repintarTrasError() { if (bien) { const m = est.textContent; await repintar(); const e3 = caja.querySelector(".misEstado"); e3.style.color = "var(--danger)"; e3.textContent = m; } }
  };
  caja.querySelector(".misPegar").onclick = () => {
    panel.innerHTML = `<textarea rows="6" class="misTexto" placeholder="Pega aquí tus apuntes del tema…" style="width:100%;margin-top:8px"></textarea>
      <div class="fila-mis"><button class="btn btn-primario btn-peq misGuardar">Guardar texto</button></div>`;
    panel.querySelector(".misTexto").focus();
    panel.querySelector(".misGuardar").onclick = async () => {
      const fd = new FormData(); fd.append("texto", panel.querySelector(".misTexto").value);
      try { await enviar(fd); await repintar(); } catch (er) { est.style.color = "var(--danger)"; est.textContent = er.message; }
    };
  };
  caja.querySelector(".misVer") && (caja.querySelector(".misVer").onclick = () => {
    panel.innerHTML = panel.innerHTML ? "" : `<div class="mis-texto">${esc(texto.slice(0, 20000))}${texto.length > 20000 ? "\n[…]" : ""}</div>`;
  });
  caja.querySelector(".misQuitar") && (caja.querySelector(".misQuitar").onclick = async () => {
    if (!confirm("¿Quitar todos tus apuntes y archivos de este tema? No se puede deshacer (tus archivos originales no se tocan).")) return;
    try { await api(url, { method: "DELETE" }); await repintar(); } catch (er) { est.textContent = er.message; }
  });
}


/* ---------------- El PDF de las bases, en la cabecera de la ficha (app/pdfs.py bases/anadir_bases/quitar_bases).
   La app guarda una copia al analizar las bases: aunque borres el original, aquí sigue. Se abre con el mismo visor
   (subrayados y notas incluidos). Si no está (oposiciones de antes), un hueco bien visible para añadirlo. */
async function pintarBasesPdf(caja, convId, conv) {
  if (!caja) return;
  const base = `/api/convocatorias/${encodeURIComponent(convId)}/bases`;
  let lista = [];
  try { lista = (await api(base)).bases || []; } catch { return; }
  const boletin = (conv.url_boletin || "").split("#")[0];
  const enlaceBoletin = /^https:\/\//.test(boletin) ? `<a class="btn btn-fantasma btn-peq" href="${esc(boletin)}" target="_blank" rel="noopener">${ico("buscar")}Ver en el boletín ↗</a>` : "";
  const elegir = (txt, clase) => `<label class="btn ${clase}">${ico("subir")}${txt}<input type="file" accept="application/pdf" multiple hidden data-subir-bases></label>`;
  caja.innerHTML = lista.length ? `
    <div class="bases-pdf">
      ${lista.map((d) => `<span class="bp-doc">
        <button type="button" class="btn-bases" data-abrir-bases="${d.id}" title="Abrir ${esc(d.nombre)}">${ico("archivo")}
          <span><b>${/^Temario:/.test(d.nombre) ? "Temario" : lista.length > 1 ? esc(d.nombre.replace(/\.pdf$/i, "")) : "Bases de la convocatoria"}</b>
          <small>${esc(d.nombre.replace(/^Temario:\s*/, ""))} · ${Math.max(1, Math.round(d.tamano / 1024))} KB${d.notas ? ` · ${d.notas} subrayado${d.notas > 1 ? "s" : ""}` : ""}</small></span></button>
        <button type="button" class="bp-quitar" data-quitar-bases="${d.id}" title="Quitar este PDF de la app">${ico("cerrar")}</button></span>`).join("")}
      ${elegir("Añadir otro PDF", "btn-fantasma btn-peq")}${enlaceBoletin}
    </div>` : `
    <div class="bases-falta">${ico("alerta")}<div><b>Guarda aquí el PDF de las bases</b>
      <div class="small">Así lo tienes siempre a mano dentro de la app (y puedes subrayarlo), aunque borres el original.</div>
      <div class="bf-botones">${elegir("Elegir el PDF de las bases", "btn-primario")}${enlaceBoletin}</div>
      <div class="small" data-estado-bases></div></div></div>`;
  caja.querySelectorAll("[data-abrir-bases]").forEach((b) => (b.onclick = () => {
    const d = lista.find((x) => x.id === b.dataset.abrirBases);
    abrirVisorPdf(convId, d.id, d.nombre.replace(/\.pdf$/i, ""), () => pintarBasesPdf(caja, convId, conv));
  }));
  caja.querySelectorAll("[data-quitar-bases]").forEach((b) => (b.onclick = async () => {
    const d = lista.find((x) => x.id === b.dataset.quitarBases);
    if (!confirm(`¿Quitar «${d.nombre}» de la app?\n\nSi no tienes otra copia, tendrás que volver a buscarlo. Tus subrayados se guardan por si lo vuelves a añadir.`)) return;
    try { await api(`${base}/${d.id}`, { method: "DELETE" }); pintarBasesPdf(caja, convId, conv); } catch (e) { alert(e.message); }
  }));
  caja.querySelectorAll("[data-subir-bases]").forEach((inp) => (inp.onchange = async () => {
    const fs = [...inp.files];
    if (!fs.length) return;
    const estado = caja.querySelector("[data-estado-bases]");
    if (estado) estado.innerHTML = `<span class="spinner peq"></span> Guardando…`;
    try {
      const fd = new FormData(); fs.forEach((f) => fd.append("archivo", f));
      await api(base, { method: "POST", body: fd });
      pintarBasesPdf(caja, convId, conv);
    } catch (e) { if (estado) estado.textContent = e.message; else alert(e.message); }
  }));
}
