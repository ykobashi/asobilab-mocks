// Counts visits with Google Analytics 4: the only place that knows about it. What is counted, and under which names, is listed in CLAUDE.md.
// Nothing here may get in the way: the pages work the same when this file or Google's script is blocked (they call window.visit?.()).
// To see what is counted, on any host: open the list with ?visits=log and look at the console. It stays on until the tab is closed.
(() => {
  const ID = '';   // the measurement ID, G-XXXXXXXXXX. Nothing is sent while it is empty.
  const HOST = 'ykobashi.github.io';   // nor from anywhere else

  const game = document.currentScript.dataset.game, address = new URL(location.href);
  let log = address.searchParams.get('visits') === 'log';
  try { if (log) sessionStorage.setItem('mocks.visits', 'log'); else log = sessionStorage.getItem('mocks.visits') === 'log'; } catch { /* no storage: only this page */ }
  // On its way to the list to be asked first (see device.js): that page counts instead.
  if (typeof Device !== 'undefined' && Device.leaving) return;

  const on = /^G-[A-Z0-9]+$/.test(ID) && location.hostname === HOST;
  const note = (name, about) => { if (log) console.log(`[visits] ${on ? 'sent' : 'not sent'}: ${name} ${JSON.stringify(about)}`); };
  window.dataLayer = window.dataLayer || [];
  function gtag() { dataLayer.push(arguments); }
  window.visit = (name, about) => { note(name, about); if (on) gtag('event', name, about); };

  // The page itself. Our own words in the address are not part of it. With game set here, the time spent on the page belongs to the game too.
  ['ask', 'play', 'visits'].forEach(word => address.searchParams.delete(word));
  address.pathname = address.pathname.replace(/index\.html$/, '');   // the list has two addresses
  const page = { page_location: address.href, ...(game && { game }) };
  note('page_view', page);
  if (on) {
    gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
    gtag('set', { allow_google_signals: false, allow_ad_personalization_signals: false });
    gtag('js', new Date());
    gtag('config', ID, { ...page, allow_google_signals: false, allow_ad_personalization_signals: false, ...(log && { debug_mode: true }) });
    // After the page has tidied its address, which Google's script would take for another page.
    addEventListener('DOMContentLoaded', () => {
      const script = document.createElement('script');
      script.async = true; script.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
      document.head.append(script);
    });
  }

  // On the page of a game: how loading went. Unity's own page stays as it is; its loader is watched from here.
  if (!game) return;
  const start = performance.now();
  let over = false;
  const end = (name, about) => { if (over) return; over = true; visit(name, { game, load_seconds: Math.round((performance.now() - start) / 100) / 10, ...about }); };
  const failed = why => end('game_load_error', { reason: String(why?.message || why).split('\n')[0].slice(0, 100) });
  visit('game_load_start', { game });
  const isLoader = e => e.target.tagName === 'SCRIPT' && /\.loader\.js$/.test(e.target.src);
  document.addEventListener('error', e => { if (isLoader(e)) failed('loader not found'); }, true);
  // The loader lets a missing data file go by without telling anyone.
  addEventListener('unhandledrejection', e => { if (/\.loader\.js/.test(e.reason?.stack)) failed(e.reason); });
  // Capturing: this comes before the page's own onload, which starts the game.
  document.addEventListener('load', e => {
    const create = window.createUnityInstance;
    if (!isLoader(e) || !create) return;
    window.createUnityInstance = (canvas, config, progress) => {
      // Some failures only show a banner and never settle the promise.
      const banner = config.showBanner;
      config.showBanner = (text, type) => { if (type === 'error') failed(text); return banner?.(text, type); };
      const made = create(canvas, config, progress);
      made.then(() => end('game_ready'), failed);
      return made;
    };
  }, true);
})();
