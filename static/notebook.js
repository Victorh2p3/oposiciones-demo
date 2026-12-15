/* ===== Gemini Notebook (Gemini Notebook) por tema (app/notebook.py): asistente paso a paso y lo que el usuario trae de allí.
   La app no se conecta a Google: el usuario exporta (Docs, Sheets o copiar) y lo trae aquí. Los tests lo usan.
   © VicH. · autor y propietario. Todos los derechos reservados. */

// Lo que se le pide a Gemini Notebook para cada tema: pensado para sacar después buenas preguntas de test
const PETICION_NB = (n) => `Hazme una guía de estudio completa del tema ${n} para preparar el examen tipo test de la oposición, usando solo las fuentes: ` +
  "1) ideas clave en frases cortas; 2) artículos, plazos, cifras, órganos y porcentajes que suelen preguntar, en una lista; " +
  "3) diferencias y conceptos que se confunden fácilmente; 4) 10 preguntas de repaso con su respuesta y el artículo en que se basa.";

let IR_A_NOTEBOOK = false;   // se viene del menú «Gemini Notebook»: al pintar, se baja hasta la sección

/* ---- Imágenes de Gemini Notebook por tema (mapa mental, infografía, diapositivas): app/notebook.py ---- */
const urlImgNb = (convId, n, archivo) => `/api/convocatorias/${encodeURIComponent(convId)}/temas/${n}/imagenes${archivo ? "/" + encodeURIComponent(archivo) : ""}`;

// Miniaturas de las imágenes de un tema; al tocar una, se abre en grande. «borrar» = con papelera en cada una.
function miniaturasNb(convId, n, lista, borrar) {
  if (!lista.length) return "";
  return `<div class="imgs-nb">${lista.map((x, i) => `
    <figure class="img-nb">
      <button class="img-nb-ver" data-img-ver="${i}" title="Ver en grande"><img src="${urlImgNb(convId, n, x.archivo)}" alt="${esc(x.titulo)}" loading="lazy"></button>
      <figcaption><span>${esc(x.titulo)}</span>${borrar ? `<button class="btn btn-fantasma icono" data-img-borrar="${esc(x.archivo)}" title="Quitar esta imagen" aria-label="Quitar">${ico("papelera")}</button>` : ""}</figcaption>
    </figure>`).join("")}</div>`;
}

// Visor a pantalla completa (anterior/siguiente, Esc o ✕ para cerrar; ampliar tocando la imagen)
function visorImagenesNb(convId, n, lista, i) {
  let k = i;
  const v = document.createElement("div");
  v.className = "visor-nb";
  v.setAttribute("role", "dialog");
  v.setAttribute("aria-modal", "true");
  const pintar = () => {
    const x = lista[k];
    v.innerHTML = `<div class="visor-nb-cab"><b>Tema ${n} · ${esc(x.titulo)}</b><span class="muted">${k + 1} de ${lista.length}</span>
        <a class="btn btn-fantasma" href="${urlImgNb(convId, n, x.archivo)}" download="${esc(x.titulo)}">${ico("bajar")}Guardar</a>
        <button class="btn btn-fantasma icono" data-cerrar aria-label="Cerrar">✕</button></div>
      <div class="visor-nb-img"><img src="${urlImgNb(convId, n, x.archivo)}" alt="${esc(x.titulo)}"></div>
      ${lista.length > 1 ? `<button class="visor-nb-ant" aria-label="Anterior">‹</button><button class="visor-nb-sig" aria-label="Siguiente">›</button>` : ""}`;
    v.querySelector("[data-cerrar]").onclick = cerrar;
    v.querySelector(".visor-nb-img img").onclick = (e) => e.currentTarget.classList.toggle("grande");
    v.querySelector(".visor-nb-ant") && (v.querySelector(".visor-nb-ant").onclick = () => mover(-1));
    v.querySelector(".visor-nb-sig") && (v.querySelector(".visor-nb-sig").onclick = () => mover(1));
  };
  const mover = (d) => { k = (k + d + lista.length) % lista.length; pintar(); };
  const tecla = (e) => { if (e.key === "Escape") cerrar(); else if (e.key === "ArrowLeft") mover(-1); else if (e.key === "ArrowRight") mover(1); };
  const atras = () => cerrar(true);
  function cerrar(desdeAtras) {
    v.remove(); document.removeEventListener("keydown", tecla); window.removeEventListener("popstate", atras);
    document.body.classList.remove("sin-scroll");
    if (desdeAtras !== true && history.state?.visorNb) history.back();
  }
  document.addEventListener("keydown", tecla);
  history.pushState({ ...(history.state || {}), visorNb: true }, "");   // el botón «atrás» del móvil cierra el visor
  window.addEventListener("popstate", atras);
  document.body.classList.add("sin-scroll");
  document.body.appendChild(v);
  pintar();
}

