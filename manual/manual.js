/* Manual web de SimulaOpo (demo/generar_manual.py): menú desplegable, llegar a un apartado y buscador del índice.
   Todo en el navegador: no se envía nada. */
(function () {
  var mm = document.getElementById('mm');
  if (mm) {
    document.addEventListener('click', function (e) { if (mm.open && !mm.contains(e.target)) mm.open = false; });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') mm.open = false; });
    mm.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.mm-panel a')) mm.open = false; });
  }
})();

// Al llegar a un apartado (#ancla, desde el buscador o un enlace): abre lo plegado, recoloca al cargar las capturas
// (empujan el texto hacia abajo) y lo ilumina un momento
(function () {
  function destino() {
    var id = decodeURIComponent((location.hash || '').slice(1));
    return id ? document.getElementById(id) : null;
  }
  function ir(marcar) {
    var el = destino();
    if (!el || el.id === 'buscador') return;
    for (var p = el; p; p = p.parentElement) if (p.tagName === 'DETAILS') p.open = true;
    var h = document.documentElement, antes = h.style.scrollBehavior;
    h.style.scrollBehavior = 'auto';
    el.scrollIntoView({ block: el.tagName === 'DETAILS' ? 'center' : 'start' });
    h.style.scrollBehavior = antes;
    if (marcar) { el.classList.remove('destino'); void el.offsetWidth; el.classList.add('destino'); }
  }
  if (destino()) {
    ir(true);
    window.addEventListener('load', function () { ir(false); setTimeout(function () { ir(false); }, 400); });
  }
  window.addEventListener('hashchange', function () { ir(true); });
})();

