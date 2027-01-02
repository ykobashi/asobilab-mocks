"""Copy a Unity Web build into <slug>/ and prepare its page for this site.

    python tools/place_build.py <unity-build-dir> <slug> "<page title>"

The folder is replaced as a whole, so stale Build/ files never linger. The page
gets the same noindex tag as the top page, its title, a way back to the list,
and a style that makes the game fill the window on every screen and leaves the
Unity logo out of the loading screen. It also gets the script that counts visits.

The way back is a link on top of the game, unless the game has its own button for
it: such a game reads window.mocksList (see ParcelRoom.jslib in MokumokuMocks).

The language comes from lang.js, the English title from games.js.
"""
import gzip
import json
import re
import shutil
import sys
from pathlib import Path

import make_cards

ROOT = Path(__file__).resolve().parents[1]
BACK = ('<a href="../index.html" style="position:fixed;left:50%;top:6px;transform:translateX(-50%);z-index:10;'
        'padding:4px 10px;border-radius:999px;background:rgba(255,255,255,.85);'
        'color:#2c211d;font:12px sans-serif;text-decoration:none"><span class="ja">← 一覧へ</span><span class="en">← All games</span></a>')
# Unity's default page keeps a fixed 960x600 canvas on desktop; fill the window everywhere.
FILL = ('<style id="mocks-fill">html,body{margin:0;height:100%;overflow:hidden;background:#231f20}'
        '#unity-container{position:fixed!important;left:0!important;top:0!important;'
        'width:100%!important;height:100%!important;transform:none!important}'
        '#unity-canvas{width:100%!important;height:100%!important;touch-action:none;outline:none;'
        '-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}'
        '#unity-footer,#unity-logo{display:none!important}'
        '#unity-loading-bar{width:240px;text-align:center}'
        '#unity-loading-bar::before{content:"読み込み中…";color:#f5e9d8;font:700 16px sans-serif;letter-spacing:.1em}'
        '[lang=en] #unity-loading-bar::before{content:"Loading…"}[lang=en] .ja,[lang=ja] .en{display:none}'
        '#unity-progress-bar-empty{box-sizing:border-box;width:100%!important;height:12px!important;margin:12px 0 0!important;'
        'padding:2px;border-radius:9px;border:2px solid #f5e9d8;background:none!important}'
        '#unity-progress-bar-full{height:100%!important;margin:0!important;border-radius:5px;background:#e08a5f!important}</style>')
LIST = "<script>window.mocksList = '../index.html';</script>"
# Games that need a mouse and a keyboard. Without a mouse, the list asks before the game is loaded (see device.js).
PC_ONLY = {'hand-signs', 'way-home', 'bathtub-war', 'rain-or-shine', 'window-ninja'}
LANG = '<script src="../lang.js"></script>'
GUARD = '<script src="../device.js"></script><script>Device.guard(\'%s\')</script>'
# Counts visits and how loading went, see visits.js. After GUARD, which may leave the page.
VISITS = '<script src="../visits.js" data-game="%s"></script>'
# The icon of the whole site, made in MokumokuMocks (Art/Site/make_icons.py).
ICON = ('<link rel="icon" href="../favicon.ico" sizes="48x48">\n'
        '    <link rel="icon" type="image/png" href="../icon-192.png" sizes="192x192">\n'
        '    <link rel="apple-touch-icon" href="../apple-touch-icon.png">')


# Unity's loader unpacks its files with a script, after all of a file has arrived. The browser's own gunzip is many times
# faster and works while the file is still coming in, so hand the loader files that are already unpacked. The sizes are for the progress bar.
UNPACK = """<script>
      if (window.DecompressionStream) (function () {
        var sizes = SIZES, get = window.fetch;
        window.fetch = function (url, options) {
          var size = sizes[String(url.url || url).split('?')[0].split('/').pop()];
          return get.apply(this, arguments).then(function (r) {
            if (!size || r.status !== 200 || !r.body) return r;
            var headers = new Headers(r.headers);
            headers.set('Content-Length', size);
            return new Response(r.body.pipeThrough(new DecompressionStream('gzip')), { status: 200, headers: headers });
          });
        };
      })();
      // Prepare the shaders meanwhile, all at once (see tools/capture_shaders.mjs). The game then finds them in the browser's cache.
      if (window.DecompressionStream) fetch('Build/shaders.json.gz').then(function (r) {
        return r.ok ? new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json() : [];
      }).then(function (programs) {
        var gl = programs.length && document.createElement('canvas').getContext('webgl2', { powerPreference: 'high-performance' });
        if (!gl) return;
        gl.getSupportedExtensions().forEach(function (e) { gl.getExtension(e); });
        var parallel = gl.getExtension('KHR_parallel_shader_compile');
        if (!parallel) return;
        var made = programs.map(function (p) {
          var program = gl.createProgram();
          [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].forEach(function (type, i) {
            var shader = gl.createShader(type);
            gl.shaderSource(shader, p[i]); gl.compileShader(shader); gl.attachShader(program, shader);
          });
          p[2].forEach(function (a) { gl.bindAttribLocation(program, a[0], a[1]); });
          gl.linkProgram(program);
          return program;
        });
        var wait = setInterval(function () {
          if (!made.every(function (p) { return gl.isContextLost() || gl.getProgramParameter(p, parallel.COMPLETION_STATUS_KHR); })) return;
          clearInterval(wait);
          made.forEach(function (p) { gl.deleteProgram(p); });
          var lose = gl.getExtension('WEBGL_lose_context');
          if (lose) lose.loseContext();
        }, 100);
      }).catch(function () {});
    </script>"""


