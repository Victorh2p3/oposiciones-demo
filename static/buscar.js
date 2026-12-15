/* Temario › cada tema › «Buscar material de este tema»: para los temas sin apuntes (técnicos, sin ley en el BOE…).
   1. Búsquedas de Google ya escritas con el título del tema (PDF, webs oficiales, otras convocatorias, guía de la norma).
   2. Petición para una IA que busca en internet (Gemini, Perplexity): copiar y abrir.
   3. Pegar el enlace de lo encontrado y añadirlo al tema (anadirSuelto, static/portal.js → «Documento suelto»).
   No se automatiza ninguna búsqueda: los enlaces los abre el usuario en su navegador. No se manda nada a esas webs
   salvo el título del tema que va en la propia búsqueda.
   © VicH. · autor y propietario. Todos los derechos reservados. */

const _BM_VACIAS = new Set(("de del la las el los y e o u a al en con por para sus su se que lo un una unos unas " +
  "como entre sobre sin según desde hasta ante tras otros otras otro otra este esta estos estas dicho dicha cual cuales " +
  "aprueba aprueban regula establece establecen modifica disposiciones general generales normas aspectos conceptos " +
  "concepto especial referencia relación respecto materia caso casos mínimas mínimos ámbito principales tipos clases enero febrero marzo abril mayo " +
  "junio julio agosto septiembre octubre noviembre diciembre").split(" "));

