// Stops the view from jumping in games that hold the mouse: stands between the browser and Unity and looks at every mousemove first.
// Read in the <head> of a game's page, ahead of Unity (tools/place_build.py adds the line). Does nothing while the pointer is free.
// A game that has it built in (Mocks.LookGuard in MokumokuMocks) finds window.mocksLook and leaves the work to this one.
// The lines between the marks are those of Assets/Common/Look/Plugins/Look.jslib in MokumokuMocks: change them there (its tests are beside it),
// then copy them here. ?look in the address shows what was taken away.
// <look>
(function () {
  if (window.mocksLook) return;
  var LEAST = 220,      // pixels in one event of a 60 Hz frame that a hand reaches out of standing still
    TIMES = 5,          // and how many times the largest of the last ones is still a hand
    SAMPLE = 150, SAMPLES = 6,      // the same for one of the samples of the mouse that an event is made of
    AFTER_LOCK = 3, STALL = 100;
  var last = [], parts = null, skip = 0, frame = performance.now(), show = /[?&]look\b/.test(location.search), log = [], seen = 0, box = null, most = 0, count = {};
  var size = function (x, y) { return Math.sqrt(x * x + y * y); };
  var held = function () { return !!document.pointerLockElement; };

  function note(why, text) {
    count[why] = (count[why] || 0) + 1; log.push({ at: Math.round(performance.now()), why: why, text: text }); if (log.length > 60) log.shift();
    if (show) { console.log('[look] ' + why + ' ' + text); draw(); }
  }
  function draw() {
    if (!box) { box = document.createElement('pre'); box.style.cssText = 'position:fixed;left:8px;top:8px;margin:0;padding:8px 10px;z-index:2147483647;pointer-events:none;background:rgba(0,0,0,.72);color:#fff;font:13px/1.5 Consolas,monospace;white-space:pre'; }
    var to = document.fullscreenElement && document.fullscreenElement.tagName !== 'CANVAS' ? document.fullscreenElement : document.body; if (to && box.parentNode !== to) to.appendChild(box);
    box.textContent = '視点の記録  マウス ' + seen + '件  いちばん大きい1件 ' + Math.round(most) + 'px  ' + Object.keys(count).map(function (k) { return k + ' ' + count[k]; }).join('  ') + '\n' +
      log.slice(-12).map(function (l) { return (l.at / 1000).toFixed(2) + '秒  ' + l.why + '  ' + l.text; }).join('\n');
  }

  function change(e, x, y) { Object.defineProperty(e, 'movementX', { value: Math.round(x) }); Object.defineProperty(e, 'movementY', { value: Math.round(y) }); }

  function moved(e) {
    if (!held()) { parts = null; return; }
    var x = e.movementX, y = e.movementY, d = size(x, y), now = performance.now(), gap = now - frame, s = parts; parts = null;
    if (!d) return;
    seen++; if (d > most) most = d;
    var recent = 0; last = last.filter(function (l) { return now - l.at < 150; }); last.forEach(function (l) { recent = Math.max(recent, l.d); });
    var about = Math.round(x) + ',' + Math.round(y) + 'px  直前 ' + Math.round(recent) + 'px  コマ ' + Math.round(gap) + 'ms' + (s ? '  内訳 ' + s.length + '件' : '');
    if (skip > 0) { skip--; change(e, 0, 0); note('固定直後を捨てた', about); return; }

    // Chrome tells what the mouse sent since the last frame. One sample far out of line with the others is not the hand.
    if (s && s.length > 1) {
      var top = 0, next = 0, at = 0; s.forEach(function (p, i) { var q = size(p.x, p.y); if (q > top) { next = top; top = q; at = i; } else if (q > next) next = q; });
      if (top > SAMPLE && top > SAMPLES * Math.max(next, 8) && top > 2 * recent) {
        x -= s[at].x; y -= s[at].y; d = size(x, y); change(e, x, y); note('飛びを捨てた', about + '  そのうち ' + Math.round(top) + 'px');
      }
    }
    if (!(s && s.length > 2) && d > Math.max(LEAST, TIMES * recent) * Math.max(1, gap / 16.7)) { change(e, 0, 0); note('飛びを捨てた', about); return; }

    // The page stood still: what the hand did meanwhile comes all at once.
    if (gap > STALL && d > LEAST) { var k = Math.max(STALL / gap, LEAST / d); if (k < 1) { change(e, x * k, y * k); note('停止明けを抑えた', about + '  → ' + Math.round(d * k) + 'px'); } }
    else if (show && d > 2 * LEAST) note('大きいが通した', about);
    last.push({ at: now, d: d }); if (show && seen % 30 === 0) draw();
  }

  window.addEventListener('pointermove', function (e) {
    parts = null; if (!held() || !e.getCoalescedEvents) return;
    var l = e.getCoalescedEvents(); if (l.length > 1) parts = l.map(function (p) { return { x: p.movementX, y: p.movementY }; });
  }, true);
  window.addEventListener('mousemove', moved, true);
  document.addEventListener('pointerlockchange', function () { last = []; parts = null; skip = held() ? AFTER_LOCK : 0; });
  (function tick() { frame = performance.now(); requestAnimationFrame(tick); })();
  window.mocksLook = { log: log, note: note, showing: show };
  if (show) { if (document.body) draw(); else document.addEventListener('DOMContentLoaded', draw); }
})();
// </look>