// En el Temario, al abrir un tema: sus imágenes de Notebook (si tiene)
async function pintarImagenesTema(convId, n, caja) {
  caja.onclick = (e) => e.stopPropagation();   // tocar aquí no cierra el tema
  try {
    const { imagenes } = await api(urlImgNb(convId, n));
    if (!imagenes.length) { caja.innerHTML = ""; return; }
    caja.innerHTML = `<div class="sub-tema">${ico("imagen")}<b>Imágenes de Gemini Notebook</b> <span class="muted small">(mapa mental, infografía…)</span></div>
      ${miniaturasNb(convId, n, imagenes, false)}`;
    caja.querySelectorAll("[data-img-ver]").forEach((b) => (b.onclick = (e) => { e.stopPropagation(); visorImagenesNb(convId, n, imagenes, Number(b.dataset.imgVer)); }));
  } catch { caja.innerHTML = ""; }
}

/* Asistente «Gemini Notebook · tema N» (el mismo en la sección de la ficha y en cada tema del Temario):
   1 mandar el tema, 2 estudiar allí (petición de guía), 3 traer la guía (texto o archivo), 4 traer mapa mental / infografía.
   op = { cerrar, alGuardar(r), alImagen() }. Lleva sus propios <input type=file>: vale en cualquier sitio. */