def unpack_script(build):
    """The size each gzip file has when unpacked is in its last four bytes."""
    sizes = {f.name: int.from_bytes(f.read_bytes()[-4:], 'little') for f in sorted(build.glob('*.unityweb'))}
    return UNPACK.replace('SIZES', json.dumps(sizes), 1)


def has_own_button(build):
    """Does the game itself offer the way back to the list?"""
    for f in build.glob('*.framework.js*'):
        data = f.read_bytes()
        if b'mocksList' in (gzip.decompress(data) if data[:2] == b'\x1f\x8b' else data):
            return True
    return False


def english_title(slug):
    """From games.js, once the game is on the list."""
    m = re.search(r"slug: '%s'.*?en: \{ name: '([^']+)'" % re.escape(slug), (ROOT / 'games.js').read_text(encoding='utf-8'))
    return f'<script>Lang.title({json.dumps(m[1])})</script>' if m else ''


def add_visits(html, slug):
    """Once, right in front of the robots tag: behind GUARD, ahead of everything that loads the game."""
    if '../visits.js' in html:
        return html
    done = re.sub(r'<meta name="robots"', lambda m: VISITS % slug + '\n    ' + m.group(0), html, count=1)
    if done == html:
        sys.exit('No robots tag to put visits.js in front of')
    return done


def main():
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    source, slug, title = Path(sys.argv[1]), sys.argv[2], sys.argv[3]
    page = source / 'index.html'
    if not page.is_file() or not (source / 'Build').is_dir():
        sys.exit(f'Not a Unity Web build: {source}')
    target = ROOT / slug
    if target.exists():
        shutil.rmtree(target)
    shutil.copytree(source, target)

    with open(target / 'index.html', encoding='utf-8', newline='') as f:
        html = f.read().replace('\r\n', '\n')
    html = re.sub(r'<title>.*?</title>', f'<title>{title} | AsobiLab Mocks</title>', html, count=1, flags=re.S)
    if 'name="robots"' not in html:
        html = html.replace('<head>', '<head>\n    <meta name="robots" content="noindex, nofollow">', 1)
    if 'mocks-fill' not in html:
        html = html.replace('</head>', '    ' + FILL + '\n  </head>', 1)
    if '../lang.js' not in html:
        html = html.replace('</title>', '</title>\n    ' + LANG + english_title(slug), 1)
    if slug in PC_ONLY and 'Device.guard' not in html:
        html = html.replace('<head>', '<head>\n    ' + GUARD % slug, 1)
    if slug == 'rain-or-shine' and 'id="rain-shop"' not in html:
        shop = (ROOT / 'rain-shop.html').read_text(encoding='utf-8')
        anchor = '      <div id="unity-loading-bar">'
        if anchor not in html:
            sys.exit('Missing Unity loading bar for rain-or-shine')
        html = html.replace(anchor, shop + anchor, 1)
    html = add_visits(html, slug)
    html = re.sub(r'<link rel="shortcut icon"[^>]*>', lambda m: ICON, html, count=1)
    # Phones have three pixels to a point; two are sharp enough and draw twice as fast.
    html = html.replace('// config.devicePixelRatio = 1;', 'config.devicePixelRatio = Math.min(window.devicePixelRatio || 1, 2);', 1)
    # The browser keeps the packed files by itself; Unity's own cache would write the unpacked ones to disk while the player waits.
    html = html.replace('        showBanner: unityShowBanner,', "        showBanner: unityShowBanner,\n        cacheControl: function () { return window.DecompressionStream ? 'no-store' : 'must-revalidate'; },", 1)
    html = re.sub(r'<body([^>]*)>', lambda m: m.group(0) + '\n    ' + unpack_script(target / 'Build'), html, count=1)
    if "= '../index.html'" not in html and 'href="../index.html"' not in html:
        back = LIST if has_own_button(target / 'Build') else BACK
        html = re.sub(r'<body([^>]*)>', lambda m: m.group(0) + '\n    ' + back, html, count=1)
    with open(target / 'index.html', 'w', encoding='utf-8', newline='\n') as f:
        f.write(html)
    if slug in make_cards.games():
        make_cards.write_tags(slug)
    else:
        print('Not in games.js yet: add it there, then run tools/make_cards.py for its card on X')

    size = sum(f.stat().st_size for f in target.rglob('*') if f.is_file())
    print(f'Placed {source} -> {target} ({size / 1e6:.1f} MB)')


if __name__ == '__main__':
    main()
