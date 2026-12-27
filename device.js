// Whether a game for mouse and keyboard can be played here. Asks for what the game needs, not for the name of the device:
// a tablet with a mouse counts, and so does a laptop with a touch screen. A browser cannot tell whether a keyboard is connected,
// so the answer only decides whether to ask first. It never locks anyone out.
const Device = {
  mouse: false,
  leaving: false,   // the page is being left for the list, see visits.js
  hasMouse(press) {
    if (press && press.pointerType === 'mouse') this.mouse = true;
    const mouse = this.mouse || matchMedia('(any-hover: hover) and (any-pointer: fine)').matches;
    return mouse && 'requestPointerLock' in Element.prototype;
  },
  // On the page of such a game: whoever comes straight here is asked on the list, before anything is downloaded. ?play is the answer.
  guard(slug) {
    if (new URLSearchParams(location.search).has('play')) history.replaceState(null, '', location.pathname);
    else if (!this.hasMouse()) { this.leaving = true; location.replace('../index.html?ask=' + slug); }
  },
};
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') Device.mouse = true; }, { passive: true });