function asistenteNotebook(h, convId, n, op = {}) {
  const peticion = PETICION_NB(n);
  const cerrar = op.cerrar || (() => { h.innerHTML = ""; });
  h.innerHTML = `
    <div class="asistente asis-nb">
      <div class="asis-cab"><b>${ico("libro")}Gemini Notebook · tema ${n}</b><button class="btn btn-fantasma icono" data-cerrar aria-label="Cerrar">✕</button></div>
      <ol class="pasos-asis">
        <li data-paso="1"><span class="num">1</span><div><b>Manda el tema a Gemini Notebook.</b> Van sus apuntes y los PDF del BOE que hayas descargado del tema.
          <div class="fila-asis"><button class="btn btn-primario" data-enviar>${ico("subir")}Enviar a Gemini Notebook</button></div>
          <span class="muted small">${AUDIO_MOVIL
            ? "Se abre el menú <b>Compartir</b>: toca <b>NotebookLM</b> (si no está, instala su app desde Play Store). Le llegan los apuntes del tema en un PDF y crea el notebook solo. Además, el PDF queda en <b>Descargas › SimulaOpo</b>."
            : "Se abre una carpeta con los archivos. Luego pulsa <b>Abrir Gemini Notebook</b>, <b>Crear</b>, y arrastra los archivos al recuadro <b>Subir archivos</b>."}</span>
          ${AUDIO_MOVIL ? "" : `<div class="fila-asis"><a class="btn btn-sec" href="${NOTEBOOKLM}" target="_blank" rel="noopener" data-abrir-nb>${ico("libro")}Abrir Gemini Notebook</a></div>`}
          <span class="muted small">¿Prefieres copiar y pegar? <a href="#" data-copiar-ap>Copiar apuntes</a> y en Gemini Notebook usa «Texto copiado».</span></div></li>
        <li data-paso="2"><span class="num">2</span><div><b>Estudia allí.</b> Pregúntale lo que quieras, pide resúmenes, tarjetas, el mapa mental o el audio. Para una guía completa:
          <div class="fila-asis"><button class="btn btn-sec" data-copiar-pet>${ico("check")}Copiar petición de guía</button></div>
          <span class="muted small instr-nlm">${esc(peticion)}</span></div></li>
        <li data-paso="3"><span class="num">3</span><div><b>Opcional: trae la guía a la app</b> para que los tests saquen preguntas de ella.
          Debajo de la respuesta, botón <b>Copiar</b>; pégala aquí y guarda.
          <textarea class="texto-nb" rows="5" placeholder="Mantén pulsado y Pegar (o Ctrl+V)"></textarea>
          <div class="fila-asis"><button class="btn btn-sec" data-guardar>${ico("check")}Guardar en el tema ${n}</button>
            <button class="btn btn-fantasma" data-elegir>${ico("archivo")}o elegir un archivo (.docx, .txt, .csv)</button></div></div></li>
        <li data-paso="4"><span class="num">4</span><div><b>Opcional: trae el mapa mental o la infografía.</b> En Gemini Notebook (mejor en la web), ábrelo y pulsa
          <b>descargar</b> (⤓, o menú ⋮ › Descargar). Luego elige aquí qué es y la imagen.
          <div class="fila-asis"><select data-tipo aria-label="Qué es">${["Mapa mental", "Infografía", "Diapositiva", "Otra"].map((x) => `<option>${x}</option>`).join("")}</select>
            <button class="btn btn-sec" data-elegir-img>${ico("imagen")}Elegir la imagen</button></div></div></li>
      </ol>
      <input type="file" data-archivo accept=".docx,.txt,.md,.csv,.tsv,text/plain,text/csv,application/vnd.openxmlformats-officedocument.wordprocessingml.document" hidden>
      <input type="file" data-imagen accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" hidden>
      <p class="small" data-estado-nb></p>
      <p class="small muted">Lo que pegas en Gemini Notebook queda en tu cuenta de Google y se rige por sus condiciones: la app no envía nada, lo haces tú.</p>
    </div>`;
  h.onclick = (e) => e.stopPropagation();   // dentro de una tarjeta del Temario: tocar aquí no la abre ni la cierra
  const aviso = (txt, error) => { const e = h.querySelector("[data-estado-nb]"); if (e) { e.style.color = error ? "var(--danger)" : ""; e.textContent = txt; } };
  const hecho = (k) => h.querySelector(`[data-paso="${k}"]`)?.classList.add("hecho");
  const urlApuntes = `/api/convocatorias/${encodeURIComponent(convId)}/temas/${n}/mis-apuntes`;
  const guardar = async (fd) => {
    aviso("Guardando…");
    const r = await api(urlApuntes, { method: "POST", body: fd });
    hecho(3);
    if (op.alGuardar) await op.alGuardar(r);
    if (h.isConnected) aviso(`Guardado: ${r.anadidas.toLocaleString("es-ES")} palabras nuevas (${r.palabras.toLocaleString("es-ES")} en total). Los próximos tests las usarán.`);
  };
  h.querySelector("[data-cerrar]").onclick = cerrar;
  h.querySelector("[data-enviar]").onclick = async (ev) => {
    const b = ev.currentTarget;
    b.disabled = true;
    aviso("Preparando los archivos del tema…");
    try {
      const r = await api(`/api/convocatorias/${encodeURIComponent(convId)}/temas/${n}/enviar-notebook`, { method: "POST" });
      const lista = r.archivos.length === 1 ? r.archivos[0] : `${r.archivos.length} archivos (${r.archivos.join(", ")})`;
      if (AUDIO_MOVIL) {
        if (!window.OpoAudio?.compartir) throw new Error("Actualiza la app para poder compartir archivos (Ajustes › Buscar actualizaciones).");
        OpoAudio.compartir(JSON.stringify(r.archivos));
        aviso("Preparando el PDF… En el menú que aparece, toca NotebookLM. Si en unos segundos no aparece nada, usa «Copiar apuntes» (más abajo).");
      } else if (r.carpeta_abierta) {
        aviso(`Abierta la carpeta «Para Gemini Notebook» con ${lista}. Ahora «Abrir Gemini Notebook» y arrástralos.`);
      } else {
        aviso(`Preparados ${lista} en la carpeta «Para Gemini Notebook», dentro de la carpeta datos de la app.`);
      }
      hecho(1);
    } catch (e) { aviso(e.message, true); }
    b.disabled = false;
  };
  h.querySelector("[data-copiar-ap]").onclick = async (ev) => {
    ev.preventDefault();
    try {
      const r = await fetch(`/api/convocatorias/${encodeURIComponent(convId)}/temas/${n}/notebooklm`);
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).detail || "No se han podido leer los apuntes del tema");
      await copiarTexto(await r.text());
      hecho(1); aviso("Apuntes copiados. En Gemini Notebook: Crear › Texto copiado › pega › Insertar.");
    } catch (e) {
      aviso(e.message + " Otra opción: en Gemini Notebook, en vez de «Texto copiado», usa «Subir archivo» con el PDF del BOE de las normas del tema (lo tienes en Temario, al abrir el tema).", true);
    }
  };
  h.querySelector("[data-copiar-pet]").onclick = async () => {
    try { await copiarTexto(peticion); hecho(2); aviso("Petición copiada. Pégala en el chat de Gemini Notebook."); } catch (e) { aviso(e.message, true); }
  };
  const archivo = h.querySelector("[data-archivo]");
  h.querySelector("[data-elegir]").onclick = () => { archivo.value = ""; archivo.click(); };
  archivo.onchange = async () => {
    const f = archivo.files[0];
    if (!f) return;
    const fd = new FormData(); fd.append("archivo", f);
    try { await guardar(fd); } catch (e) { aviso(e.message, true); }
  };
  h.querySelector("[data-guardar]").onclick = async () => {
    const texto = h.querySelector("textarea").value;
    if (!texto.trim()) { aviso("Pega primero el texto.", true); return; }
    const fd = new FormData(); fd.append("texto", texto);
    try { await guardar(fd); } catch (e) { aviso(e.message, true); }
  };
  const imagen = h.querySelector("[data-imagen]");
  h.querySelector("[data-elegir-img]").onclick = () => { imagen.value = ""; imagen.click(); };
  imagen.onchange = async () => {
    const f = imagen.files[0];
    if (!f) return;
    const fd = new FormData();
    fd.append("archivo", f); fd.append("tipo", h.querySelector("[data-tipo]").value); fd.append("titulo", "");
    aviso("Guardando la imagen…");
    try {
      await api(urlImgNb(convId, n), { method: "POST", body: fd });
      hecho(4);
      if (op.alImagen) await op.alImagen();
      if (h.isConnected) aviso("Imagen guardada. La ves en el tema del Temario y en la sección Gemini Notebook.");
    } catch (e) { aviso(e.message, true); }
  };
  h.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

