// The language of the whole site: the list and every game read and write this one setting (the games through Shell.jslib in MokumokuMocks).
// Until someone chooses, Japanese browsers get Japanese and all others English. Load it in the <head>, so nothing shows in the wrong language first.
const Lang = {
  get now() {
    let kept; try { kept = localStorage.getItem('mocks.lang'); } catch (e) {}
    return kept === 'ja' || kept === 'en' ? kept : /^ja/i.test(navigator.language) ? 'ja' : 'en';
  },
  set(to) { try { localStorage.setItem('mocks.lang', to); } catch (e) {} this.show(to); },
  show(to = this.now) { document.documentElement.lang = to; if (this.changed) this.changed(to); },
  // On the page of a game: its title in English.
  title(en) { if (this.now === 'en') document.title = en + ' | AsobiLab Mocks'; },
};
Lang.show();
// Back from a game, or changed in another tab.
addEventListener('pageshow', e => { if (e.persisted) Lang.show(); });
addEventListener('storage', e => { if (e.key === 'mocks.lang') Lang.show(); });
