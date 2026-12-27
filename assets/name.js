/* Pressing the name goes home, as ever. Press it a lot, quickly, and it starts to shake;
   keep going and the page bursts open somewhere else.
   The presses are counted across pages, as the first one may load the home page.
   This runs before the name is on the page, so no press is missed. */
(function () {
  var PRESSES = 20, WITHIN = 5000, STILL = 4, REST = 1500;
  var AWAY = '/young-archit';
  var name;
  var root = document.documentElement;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var kept = {}, times = [], shaking = 0, size = 0, bursting = false, moves = [], cover;
  function get(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return kept[k]; } }
  function set(k, v) { kept[k] = v; try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function recent() { var now = Date.now(); return (get('name-presses') || []).filter(function (t) { return now - t < WITHIN; }); }
  function find() { name = name || document.querySelector('.rail .name'); }
  function middle() { var r = name.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
  function reach(c) { return Math.hypot(Math.max(c[0], innerWidth - c[0]), Math.max(c[1], innerHeight - c[1])) + 20; }

  /* the first few presses show nothing, then each one shakes it a little more */
  function shake(t) {
    var last = times[times.length - 1] || 0;
    var n = Date.now() - last < 500 ? times.length : 0;
    var want = Math.pow(Math.max(0, n - STILL + 1) / (PRESSES - STILL), 1.4) * 7;
    size += (want - size) * 0.12;
    if (!want && size < 0.05) { shaking = size = 0; name.style.transform = ''; return; }
    name.style.transform = 'translate(' + Math.sin(t / 11) * size + 'px,' + Math.sin(t / 8.3) * size * 0.35 + 'px) rotate(' + Math.sin(t / 13) * size * 0.45 + 'deg)';
    shaking = requestAnimationFrame(shake);
  }

  function burst() {
    bursting = true;
    set('name-presses', []);
    set('name-opened', Date.now());
    if (calm || !name.animate) { location.href = AWAY; return; }
    var c = middle(), r = reach(c);
    root.style.overflow = 'hidden';
    document.querySelectorAll('nav a, main h1, main h2, main p, main figure, main blockquote, main form, .map-box, footer').forEach(function (el) {
      var b = el.getBoundingClientRect();
      if (b.bottom < 0 || b.top > innerHeight) return;
      var x = b.left + b.width / 2 - c[0], y = b.top + b.height / 2 - c[1], d = Math.hypot(x, y) || 1;
      moves.push(el.animate([{transform: 'none', opacity: 1}, {transform: 'translate(' + x / d * r + 'px,' + y / d * r + 'px) rotate(' + (x > y ? 25 : -25) + 'deg) scale(1.4)', opacity: 0}],
        {duration: 600, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards'}));
    });
    cover = document.createElement('div');
    cover.style.cssText = 'position:fixed;z-index:9999;border-radius:50%;background:#8a1230;pointer-events:none;width:' + 2 * r + 'px;height:' + 2 * r + 'px;left:' + (c[0] - r) + 'px;top:' + (c[1] - r) + 'px;transform:scale(0)';
    root.appendChild(cover);
    cover.animate([{transform: 'scale(0)'}, {transform: 'scale(1)'}], {duration: 520, delay: 130, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'both'});
    setTimeout(function () { location.href = AWAY; }, 680);
  }

  /* the other side of the burst: the page opens out from the name and the pictures pop in */
  function arrive() {
    set('name-opened', Date.now());
    if (calm || !document.body.animate) return;
    root.style.background = '#8a1230';
    root.style.overflow = 'hidden';
    document.body.style.clipPath = 'circle(0px)';
    document.addEventListener('DOMContentLoaded', function () {
      find();
      var c = middle(), at = 'px at ' + c[0] + 'px ' + c[1] + 'px)';
      var open = document.body.animate([{clipPath: 'circle(0' + at}, {clipPath: 'circle(' + reach(c) + at}], {duration: 650, easing: 'cubic-bezier(.3,0,.2,1)'});
      document.body.style.clipPath = '';
      document.querySelectorAll('main figure').forEach(function (f, i) {
        f.animate([{transform: 'scale(.3) rotate(' + (i % 2 ? 14 : -14) + 'deg)'}, {transform: 'scale(1.06) rotate(' + (i % 2 ? -2 : 2) + 'deg)', offset: 0.7}, {transform: 'none'}], {duration: 750, delay: 120, easing: 'ease-out', fill: 'backwards'});
      });
      open.onfinish = function () { root.style.background = root.style.overflow = ''; };
    });
  }
  if (location.pathname === AWAY && Date.now() - (get('name-opened') || 0) < 6000) arrive();

  /* coming back to a page the browser kept: put it together again */
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    bursting = false;
    moves.forEach(function (m) { m.cancel(); });
    moves = [];
    if (cover) cover.remove();
    root.style.overflow = '';
  });

  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('.rail .name')) return;
    find();
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    /* presses that land after the burst should not leave again straight away */
    if (bursting || Date.now() - (get('name-opened') || 0) < REST) { e.preventDefault(); set('name-opened', Date.now()); return; }
    times = recent();
    times.push(Date.now());
    if (times.length >= PRESSES) { e.preventDefault(); burst(); return; }
    set('name-presses', times);
    if (times.length === 10) ['young-archit', 'phuket-elephant'].forEach(function (f) { new Image().src = '/images/' + f + '.jpg'; });
    if (times.length >= STILL && !calm && !shaking) shaking = requestAnimationFrame(shake);
    /* already home: stay, so quick presses are not lost to a reload */
    if (location.pathname === '/') { e.preventDefault(); if (window.scrollY) window.scrollTo(0, 0); }
  });
})();