async function pintarNotebook(convId) {
  const caja = $("#deNotebook");
  if (!caja) return;
  let d;
  try { d = await api(`/api/convocatorias/${encodeURIComponent(convId)}/notebook`); } catch { caja.remove(); return; }
  if (!$("#deNotebook")) return;
  const base = (n) => `/api/convocatorias/${encodeURIComponent(convId)}/temas/${n}/mis-apuntes`;
  const conTexto = d.temas.filter((t) => t.palabras).length;
  if (IR_A_NOTEBOOK) PLEG_ABIERTOS.add("pl-deNotebook");   // desde el menú: abierto
  caja.innerHTML = `
    <h2 class="tit-ex h-ico" style="--h:var(--ok)">${ico("libro")}Gemini Notebook (antes NotebookLM): guías y resúmenes de cada tema
      ${ayudaIco(`<p><b>Gemini Notebook</b> (antes <b>NotebookLM</b>; de Google y gratis) lee tus apuntes y te hace guías de estudio,
      resúmenes, tarjetas, <b>mapas mentales</b>, <b>infografías</b> y respuestas a tus dudas. Se usa en su web, con tu cuenta de Google.</p>
      <p>Lo que traigas aquí se guarda en el tema: de los textos, <b>los tests sacan preguntas también</b>; las imágenes las ves también
      en el <b>Temario</b>, al abrir el tema.</p>`, "Gemini Notebook")}</h2>
    ${conTexto ? `<p class="muted small">Ya tienes apuntes de Gemini Notebook en ${conTexto} ${conTexto === 1 ? "tema" : "temas"}.</p>` : ""}
    <ol class="pasos-asis nb-resumen">
      <li><span class="num">1</span><div>Pulsa <b>Usar Gemini Notebook</b> en el tema que quieras (lista de abajo).</div></li>
      <li><span class="num">2</span><div>Pulsa <b>Enviar a Gemini Notebook</b>: le llegan los apuntes y los PDF del tema, sin copiar nada.</div></li>
      <li><span class="num">3</span><div>Estudia allí. Si quieres, trae la guía que te haga y los tests la usarán.</div></li>
    </ol>
    <div class="fila-asis"><a class="btn btn-sec" href="${NOTEBOOKLM}" target="_blank" rel="noopener">${ico("libro")}Abrir Gemini Notebook</a>
      <span class="muted small">se abre en la web de Google con tu cuenta</span></div>
    <details class="ayuda-coche"><summary>${ico("info")}Qué más puedes traer de Gemini Notebook y cómo</summary>
      <ul class="small">
        <li><b>Informes y guías de estudio</b>: en Notebook, menú ⋮ del informe › <b>Exportar a Docs</b>. En Google Docs, descárgalo como
          <b>Word (.docx)</b> o <b>Texto sin formato (.txt)</b> (en el ordenador: Archivo › Descargar; en el móvil: ⋮ › Compartir y exportar › Guardar como).
          Luego, aquí, <b>Importar</b> › <b>Elegir archivo</b>.</li>
        <li><b>Tablas</b>: menú ⋮ › <b>Exportar a Sheets</b> › descárgala como <b>.csv</b> e impórtala igual.</li>
        <li><b>Respuestas del chat, notas, tarjetas o cuestionarios</b>: selecciónalos y cópialos; aquí, <b>Importar</b> › pega el texto › <b>Guardar texto</b>.</li>
        <li><b>Mapa mental</b> e <b>infografía</b>: ábrelos en Notebook y usa su botón de <b>descargar</b> (⤓, o menú ⋮ › Descargar): se guardan como imagen.
          Aquí, en el tema, pulsa <b>Imagen</b> y elígela. Mejor en la <b>web</b> (Chrome): la app de Notebook del móvil no siempre deja descargarlas.</li>
        <li><b>Presentación</b> (diapositivas): descárgala en <b>PDF</b> y añádela en <b>Temario</b> › el tema › <b>Mis apuntes y archivos</b> › Añadir archivo
          (su texto irá a los tests). Si quieres verla como imagen, haz una captura de cada diapositiva y añádela con <b>Imagen</b>.</li>
        <li><b>Tarjetas</b> y <b>cuestionarios</b>: practícalos allí. Si te deja copiarlos, pégalos aquí y los tests los usarán.</li>
        <li><b>Resumen en vídeo</b>: míralo en Notebook (ocupa mucho para guardarlo aquí). El <b>resumen de audio</b> se añade en <b>Escuchar</b>.</li>
        <li>Cada importación se <b>añade</b> a lo que ya tenía el tema. Para empezar de cero, quítalo con la papelera.</li>
      </ul>
      <p class="small muted">La app no se conecta a tu cuenta de Google: tú exportas y lo traes. Se guarda solo en este ${AUDIO_MOVIL ? "móvil" : "ordenador"}.</p>
    </details>
    <div class="lista-esc">${d.temas.map((t) => `
      <div class="item-esc">
        <div><b>Tema ${t.numero}</b> <span class="muted">${esc(sinTema(t.titulo, t.numero))}</span></div>
        <span class="acciones-esc">
          ${t.palabras ? `<span class="chip verde" title="Palabras traídas de Gemini Notebook">${t.palabras.toLocaleString("es-ES")} palabras</span>
            <button class="btn btn-fantasma" data-ver="${t.numero}">${ico("ojo")}Ver</button>` : ""}
          ${t.imagenes.length ? `<span class="chip verde" title="Imágenes traídas de Gemini Notebook">${t.imagenes.length} ${t.imagenes.length === 1 ? "imagen" : "imágenes"}</span>` : ""}
          <button class="btn ${t.palabras ? "btn-fantasma" : "btn-sec"}" data-imp="${t.numero}">${ico("libro")}${t.palabras ? "Añadir más" : "Usar Gemini Notebook"}</button>
          <button class="btn btn-fantasma" data-img-add="${t.numero}" title="Añadir un mapa mental, una infografía u otra imagen de Notebook">${ico("imagen")}Imagen</button>
          ${t.palabras ? `<button class="btn btn-fantasma icono" data-borrar="${t.numero}" title="Quitar lo traído de Gemini Notebook a este tema" aria-label="Quitar">${ico("papelera")}</button>` : ""}
        </span>
      </div>
      <div data-imgs="${t.numero}">${miniaturasNb(convId, t.numero, t.imagenes, true)}</div>
      <div class="hueco-asis" data-hueco="${t.numero}"></div>`).join("")}</div>
    <input type="file" id="imagenNb" accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" hidden>
    <p id="nbEstado" class="small"></p>`;

  if (IR_A_NOTEBOOK) { IR_A_NOTEBOOK = false; caja.style.scrollMarginTop = "72px"; for (const ms of [150, 700, 1500]) setTimeout(() => caja.isConnected && caja.scrollIntoView({ block: "start" }), ms); }   // lo de arriba carga a la vez y lo empuja
  const estado = (txt, error) => { const e = $("#nbEstado"); if (e) { e.style.color = error ? "var(--danger)" : ""; e.textContent = txt; } };
  const cerrarTodo = () => caja.querySelectorAll("[data-hueco]").forEach((h) => (h.innerHTML = ""));

  // Imágenes: añadir (con su tipo y título), ver en grande y quitar
  const inputImg = $("#imagenNb");
  let imgPendiente = null;   // { n, tipo, titulo, aviso }
  inputImg.onchange = async () => {
    const f = inputImg.files[0], p = imgPendiente;
    if (!f || !p) return;
    const fd = new FormData();
    fd.append("archivo", f); fd.append("tipo", p.tipo); fd.append("titulo", p.titulo);
    p.aviso("Guardando la imagen…");
    try {
      await api(urlImgNb(convId, p.n), { method: "POST", body: fd });
      await pintarNotebook(convId);
      estado(`Tema ${p.n}: imagen guardada («${p.titulo || p.tipo}»). La verás también en el Temario, al abrir el tema.`);
    } catch (e) { p.aviso(e.message, true); }
  };
  caja.querySelectorAll("[data-img-add]").forEach((b) => (b.onclick = () => {
    const n = Number(b.dataset.imgAdd);
    cerrarTodo();
    const h = caja.querySelector(`[data-hueco="${n}"]`);
    h.innerHTML = `
      <div class="asistente">
        <div class="asis-cab"><b>Añadir una imagen de Gemini Notebook · tema ${n}</b><button class="btn btn-fantasma icono" data-cerrar aria-label="Cerrar">✕</button></div>
        <p class="small">En Gemini Notebook (mejor en la web, con Chrome), abre el <b>mapa mental</b> o la <b>infografía</b> del tema y pulsa su botón
          de <b>descargar</b> (⤓, o menú ⋮ › Descargar). Luego elige aquí qué es y el archivo descargado (PNG o JPG).</p>
        <div class="fila-asis">
          <label class="small">Qué es <select data-tipo>${["Mapa mental", "Infografía", "Diapositiva", "Otra"].map((x) => `<option>${x}</option>`).join("")}</select></label>
          <label class="small">Título (opcional) <input data-titulo maxlength="80" placeholder="p. ej. Órganos y plazos"></label>
        </div>
        <div class="fila-asis"><button class="btn btn-primario" data-elegir-img>${ico("imagen")}Elegir la imagen</button></div>
        <p class="small" data-estado-img></p>
      </div>`;
    const aviso = (txt, error) => { const e = h.querySelector("[data-estado-img]"); if (e) { e.style.color = error ? "var(--danger)" : ""; e.textContent = txt; } };
    h.querySelector("[data-cerrar]").onclick = cerrarTodo;
    h.querySelector("[data-elegir-img]").onclick = () => {
      imgPendiente = { n, tipo: h.querySelector("[data-tipo]").value, titulo: h.querySelector("[data-titulo]").value.trim(), aviso };
      inputImg.value = ""; inputImg.click();
    };
    h.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }));
  d.temas.forEach((t) => {
    const zona = caja.querySelector(`[data-imgs="${t.numero}"]`);
    if (!zona || !t.imagenes.length) return;
    zona.querySelectorAll("[data-img-ver]").forEach((b) => (b.onclick = () => visorImagenesNb(convId, t.numero, t.imagenes, Number(b.dataset.imgVer))));
    zona.querySelectorAll("[data-img-borrar]").forEach((b) => (b.onclick = async () => {
      if (!confirm(`¿Quitar esta imagen del tema ${t.numero}?`)) return;
      try {
        await api(urlImgNb(convId, t.numero, b.dataset.imgBorrar), { method: "DELETE" });
        await pintarNotebook(convId);
        estado(`Imagen quitada del tema ${t.numero}.`);
      } catch (e) { estado(e.message, true); }
    }));
  });

  caja.querySelectorAll("[data-imp]").forEach((b) => (b.onclick = () => {
    const n = Number(b.dataset.imp);
    cerrarTodo();
    asistenteNotebook(caja.querySelector(`[data-hueco="${n}"]`), convId, n, {
      cerrar: cerrarTodo,
      alGuardar: async (r) => { await pintarNotebook(convId);
        estado(`Tema ${n}: añadidas ${r.anadidas.toLocaleString("es-ES")} palabras (${r.palabras.toLocaleString("es-ES")} en total). Los próximos tests las usarán.`); },
      alImagen: async () => { await pintarNotebook(convId); estado(`Tema ${n}: imagen guardada. La verás también en el Temario, al abrir el tema.`); },
    });
  }));

  caja.querySelectorAll("[data-ver]").forEach((b) => (b.onclick = async () => {
    const n = Number(b.dataset.ver);
    const h = caja.querySelector(`[data-hueco="${n}"]`);
    if (h.querySelector(".lectura-nb")) { h.innerHTML = ""; return; }
    cerrarTodo();
    try {
      const { texto } = await api(base(n));
      h.innerHTML = `<div class="asistente"><div class="asis-cab"><b>Lo traído de Gemini Notebook · tema ${n}</b>
        <button class="btn btn-fantasma icono" data-cerrar aria-label="Cerrar">✕</button></div>
        <div class="lectura-nb">${esc(texto)}</div></div>`;
      h.querySelector("[data-cerrar]").onclick = cerrarTodo;
    } catch (e) { estado(e.message, true); }
  }));

  caja.querySelectorAll("[data-borrar]").forEach((b) => (b.onclick = async () => {
    if (!confirm(`¿Quitar lo traído de Gemini Notebook al tema ${b.dataset.borrar}? Los apuntes de la app no se tocan.`)) return;
    try {
      await api(base(b.dataset.borrar), { method: "DELETE" });
      await pintarNotebook(convId);
      estado(`Quitado lo traído de Gemini Notebook al tema ${b.dataset.borrar}.`);
    } catch (e) { estado(e.message, true); }
  }));
}
