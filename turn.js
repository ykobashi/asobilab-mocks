// Lets a landscape game be played in a browser that stays upright: the browser inside an app (X) never turns, and neither does a phone
// whose rotation is locked. While the page is taller than wide on a device played with fingers, the game is drawn turned by 90 degrees and
// fills the page: its top lies along the right edge, so the player only tips the phone onto its left side. When the browser itself turns,
// everything is as it was. On a PC nothing happens at all.
// Read in the <head> of a game's page, ahead of Unity: <script src="../turn.js"></script>. Expects the game in #unity-container.
// Unity asks the canvas for its box (for the size it draws at) and takes the places of fingers from the events. Both are answered here in the
// game's own direction: the box as it is laid out before turning, and every event that reaches a listener with its places turned back.
// A text field (the name for a ranking) stays upright, like the keyboard that comes with it. ?turn=off in the address switches this off.
(function () {
  if (window.mocksTurn) return;
  var finger = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1) ||
    !!(window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches);
  if (!finger || /[?&]turn=off\b/.test(location.search) || typeof Proxy !== 'function' || typeof WeakMap !== 'function') return;

  var root = document.documentElement, on = false, L = 0, S = 0, width = -1, box = null;
  var add = EventTarget.prototype.addEventListener, remove = EventTarget.prototype.removeEventListener;

  var style = document.createElement('style');
  style.id = 'mocks-turn';
  style.textContent =
    'html.mocks-turned,html.mocks-turned body{touch-action:none;overscroll-behavior:none}' +
    'html.mocks-turned #unity-container{width:var(--turn-long)!important;height:var(--turn-short)!important;right:auto!important;bottom:auto!important;' +
      'transform-origin:0 0!important;transform:rotate(90deg) translateY(-100%)!important}' +
    '#mocks-turn-hint{display:none;position:absolute;left:50%;bottom:7%;transform:translateX(-50%);z-index:5;align-items:center;gap:14px;padding:10px 20px 10px 16px;' +
      'border-radius:999px;background:rgba(20,16,15,.84);color:#fffbf2;font:700 16px sans-serif;white-space:nowrap;pointer-events:none;opacity:1;transition:opacity .6s}' +
    'html.mocks-turned #mocks-turn-hint{display:flex}#mocks-turn-hint.gone{opacity:0}' +
    '#mocks-turn-hint svg{width:34px;height:34px;flex:none;animation:mocks-turn-tip 2.4s ease-in-out infinite}' +
    '[lang=en] #mocks-turn-hint .ja,[lang=ja] #mocks-turn-hint .en{display:none}' +
    // Seen from someone who still holds the phone upright: a phone standing, then tipped onto its left side.
    '@keyframes mocks-turn-tip{0%,20%{transform:rotate(-90deg)}60%,100%{transform:rotate(-180deg)}}';
  (document.head || root).appendChild(style);

  function container() { return box || (box = document.getElementById('unity-container')); }
  function typing() {
    var a = document.activeElement;
    return !!a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable) || !!document.querySelector('dialog[open]');
  }

  // A keyboard only makes the page lower, turning the browser also changes its width: the direction is decided anew only when the width changes.
  // While something is being typed (a field has the keyboard, or a dialog is open), nothing moves; it is looked at again when that is over.
  var held = 0;
  function layout() {
    if (typing()) { if (!held) held = setInterval(function () { if (!typing()) { clearInterval(held); held = 0; setTimeout(later, 500); } }, 400); return; }
    var w = window.innerWidth, h = window.innerHeight;
    if (!w || !h) return;
    if (w !== width) { width = w; on = w < h; }
    else if (on && h <= w && L > w) h = L;   // lower than wide at the same width: a keyboard, not a turn
    S = w; L = h;
    root.style.setProperty('--turn-long', L + 'px');
    root.style.setProperty('--turn-short', S + 'px');
    if (root.classList.contains('mocks-turned') !== on) root.classList.toggle('mocks-turned', on);
    if (on && (window.scrollX || window.scrollY)) window.scrollTo(0, 0);
  }

  // The canvas as the game should see it: laid out, not turned.
  var bounds = HTMLCanvasElement.prototype.getBoundingClientRect;
  HTMLCanvasElement.prototype.getBoundingClientRect = function () {
    var c = container();
    if (!on || !c || !c.contains(this)) return bounds.call(this);
    var x = this.offsetLeft, y = this.offsetTop, w = this.offsetWidth, h = this.offsetHeight;
    return { x: x, y: y, left: x, top: y, width: w, height: h, right: x + w, bottom: y + h };
  };

  // A place on the page, in the game's direction: its x runs down the page, its y from the right edge to the left.
  function X(x, y) { return y; }
  function Y(x, y) { return S - x; }

  function stand(e, own) {
    return new Proxy(e, {
      get: function (t, k) { if (k in own) return own[k]; var v = t[k]; return typeof v === 'function' ? v.bind(t) : v; },
      set: function (t, k, v) { t[k] = v; return true; },
    });
  }
  function touches(list) {
    var all = [];
    for (var i = 0; i < list.length; i++) {
      var t = list[i];
      all.push({
        identifier: t.identifier, target: t.target, force: t.force, rotationAngle: t.rotationAngle, radiusX: t.radiusY, radiusY: t.radiusX,
        clientX: X(t.clientX, t.clientY), clientY: Y(t.clientX, t.clientY), pageX: X(t.clientX, t.clientY), pageY: Y(t.clientX, t.clientY),
        screenX: X(t.clientX, t.clientY), screenY: Y(t.clientX, t.clientY),
      });
    }
    all.item = function (n) { return all[n] || null; };
    return all;
  }
  function turnedTouch(e) {
    var own = Object.create(null);
    own.touches = touches(e.touches); own.targetTouches = touches(e.targetTouches); own.changedTouches = touches(e.changedTouches);
    return stand(e, own);
  }
  function turnedPoint(e) {
    var own = Object.create(null), x = X(e.clientX, e.clientY), y = Y(e.clientX, e.clientY);
    own.clientX = own.pageX = own.x = own.screenX = x; own.clientY = own.pageY = own.y = own.screenY = y;
    if ('movementX' in e) { own.movementX = e.movementY; own.movementY = -e.movementX; }
    return stand(e, own);
  }

  // Every listener for a finger, a pointer or the mouse gets the event through here. One event is turned once, whoever listens.
  var POINT = /^(touch(start|move|end|cancel)|mouse(down|up|move|enter|leave|over|out)|pointer(down|up|move|cancel|enter|leave|over|out)|click|dblclick|auxclick|contextmenu|wheel)$/;
  var wrapped = new WeakMap(), turned = new WeakMap();
  function inGame(e) { var c = container(), t = e.target; return !!c && !!t && t.nodeType === 1 && c.contains(t); }
  function seen(e) {
    if (!on || !e || !inGame(e)) return e;
    var p = turned.get(e);
    if (!p) { p = e.touches && e.changedTouches ? turnedTouch(e) : typeof e.clientX === 'number' ? turnedPoint(e) : e; turned.set(e, p); }
    return p;
  }
  EventTarget.prototype.addEventListener = function (type, listener) {
    if (!listener || !POINT.test(type) || (typeof listener !== 'function' && typeof listener !== 'object')) return add.apply(this, arguments);
    var w = wrapped.get(listener);
    if (!w) {
      w = function (e) { e = seen(e); return typeof listener === 'function' ? listener.call(this, e) : listener.handleEvent(e); };
      wrapped.set(listener, w);
    }
    var a = Array.prototype.slice.call(arguments); a[1] = w;
    return add.apply(this, a);
  };
  EventTarget.prototype.removeEventListener = function (type, listener) {
    var w = listener && (typeof listener === 'function' || typeof listener === 'object') && wrapped.get(listener);
    if (!w) return remove.apply(this, arguments);
    var a = Array.prototype.slice.call(arguments); a[1] = w;
    return remove.apply(this, a);
  };

  // The page neither scrolls nor zooms under the game. A dialog (the name) keeps what it needs.
  function still(e) { if (on && e.cancelable && inGame(e)) e.preventDefault(); }
  add.call(document, 'touchmove', still, { passive: false });
  ['gesturestart', 'gesturechange'].forEach(function (n) { add.call(document, n, function (e) { if (on && e.cancelable) e.preventDefault(); }, { passive: false }); });

  var later = function () { layout(); setTimeout(layout, 300); setTimeout(layout, 1000); };
  add.call(window, 'resize', layout);
  add.call(window, 'orientationchange', later);
  add.call(window, 'pageshow', later);
  if (window.visualViewport) add.call(window.visualViewport, 'resize', layout);
  if (screen.orientation && screen.orientation.addEventListener) add.call(screen.orientation, 'change', later);
  // After typing: the keyboard goes, and a browser that scrolled the field into view comes back.
  add.call(document, 'focusout', function () { setTimeout(function () { if (!typing()) { if (on) window.scrollTo(0, 0); layout(); } }, 350); });
  layout();

  // "Turn your phone sideways", drawn with the game so it reads right once the phone lies on its side. Stays while the game loads and a little longer.
  function hint() {
    var c = container(), bar = document.getElementById('unity-loading-bar');
    if (!c || document.getElementById('mocks-turn-hint')) return;
    var h = document.createElement('div');
    h.id = 'mocks-turn-hint';
    h.innerHTML = '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><rect x="11" y="3" width="18" height="34" rx="4"/><path d="M17.5 31.5h5"/></svg>' +
      '<span class="ja">スマホを横に倒して遊んでね</span><span class="en">Turn your phone sideways</span>';
    c.appendChild(h);
    var began = Date.now(), ready = 0;
    var wait = setInterval(function () {
      var now = Date.now();
      if (!ready && (!bar || getComputedStyle(bar).display === 'none' || now - began > 120000)) ready = now;
      if (!ready || now - ready < 4000 || now - began < 6000) return;
      clearInterval(wait);
      h.className = 'gone';
      setTimeout(function () { if (h.parentNode) h.parentNode.removeChild(h); }, 700);
    }, 250);
  }
  if (document.readyState === 'loading') add.call(document, 'DOMContentLoaded', function () { layout(); hint(); }); else hint();

  window.mocksTurn = { get on() { return on; }, layout: layout };
})();
