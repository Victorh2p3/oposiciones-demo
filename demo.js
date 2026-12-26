/* ===== Demo web de Oposiciones: la app de verdad, sin servidor.
   Responde a sus peticiones /api/… con las respuestas grabadas (demo-datos.js, de demo/construir.py) y simula lo que
   cambia: hacer un test con el banco de ejemplo y corregirlo con la misma regla que la app (penalización de las bases).
   No hay IA, ni claves, ni datos de nadie, y no se guarda nada: al recargar, todo vuelve a empezar.
   © VicH. · autor y propietario. Todos los derechos reservados. */
(function () {
  "use strict";
  const D = window.DEMO_DATOS || {};
  const BANCO = window.DEMO_BANCO || [];
  const CID = window.DEMO_CONV;
  const tests = {};          // tests hechos en esta visita
  const nuevos = [];         // sus resultados (se suman al historial de ejemplo)
  window.DEMO = true;

  const INSTALAR = "Esto es una demostración: aquí no se guarda nada. Para usarlo con tu oposición, instala la app (botón «Instalar la app»).";
  const NO_IA = "En la demostración no hay IA. En la app, la IA hace esto con tu clave gratuita de Gemini.";
  const MENSAJES = [
    [/^\/api\/bases$/, "En la demostración no se analizan bases. En la app subes el PDF de tu convocatoria y en 1–3 minutos tienes su temario, pruebas y penalización."],
    [/^\/api\/buscador\/(buscar|analizar|seguir|dejar)$/, "En la demostración no se busca en los boletines. En la app busca en el BOE (toda España) y, en Canarias, también en el BOC y sus boletines provinciales, lo que encaja contigo."],
    [/^\/api\/ajustes\/clave/, "En la demostración no se ponen claves. En la app pegas aquí tu clave gratuita de Gemini."],
    [/\/mis-apuntes$/, "En la demostración no se añaden archivos. En la app guardas aquí tus PDF y apuntes y los tests sacan preguntas de ellos."],
    [/\/temas\/\d+\/(apuntes|audio|notebooklm)$/, NO_IA],
    [/\/pdfs?(\/|$)/, "En la demostración no se descargan los PDF del BOE. En la app se guardan en el tema y puedes subrayarlos y tomar notas."],
    [/^\/api\/examen$/, "En la demostración solo están el test por temas y el simulacro. En la app también el examen completo con todas sus partes."],
    [/^\/api\/norma\/articulo/, "En la demostración no se abre el texto del BOE. En la app, «Leer art.» te enseña el artículo vigente con el apartado de la pregunta resaltado."],
    [/^\/api\/convocatorias\/[^/]+\/bases/, "En la demostración no se guardan PDF. En la app, el PDF de las bases se guarda solo al analizarlas y lo tienes siempre aquí, para leerlo y subrayarlo."],
    [/^\/api\/convocatorias\/[^/]+$/, "En la demostración no se puede borrar la oposición de ejemplo."],
  ];

  const ok = (cuerpo) => ({ status: 200, cuerpo });
  const no = (detail, status = 400) => ({ status, cuerpo: { detail } });
  const copia = (x) => JSON.parse(JSON.stringify(x));
  const barajar = (l) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

  /* ----- tests: los mismos datos y la misma corrección que la app (practica._corregir) */
  function crearTest(j) {
    const modo = j.modo || "temas";
    if (modo === "supuesto") return no("En la demostración no hay supuestos prácticos: en la app la IA redacta un caso con preguntas sobre tus temas.");
    const temas = modo === "simulacro" || !(j.temas || []).length ? [...new Set(BANCO.map((q) => q.tema))] : j.temas.map(Number);
    const disponibles = barajar(BANCO.filter((q) => temas.includes(q.tema)).map(copia));
    if (!disponibles.length) return no("No hay preguntas de ejemplo de esos temas.");
    const n = Math.max(1, Math.min(modo === "simulacro" ? 20 : Number(j.num) || 10, disponibles.length));
    const id = "d" + Date.now().toString(16);   // como los de la app: solo 0-9, a-f y guiones
    tests[id] = {
      id, convocatoria: CID, modo, creado: new Date().toISOString().slice(0, 19), prueba: "Primer ejercicio", opciones: 4,
      penal_num: 1, penal_den: 3, duracion_min: modo === "simulacro" ? Math.round(60 * n / 50) : 0, temas, titulo_caso: "", caso: "",
      entrega: null, examen: null, dificultad: j.dificultad || "normal", origen: { banco: n, nuevas: 0, modo: "mixto" }, ia: [],
      aviso: n < (Number(j.num) || n) ? `En la demostración hay ${n} preguntas de esos temas; en la app la IA hace todas las que pidas.` : "",
      preguntas: disponibles.slice(0, n),
    };
    return ok({ id });
  }
  function publica(t) {
    if (t.entrega) return t;
    return { ...t, preguntas: t.preguntas.map((p) => ({ tema: p.tema, enunciado: p.enunciado, opciones: p.opciones })) };
  }
  function corregir(t, j) {
    if (t.entrega) return t;
    const n = t.preguntas.length;
    const resp = [...(j.respuestas || []), ...Array(n).fill(null)].slice(0, n);
    let aciertos = 0, fallos = 0, blancos = 0;
    const porTema = {};
    t.preguntas.forEach((p, i) => {
      const r = resp[i], e = (porTema[p.tema] ||= { aciertos: 0, fallos: 0, blancos: 0 });
      if (!Number.isInteger(r) || r < 0 || r >= p.opciones.length) { blancos++; e.blancos++; }
      else if (r === p.correcta) { aciertos++; e.aciertos++; }
      else { fallos++; e.fallos++; }
    });
    const neto = aciertos - (t.penal_num / t.penal_den) * fallos;
    const nota = Math.max(0, neto) * 10 / n;
    t.entrega = {
      fecha: new Date().toISOString().slice(0, 19), segundos: Math.round(j.segundos || 0),
      respuestas: resp.map((r) => (Number.isInteger(r) ? r : null)), aciertos, fallos, blancos,
      neto: Math.round(neto * 1000) / 1000, nota: Math.round(nota * 100) / 100, aprobado: nota >= 5,
      por_tema: Object.fromEntries(Object.entries(porTema).sort((a, b) => a[0] - b[0])),
    };
    nuevos.unshift({ test: t.id, modo: t.modo, preguntas: n, dificultad: t.dificultad,
      ...Object.fromEntries(["fecha", "segundos", "aciertos", "fallos", "blancos", "nota", "aprobado", "por_tema"].map((k) => [k, t.entrega[k]])) });
    return t;
  }
  function referencias(t) {
    return { referencias: t.preguntas.map((p) => ({ url: "https://www.google.com/search?q=" + encodeURIComponent(p.referencia + " texto oficial"),
      boe: false, norma: "", articulo: "" })) };
  }
  function resultados() {
    const r = copia(D[`/api/convocatorias/${CID}/resultados`] || { intentos: [], temas: {}, apuntes: [] });
    r.intentos = [...nuevos, ...r.intentos];
    for (const h of nuevos) for (const [k, v] of Object.entries(h.por_tema)) {
      const e = (r.temas[k] ||= { aciertos: 0, fallos: 0, blancos: 0, total: 0, porcentaje: 0 });
      e.aciertos += v.aciertos; e.fallos += v.fallos; e.blancos += v.blancos;
      e.total = e.aciertos + e.fallos + e.blancos;
      e.porcentaje = e.total ? Math.round(100 * e.aciertos / e.total) : 0;
    }
    return r;
  }

  /* ----- quién responde a cada petición */
  function responder(metodo, ruta, cuerpo) {
    const path = ruta.split("?")[0];
    let j = {};
    try { j = typeof cuerpo === "string" && cuerpo ? JSON.parse(cuerpo) : {}; } catch { /* formulario */ }
    let x;
    if (metodo === "POST" && path === "/api/practica") return crearTest(j);
    if ((x = path.match(/^\/api\/practica\/([^/]+)\/estado$/))) return ok({ estado: "listo", fase: "Listo", hecho: 1, total: 1 });
    if ((x = path.match(/^\/api\/practica\/([^/]+)\/progreso$/))) return ok({ ok: true });
    if ((x = path.match(/^\/api\/practica\/([^/]+)\/entregar$/)) && tests[x[1]]) return ok(corregir(tests[x[1]], j));
    if ((x = path.match(/^\/api\/practica\/([^/]+)\/referencias$/)) && tests[x[1]]) return ok(referencias(tests[x[1]]));
    if ((x = path.match(/^\/api\/practica\/([^/]+)$/)) && tests[x[1]]) {
      if (metodo === "DELETE") { delete tests[x[1]]; return ok({ borrados: 1 }); }
      return ok(publica(tests[x[1]]));
    }
    if (path === `/api/convocatorias/${CID}/resultados`) return ok(resultados());
    if (path === "/api/actividad" && metodo === "POST") return ok({ ok: true });
    if (path.startsWith("/api/analisis")) return ok({ estado: "libre" });
    if (path === "/api/audio-listos") return ok(D[path] || { listos: [] });   // en la demo no hay Descargas que mirar
    if (metodo === "POST" && path === `/api/convocatorias/${CID}/leyes` && D[path + "#revisar"]) { D[path] = D[path + "#revisar"]; return ok(D[path]); }
    if (metodo === "PUT" && (x = path.match(/^\/api\/convocatorias\/([^/]+)\/pruebas\/(\d+)$/)) && D[`/api/convocatorias/${x[1]}`]) {
      const c = D[`/api/convocatorias/${x[1]}`], p = c.pruebas[Number(x[2])];
      if (!p) return no("No existe esa prueba", 404);
      ["opciones_por_pregunta", "num_preguntas", "num_reserva", "duracion_minutos"].forEach((k) => { if (Number.isInteger(j[k])) p[k] = j[k]; });
      if (j.penal != null) p.penal_usuario = j.penal;
      if (j.nota_minima) p.nota_minima = j.nota_minima;
      if (j.sin_tiempo) { p.sin_tiempo = true; p.duracion_minutos = 0; }
      p.corregida_a_mano = true;
      return ok(c);
    }
    if (metodo === "PUT" && (x = path.match(/^\/api\/convocatorias\/([^/]+)\/territorio$/)) && D[path]) {   // la comunidad, solo en esta visita
      const t = D[path], k = j.comunidad || "";
      const nombre = (t.opciones.find(([c]) => c === k) || [])[1] || "";
      Object.assign(t, { comunidad: nombre ? k : "", nombre, estatal: k === "estatal", manual: !!k });
      return ok(t);
    }
    if (metodo === "POST" && /\/preguntar$/.test(path)) return ok({ respuesta: "En la demostración no hay IA. En la app, la IA lee tus apuntes de todos los temas y te contesta solo con ellos (y con la revisión de leyes del BOE), diciéndote en qué temas mirarlo.", temas: [1], encontrado: true, fragmentos: 12, total_fragmentos: 40, sin_apuntes: false });
    if (metodo === "POST" && /\/rehacer-apuntes$/.test(path)) return no(NO_IA);
    if (metodo !== "GET" && /\/texto-boe$/.test(path)) return no("En la demostración no se baja el BOE. En la app, este botón trae el texto vigente de la parte de la ley que es de este tema y te dice qué artículos incluye y cuáles deja fuera; desde ahí los tests preguntan también por la letra de la ley.");
    if (metodo !== "GET" && /\/desarrollo(\/|$)/.test(path)) return no("En la demostración no hay IA. En la app te hace una pregunta de ese tema, escribes la respuesta y te la corrige punto por punto con tus apuntes: qué está bien, qué falta y qué está mal, con una nota orientativa.");
    if (metodo === "POST" && /\/portal\/suelto$/.test(path)) return no("En la demostración no se leen enlaces. En la app, pega el enlace del PDF, Word o página web que hayas encontrado y se añade a los apuntes de ese tema: los tests preguntan también por él.");
    if (metodo === "POST" && /\/portal(\/|$)/.test(path)) return no("En la demostración no se leen portales ni enlaces. En la app, pega la dirección del portal de transparencia de tu Cabildo, Ayuntamiento o Diputación (o de varios) y te propone sus reglamentos y ordenanzas en cada tema; o pega el enlace de una norma suelta y elige el tema.");
    if (path === "/api/ayuda/preguntar") return ok({ respuesta: "En la demostración no hay IA, pero el buscador de arriba sí funciona. En la app, la IA te contesta con tus palabras y te lleva al sitio.", tarea: "" });
    // cambios que se ven en pantalla mientras dura la visita (no se guardan)
    if (metodo === "PUT" && path === `/api/convocatorias/${CID}/seguimiento`) { Object.assign(D[path] ||= {}, j); return ok(D[path]); }
    if (metodo === "PUT" && path === "/api/aspecto") { D[path] = { ...(D[path] || {}), ...j }; return ok(D[path]); }
    if (metodo === "PUT" && /^\/api\/audio-ia\/(nivel|modo)$/.test(path)) { Object.assign(D["/api/audio-ia"] ||= {}, j); return ok(D["/api/audio-ia"]); }
    if (metodo === "POST" && (x = path.match(/^\/api\/convocatorias\/([^/]+)\/valoracion$/))) {
      const seg = { ...(D[`/api/convocatorias/${x[1]}/seguimiento`] || {}), estado: j.resultado,
        valoracion: { resultado: j.resultado, puntuacion: j.puntuacion, comentario: j.comentario || "", fecha: new Date().toISOString().slice(0, 10), enviada: null } };
      D[`/api/convocatorias/${x[1]}/seguimiento`] = seg;
      const c = (D["/api/convocatorias"] || []).find((k) => k.id === x[1]);
      if (c) c.seguimiento = { ...(c.seguimiento || {}), ...seg, terminada: true };
      return ok({ ...seg, comparativa: {}, error_envio: j.enviar ? "En la demostración no se envía nada al autor." : null });
    }
    if (metodo === "POST" && path === "/api/licencia/mensajes") {   // la conversación, solo en esta visita
      const l = (D[path] ||= { mensajes: [] }).mensajes, id = Date.now();
      l.push({ id, de: "yo", texto: String(j.texto || ""), creado: id, leido: true },
        { id: id + 1, de: "autor", texto: "Esto es la demostración: el mensaje no se ha enviado a nadie. En la app te contesta el autor aquí mismo.", creado: id + 1, nuevo: true });
      return ok({ ok: true });
    }
    if (metodo === "POST" && path === "/api/activa") { D["/api/activa"] = { id: j.id || CID }; return ok(D["/api/activa"]); }
    if (metodo === "GET" && D[path] !== undefined) return ok(copia(D[path]));
    for (const [re, msg] of MENSAJES) if (re.test(path)) return no(msg);
    if (metodo === "GET") { console.warn("demo: sin datos para", ruta); return no("Esto no está en la demostración.", 404); }
    return no(INSTALAR);
  }

  const original = window.fetch.bind(window);
  window.fetch = async (url, opciones = {}) => {
    const texto = typeof url === "string" ? url : url.url;
    const u = new URL(texto, location.href);
    const i = u.pathname.indexOf("/api/");
    if (i < 0) return original(url, opciones);
    const r = responder((opciones.method || "GET").toUpperCase(), u.pathname.slice(i) + u.search, opciones.body);
    await new Promise((ok_) => setTimeout(ok_, 80));   // que se note «cargando» como en la app
    return new Response(JSON.stringify(r.cuerpo), { status: r.status, headers: { "Content-Type": "application/json" } });
  };
  // subir audio (XMLHttpRequest) y latidos: no salen de la página
  const abrir = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (m, url, ...resto) {
    if (String(url).includes("/api/")) url = "no-disponible-en-la-demo";   // da error: en la demo no se sube nada
    return abrir.call(this, m, url, ...resto);
  };
  if (navigator.sendBeacon) navigator.sendBeacon = () => true;

  /* ----- bienvenida (una vez por visita) */
  document.addEventListener("DOMContentLoaded", () => {
    if (sessionStorage.getItem("demoVista")) return;
    sessionStorage.setItem("demoVista", "1");
    const c = document.createElement("div");
    c.className = "demo-bienvenida";
    c.innerHTML = `<div class="demo-caja" role="dialog" aria-modal="true">
      <h2>Prueba la app sin instalar nada</h2>
      <p>Esto es <b>SimulaOpo</b> con una oposición de ejemplo (<b>Auxiliar Administrativo de Villaejemplo</b>, inventada).
        Toca lo que quieras:</p>
      <ul>
        <li><b>Practicar</b>: haz un test por temas y mira la corrección con la penalización de las bases.</li>
        <li><b>Progreso</b>: tu nota estimada, puntos débiles y plan de repaso.</li>
        <li><b>Temario</b>: los temas con su normativa del BOE y tus propios archivos.</li>
        <li><b>Escuchar</b>: cada tema como un pódcast (aquí, un ejemplo del tema 1).</li>
      </ul>
      <p class="demo-pie">No se guarda nada ni hay IA: en la app de verdad, todo esto se hace con <b>tu</b> oposición, a partir del PDF de sus bases.</p>
      <div class="demo-botones"><button class="btn btn-primario" id="demoEmpezar">Empezar a probar</button>
        <a class="btn btn-sec" href="instalar.html">Cómo instalarla</a>
        <a class="btn btn-fantasma" href="manual.html">Manual</a></div>
      <p class="demo-pie">Del mismo autor: <a href="https://victorh2p3.github.io/aldea-actualizaciones/">Kuidi</a> · <a href="https://victorh2p3.github.io/">🏠 Todas mis apps</a></p></div>`;
    document.body.appendChild(c);
    c.querySelector("#demoEmpezar").onclick = () => c.remove();
  });
})();