/* Palabras con las que buscar el tema: sin fechas, artículos ni números romanos de parte («(II)»). Máx. n. */
function _bmClaves(titulo, n = 6) {
  const limpio = titulo
    .replace(/\((?:[IVXL]+|\d+)\)/g, " ")
    .replace(/,?\s*de\s+\d{1,2}\s+de\s+[a-záéíóú]+(\s+de\s+\d{4})?/gi, " ")
    .replace(/por (el|la) que se [^,.:;]*/gi, " ")
    .replace(/[«»"“”()¿?¡!;]/g, " ");
  const vistas = new Set(), out = [];
  for (const p of limpio.split(/[\s,.:]+/)) {
    const w = p.replace(/^[-–]+|[-–]+$/g, "");
    const k = w.toLowerCase();
    if (!w || vistas.has(k) || _BM_VACIAS.has(k)) continue;
    if (w.length < 3 && !/\d/.test(w)) continue;
    vistas.add(k); out.push(w);
    if (out.length >= n) break;
  }
  return out.join(" ");
}

/* «Ingeniero/a Técnico/a Industrial – lista de reserva…» → «Ingeniero Técnico Industrial» */
function _bmPlaza(conv) {
  return (conv.titulo || "").split(/\s[–—-]\s|,|\(/)[0].replace(/\/as?\b/g, "").replace(/\s+/g, " ").trim().slice(0, 60);
}

const _bmGoogle = (q) => `https://www.google.com/search?q=${encodeURIComponent(q)}`;

function _bmBusquedas(conv, t) {
  const c = _bmClaves(t.titulo), plaza = _bmPlaza(conv);
  const lista = [
    { tit: "Apuntes y temarios en PDF", q: `${c} temario apuntes filetype:pdf -comprar -tienda` },
    { tit: "Guías y documentos oficiales", q: `${c} guía (site:gob.es OR site:edu.es OR site:europa.eu)` },
    { tit: "Manuales técnicos y de FP", q: `${c} manual formación profesional filetype:pdf` },
  ];
  if (plaza) lista.push({ tit: "Temarios de otras convocatorias", q: `${_bmClaves(t.titulo, 4)} "${plaza}" temario oposición -academia` });
  if (t.normativa.length) {
    const norma = _bmClaves(t.normativa[0], 7);
    lista.push({ tit: "Guía de aplicación de la norma", q: `${norma} guía técnica de aplicación filetype:pdf` });
  }
  return lista;
}

function _bmPeticion(conv, t) {
  const plaza = _bmPlaza(conv);
  return `Estoy preparando una oposición${plaza ? ` de ${plaza}` : ""}${conv.organismo ? ` (${conv.organismo})` : ""}.\n` +
    `Busca material para estudiar este tema del temario:\n«${t.titulo}»\n` +
    (t.normativa.length ? `Normativa relacionada: ${t.normativa.join("; ")}.\n` : "") +
    `\nDame entre 5 y 8 fuentes fiables y gratuitas, preferiblemente oficiales (ministerios, organismos públicos, ` +
    `universidades, guías técnicas) o documentos PDF. Para cada una: el enlace, una línea con lo que cubre del tema y ` +
    `su fecha o versión. Avisa si alguna puede estar desactualizada por cambios de normativa. ` +
    `No incluyas material de pago de academias. No inventes enlaces: si no estás seguro de una dirección, no la pongas.`;
}

function _bmAyuda() {
  return ayudaIco(`<p>Para los temas de los que no tienes apuntes. La app no busca sola: te deja las búsquedas escritas y
    tú eliges el buen documento.</p>
    <p><b>1. Google:</b> cada botón abre una búsqueda ya preparada con las palabras del tema (solo PDF, solo webs
    oficiales…).</p>
    <p><b>2. IA que busca en internet:</b> copia la petición y pégala en Gemini; en Perplexity ya va escrita. Abre tú los
    enlaces que te dé: a veces se inventan direcciones.</p>
    <p><b>3. Traer lo encontrado:</b> pega el enlace del PDF, Word, .odt o página web. Se guarda en «Mis apuntes y
    archivos» de este tema y los tests sacan preguntas de ahí.</p>
    <p>Prefiere lo oficial y mira la fecha. No uses temarios de pago copiados: tienen derechos de autor.</p>`,
    "Buscar material de este tema");
}

function pintarBuscarTema(convId, conv, t, caja) {
  caja.onclick = (ev) => ev.stopPropagation();
  caja.onkeydown = (ev) => ev.stopPropagation();
  let abierto = false;
  const pintar = () => {
    if (!abierto) {
      caja.innerHTML = `<div class="bm-caja bm-plegada">
        <button type="button" class="bm-abrir" data-bm="abrir">${ico("buscar")}<span><b>Buscar material de este tema</b>
          <small>Búsquedas ya escritas, petición para la IA y traer lo que encuentres</small></span><span class="flecha">›</span></button>
      </div>`;
      caja.querySelector("[data-bm=abrir]").onclick = () => { abierto = true; pintar(); };
      return;
    }
    const peticion = _bmPeticion(conv, t);
    caja.innerHTML = `<div class="bm-caja">
      <div class="bm-cab">${ico("buscar")}<b>Buscar material de este tema</b>${_bmAyuda()}
        <button type="button" class="bm-cerrar" data-bm="cerrar" title="Cerrar" aria-label="Cerrar">${ico("cerrar")}</button></div>

      <div class="bm-paso"><span class="bm-n">1</span><div class="bm-cuerpo">
        <b>Busca en Google</b> <span class="muted small">(se abre en tu navegador)</span>
        <div class="bm-google">${_bmBusquedas(conv, t).map((b) => `<a class="bm-q" href="${esc(_bmGoogle(b.q))}" target="_blank"
          rel="noopener" title="${esc(b.q)}">${esc(b.tit)} ↗</a>`).join("")}</div>
      </div></div>

      <div class="bm-paso"><span class="bm-n">2</span><div class="bm-cuerpo">
        <b>Pregunta a una IA que busca en internet</b>
        <div class="bm-ia">
          <button type="button" class="btn btn-sec btn-peq" data-bm="copiar">${ico("lista")}Copiar la petición</button>
          <a class="btn btn-sec btn-peq" href="https://gemini.google.com/app" target="_blank" rel="noopener" data-bm-gemini>Abrir Gemini ↗</a>
          <a class="btn btn-sec btn-peq" href="https://www.perplexity.ai/search?q=${encodeURIComponent(peticion)}" target="_blank" rel="noopener">Perplexity (ya escrita) ↗</a>
        </div>
        <details class="bm-ver"><summary class="small">Ver la petición</summary><pre class="bm-pet">${esc(peticion)}</pre></details>
      </div></div>

      <div class="bm-paso"><span class="bm-n">3</span><div class="bm-cuerpo">
        <b>Trae lo que encuentres a este tema</b>
        <div class="bm-traer">
          <input type="url" class="bm-url" placeholder="Pega aquí el enlace (PDF, Word o página web)" inputmode="url" autocomplete="off">
          <button type="button" class="btn btn-buscar-mat" data-bm="traer">${ico("bajar")}Añadir al tema ${t.numero}</button>
        </div>
      </div></div>
      <p class="small bm-aviso" aria-live="polite"></p>
    </div>`;
    const av = caja.querySelector(".bm-aviso");
    const avisar = (txt, mal) => { av.innerHTML = txt; av.classList.toggle("mal", !!mal); };
    caja.querySelector("[data-bm=cerrar]").onclick = () => { abierto = false; pintar(); document.dispatchEvent(new Event("bm-cerrado")); };
    const copiar = async () => {
      try { await copiarTexto(peticion); avisar("✓ Petición copiada. Pégala en la IA y abre tú los enlaces que te dé."); }
      catch { avisar("No se ha podido copiar: abre «Ver la petición» y cópiala a mano.", true); }
    };
    caja.querySelector("[data-bm=copiar]").onclick = copiar;
    caja.querySelector("[data-bm-gemini]").addEventListener("click", () => { copiar(); });   // copia y abre a la vez
    const input = caja.querySelector(".bm-url"), boton = caja.querySelector("[data-bm=traer]");
    const traer = async () => {
      const url = input.value.trim();
      if (!/^https?:\/\/\S+$/i.test(url)) { avisar("Pega un enlace completo, que empiece por https://", true); input.focus(); return; }
      boton.disabled = input.disabled = true;
      try {
        const r = await anadirSuelto(convId, t.numero, url, (m) => avisar(`<span class="spinner peq"></span> ${esc(m)}`));
        const nom = (r.origen || "").replace(/^Documento:\s*/, "") || "el documento";
        input.value = "";
        avisar(`✓ Añadido «${esc(nom)}». Está en «Mis apuntes y archivos» de este tema y los próximos tests ya preguntan por él.`);
        const mis = caja.closest(".tema")?.querySelector(".mis-archivos[data-cargado]");
        if (mis && typeof pintarMisArchivos === "function") pintarMisArchivos(convId, t.numero, mis);
      } catch (e) { avisar(esc(e.message), true); }
      finally { boton.disabled = input.disabled = false; }
    };
    boton.onclick = traer;
    input.addEventListener("keydown", (ev) => ev.key === "Enter" && traer());
  };
  pintar();
}
