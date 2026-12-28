"""Make the cards X shows for a link to this site: the pictures (art/card.jpg for the list, art/<slug>-card.jpg for each game) and the tags in the pages.

    python tools/make_cards.py [<slug> ...]      without a slug: all of them, and the list

The layout is in cards.html. An invisible Chrome takes the pictures. X runs no scripts, so the tags are written into each page;
the texts come from games.js. place_build.py writes them again whenever it replaces a page.
"""
import html
import os
import re
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CHROME = os.environ.get('CHROME', 'C:/Program Files/Google/Chrome/Application/chrome.exe')

URL = 'https://ykobashi.github.io/asobilab-mocks/'
LIST_CARD = 'card.jpg?v=2'  # X keeps a picture under its address: count up when the list's picture changes, also in guidelines/index.html


def games():
    """slug -> (name, line), as on the list."""
    text = (ROOT / 'games.js').read_text(encoding='utf-8')
    return {slug: (name, line) for slug, name, line in re.findall(r"slug: '([^']+)', name: '([^']+)', line: '([^']+)'", text)}


def check(slugs):
    """Stop before anything is written if a game has no layout: cards.html would draw the list's picture for it."""
    cards = re.findall(r"^  '([^']+)': \{ art:", (ROOT / 'tools' / 'cards.html').read_text(encoding='utf-8'), flags=re.M)
    for file, known in (('games.js', games()), ('CARDS in tools/cards.html', cards)):
        missing = [slug for slug in slugs if slug and slug not in known]
        if missing:
            sys.exit(f"Not in {file}: {', '.join(missing)}. Add it there first; nothing was changed")


def write_tags(slug):
    """Put the tags into the page of a game, or of the list ('')."""
    title, line = games()[slug] if slug else ('AsobiLab Mocks', 'ブラウザですぐ遊べるミニゲーム集')
    tags = [('property', 'og:type', 'website'), ('property', 'og:site_name', 'AsobiLab Mocks'), ('property', 'og:title', title), ('property', 'og:description', line),
            ('property', 'og:url', URL + (f'{slug}/' if slug else '')), ('property', 'og:image', f"{URL}art/{f'{slug}-card.jpg' if slug else LIST_CARD}"),
            ('property', 'og:image:width', '1200'), ('property', 'og:image:height', '630'),
            ('name', 'twitter:card', 'summary_large_image'), ('name', 'twitter:site', '@AsobiLabWorks')]
    path = ROOT / slug / 'index.html'
    page = re.sub(r'[ ]*<meta (?:property="og:|name="twitter:)[^>]*>\n', '', path.read_text(encoding='utf-8'))
    indent = '    ' if slug else ''
    block = ''.join(f'{indent}<meta {kind}="{key}" content="{html.escape(value)}">\n' for kind, key, value in tags)
    page, found = re.subn(r'<meta charset="utf-8">.*\n', lambda m: m[0] + block, page, count=1, flags=re.I)
    if not found:
        sys.exit(f'No charset line in {path}')
    path.write_text(page, encoding='utf-8', newline='\n')


def make(slug):
    from PIL import Image
    out = ROOT / 'art' / (f'{slug}-card.jpg' if slug else 'card.jpg')
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
        shot = Path(tmp) / 'card.png'
        subprocess.run([CHROME, '--headless=new', f'--user-data-dir={tmp}/profile', '--no-first-run', '--allow-file-access-from-files', '--hide-scrollbars',
                        '--window-size=1200,800', '--virtual-time-budget=8000', f'--screenshot={shot}',
                        (ROOT / 'tools' / 'cards.html').as_uri() + (f'?{slug}' if slug else '')], check=True, capture_output=True, timeout=60)
        # The window is taller than the card: Chrome keeps some of its height for itself.
        Image.open(shot).convert('RGB').crop((0, 0, 1200, 630)).save(out, quality=90, optimize=True)
    return f'{out.relative_to(ROOT)} {Image.open(out).size} {out.stat().st_size / 1024:.0f} KB'


if __name__ == '__main__':
    slugs = sys.argv[1:] or ['', *games()]
    check(slugs)
    for slug in slugs:
        write_tags(slug)
    with ThreadPoolExecutor(3) as pool:
        print('\n'.join(pool.map(make, slugs)))
