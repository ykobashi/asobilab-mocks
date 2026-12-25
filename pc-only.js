// PC 専用ゲームのページ: Windows の PC 以外(スマホ・タブレット・Mac など)ではダウンロードを出さず、案内に替える
(function () {
  var ua = navigator.userAgent;
  var touchOnly = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
  if (/Windows NT/.test(ua) && !touchOnly) return;
  document.querySelectorAll('[data-pc-only]').forEach(function (a) { a.hidden = true; });
  document.querySelectorAll('.other-device').forEach(function (p) { p.hidden = false; });
})();