// Buscador del índice: sin tildes ni mayúsculas, todas las palabras; primero los títulos que coinciden
(function () {
  var q = document.getElementById('q'), r = document.getElementById('res'), D = window.MANUAL_DATOS;
  if (!q || !r || !D) return;
  if (location.hash === '#buscador') setTimeout(function () { q.focus(); }, 50);
  var n = function (s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[-‐‑]/g, '').toLowerCase(); };
  var esc = function (s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var TILDES = { a: 'aáàä', e: 'eéèë', i: 'iíìï', o: 'oóòö', u: 'uúùü', n: 'nñ' };
  var patron = function (w) {
    return w.split('').map(function (c) { return TILDES[c] ? '[' + TILDES[c] + ']' : c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('[-‐‑]?');
  };
  var marcar = function (t, ps) {
    var h = esc(t);
    ps.forEach(function (w) { if (w.length > 1) h = h.replace(new RegExp('(' + patron(w) + ')', 'gi'), '<mark>$1</mark>'); });
    return h;
  };
  var primero = [];
  function buscar() {
    var t = n(q.value.trim());
    r.textContent = ''; primero = [];
    if (t.length < 2) return;
    var ps = t.split(/\s+/).filter(Boolean), ti = [], tx = [];
    D.forEach(function (p) {
      p.s.forEach(function (s) {
        var h = n(s[0] || ''), x = n(s[2]);
        var todoH = ps.every(function (w) { return h.indexOf(w) >= 0 || n(p.t).indexOf(w) >= 0; });
        var todo = ps.every(function (w) { return (h + ' ' + x).indexOf(w) >= 0; });
        if (!todoH && !todo) return;
        var i = x.indexOf(ps[0]), a = Math.max(0, i - 50);
        var trozo = i >= 0 ? (a ? '…' : '') + s[2].slice(a, a + 150) + (s[2].length > a + 150 ? '…' : '') : '';
        (todoH ? ti : tx).push({ u: 'manual/' + p.u + (s[1] ? '#' + s[1] : ''), t: s[0] ? s[0] + ' · ' + p.t : p.t, s: trozo });
      });
    });
    var out = ti.concat(tx).slice(0, 20);
    primero = out;
    if (!out.length) {
      r.innerHTML = '<p>No aparece «' + esc(q.value.trim()) + '». Prueba con otra palabra (por ejemplo «clave», «wifi», «borrar»).</p>';
      return;
    }
    r.innerHTML = out.map(function (o) {
      return '<a href="' + o.u + '"><b>' + marcar(o.t, ps) + '</b><small>' + marcar(o.s, ps) + '</small></a>';
    }).join('');
  }
  q.addEventListener('input', buscar);
  q.addEventListener('keydown', function (e) { if (e.key === 'Enter' && primero[0]) { e.preventDefault(); location.href = primero[0].u; } });
})();

// Explicación con audio y subtítulos (<div class="explica" data-js="explica-fuentes.js">): la hace demo/explica_audio.ps1.
// Subtítulos grandes siempre a la vista (para verlo sin sonido), quién habla, tramos para saltar y el texto entero.
(function () {
  var cajas = document.querySelectorAll('.explica[data-js]');
  if (!cajas.length) return;
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var mmss = function (s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); };
  var NOMBRE = { laura: 'Laura', pablo: 'Pablo' };
  // Un subtítulo largo se parte en trozos de ~85 letras (por frases, dos puntos o comas), con su parte del tiempo
  function partir(c) {
    var max = 90, trozos = [], resto = c.t;
    while (resto.length > max) {
      var corte = -1, marcas = ['. ', ': ', '? ', '! ', '; ', ', '];
      for (var k = 0; k < marcas.length && corte < 0; k++) {
        var p = resto.lastIndexOf(marcas[k], max);
        if (p > 25) corte = p + 1;
      }
      if (corte < 0) corte = resto.lastIndexOf(' ', max);
      if (corte < 1) corte = max;
      var trozo = resto.slice(0, corte), cierra = resto.indexOf('»', corte);   // no partir «entre comillas»
      if ((trozo.split('«').length > trozo.split('»').length) && cierra > 0) corte = cierra + 1;
      trozos.push(resto.slice(0, corte).trim()); resto = resto.slice(corte).trim();
    }
    if (resto) trozos.push(resto);
    var total = trozos.reduce(function (n, t) { return n + t.length; }, 0), a = c.a;
    return trozos.map(function (t) {
      var b = a + (c.b - c.a) * t.length / total, r = { a: a, b: b, v: c.v, t: t, tramo: c.tramo };
      a = b; return r;
    });
  }
  function montar(caja, E) {
    var subs = [];
    E.cues.forEach(function (c) { subs = subs.concat(partir(c)); });
    var ruta = caja.dataset.js.replace(/[^/]*$/, '');
    caja.innerHTML =
      '<div class="ex-cab"><span class="ex-cara laura" title="Laura">L</span><span class="ex-cara pablo" title="Pablo">P</span>' +
      '<div><b>Escucha la explicación</b><small>' + mmss(E.duracion) + ' · dos voces · con subtítulos</small></div></div>' +
      '<div class="ex-pantalla" aria-live="polite"><div class="ex-tramo"></div><div class="ex-quien"></div>' +
      '<div class="ex-sub">Pulsa ▶ para empezar. ¿Sin sonido? Los subtítulos salen aquí.</div></div>' +
      '<div class="ex-mandos">' +
      '<button type="button" class="ex-play" aria-label="Reproducir">▶</button>' +
      '<button type="button" class="ex-btn" data-ex="atras" aria-label="Atrás 10 segundos">↺ 10</button>' +
      '<input type="range" class="ex-barra" min="0" max="' + E.duracion + '" step="0.1" value="0" aria-label="Avance">' +
      '<span class="ex-tiempo">0:00 / ' + mmss(E.duracion) + '</span></div>' +
      '<div class="ex-mandos2">' +
      '<button type="button" class="ex-btn sel" data-ex="subs" aria-pressed="true">💬 Subtítulos: sí</button>' +
      '<button type="button" class="ex-btn" data-ex="mudo" aria-pressed="false">🔊 Con sonido</button>' +
      '<button type="button" class="ex-btn" data-ex="vel">Velocidad 1×</button></div>' +
      '<div class="ex-tramos">' + E.tramos.map(function (t, i) {
        return '<button type="button" class="ex-chip" data-a="' + t.a + '" data-i="' + i + '">' + esc(t.titulo) + '</button>';
      }).join('') + '</div>' +
      '<details class="ex-texto"><summary>Leer todo el texto</summary>' + E.tramos.map(function (t) {
        return '<h4>' + esc(t.titulo) + '</h4>' + E.cues.filter(function (c) { return c.tramo === t.id; }).map(function (c) {
          return '<p data-a="' + c.a + '"><b class="' + c.v + '">' + NOMBRE[c.v] + ':</b> ' + esc(c.t) + '</p>';
        }).join('');
      }).join('') + '</details>';
    var au = new Audio(); au.preload = 'none'; au.src = ruta + E.audio;
    var $ = function (s) { return caja.querySelector(s); };
    var play = $('.ex-play'), barra = $('.ex-barra'), tiempo = $('.ex-tiempo'), sub = $('.ex-sub'), quien = $('.ex-quien'),
        tramoEl = $('.ex-tramo'), pantalla = $('.ex-pantalla'), chips = caja.querySelectorAll('.ex-chip');
    var conSubs = true, arrastrando = false, VEL = [1, 1.25, 1.5, 0.9], iv = 0, ultimo = null;
    function pintar() {
      var t = au.currentTime || 0, c = null;
      for (var i = 0; i < subs.length; i++) if (t >= subs[i].a - 0.05 && t < subs[i].b + 0.3) { c = subs[i]; break; }
      if (!arrastrando) barra.value = t;
      tiempo.textContent = mmss(t) + ' / ' + mmss(E.duracion);
      var tr = 0; E.tramos.forEach(function (x, i) { if (t >= x.a - 0.05) tr = i; });
      chips.forEach(function (ch, i) { ch.classList.toggle('sel', i === tr); });
      tramoEl.textContent = E.tramos[tr].titulo;
      caja.querySelectorAll('.ex-cara').forEach(function (cara) { cara.classList.toggle('habla', !!c && !au.paused && cara.classList.contains(c.v)); });
      if (c !== ultimo) {
        ultimo = c;
        quien.textContent = c ? NOMBRE[c.v] : '';
        quien.className = 'ex-quien ' + (c ? c.v : '');
        if (c) sub.textContent = c.t;
        else if (t > 0) sub.textContent = '…';
      }
    }
    function alternar() {
      if (au.paused) { var p = au.play(); if (p && p.catch) p.catch(function () { sub.textContent = 'No se ha podido cargar el audio. Comprueba tu conexión.'; }); }
      else au.pause();
    }
    au.addEventListener('play', function () { play.textContent = '⏸'; play.setAttribute('aria-label', 'Pausa'); caja.classList.add('sonando'); document.body.classList.add('ex-sonando'); clearInterval(iv); iv = setInterval(pintar, 150); });
    au.addEventListener('pause', function () { play.textContent = '▶'; play.setAttribute('aria-label', 'Reproducir'); caja.classList.remove('sonando'); document.body.classList.remove('ex-sonando'); clearInterval(iv); pintar(); });
    au.addEventListener('ended', function () { sub.textContent = 'Fin. Pulsa ▶ para volver a escucharlo.'; quien.textContent = ''; au.currentTime = 0; });
    au.addEventListener('timeupdate', pintar);
    play.onclick = alternar;
    pantalla.onclick = alternar;
    $('[data-ex=atras]').onclick = function () { au.currentTime = Math.max(0, au.currentTime - 10); pintar(); };
    barra.addEventListener('input', function () { arrastrando = true; au.currentTime = Number(barra.value); pintar(); });
    barra.addEventListener('change', function () { arrastrando = false; });
    $('[data-ex=subs]').onclick = function () {
      conSubs = !conSubs; caja.classList.toggle('sin-subs', !conSubs);
      this.textContent = '💬 Subtítulos: ' + (conSubs ? 'sí' : 'no'); this.classList.toggle('sel', conSubs); this.setAttribute('aria-pressed', conSubs);
    };
    $('[data-ex=mudo]').onclick = function () {
      au.muted = !au.muted;
      this.textContent = au.muted ? '🔇 Sin sonido' : '🔊 Con sonido'; this.classList.toggle('sel', au.muted); this.setAttribute('aria-pressed', au.muted);
      if (au.muted && !conSubs) $('[data-ex=subs]').click();
    };
    $('[data-ex=vel]').onclick = function () {
      var v = VEL[(VEL.indexOf(au.playbackRate) + 1) % VEL.length]; au.playbackRate = v;
      this.textContent = 'Velocidad ' + String(v).replace('.', ',') + '×';
    };
    var saltar = function (a) { au.currentTime = a; pintar(); if (au.paused) alternar(); };
    chips.forEach(function (ch) { ch.onclick = function () { saltar(Number(ch.dataset.a)); }; });
    caja.querySelectorAll('.ex-texto p[data-a]').forEach(function (p) { p.onclick = function () { saltar(Number(p.dataset.a)); caja.scrollIntoView({ block: 'start', behavior: 'smooth' }); }; });
  }
  cajas.forEach(function (caja) {
    var s = document.createElement('script');
    s.src = caja.dataset.js;
    s.onload = function () { if (window.EXPLICA) montar(caja, window.EXPLICA); };
    document.head.appendChild(s);
  });
})();
