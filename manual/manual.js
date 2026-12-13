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
