#!/usr/bin/env python3
"""Build sv/index.html from index.html: the same page, Swedish words.

Write the main language by hand; run this after every change to it:
    python3 make-translation.py
Every source string in T must still be in index.html, or this stops and lists the ones that
changed. That is the point: the translated page can never quietly fall out of step.
Swap the strings and the folder for any other language."""
import os, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = 'sv'
s = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()

# The page lives one folder down: shared files are one level up.
for a, b in [('href="assets/', 'href="../assets/'), ('src="assets/', 'src="../assets/'),
             ('href="styles.css', 'href="../styles.css'), ('src="scripts.js', 'src="../scripts.js')]:
    s = s.replace(a, b)

T = [
    ('<html lang="en">', '<html lang="sv">'),
    ('<meta property="og:url" content="https://example.com/">', '<meta property="og:url" content="https://example.com/sv/">'),
    ('assets/og.png?v=1"', 'assets/og-sv.png?v=1"'),                       # its own share image
    # the language switch points back
    ('<a class="nav-lang" href="/sv/" hreflang="sv" lang="sv">SV</a>', '<a class="nav-lang" href="/" hreflang="en" lang="en">EN</a>'),
    # copy: whole sentences, so a changed sentence is caught
    ("<h1>Hi, I'm Juan.<br>I design and build,<br><em>at the same time.</em></h1>",
     '<h1>Hej, jag heter Juan.<br>Jag designar och bygger,<br><em>på samma gång.</em></h1>'),
    ('<a href="#work">Work</a>', '<a href="#work">Arbeten</a>'),
    ('Download CV ↓', 'Ladda ner CV ↓'),
]

missing = [a for a, _ in T if a not in s]
if missing:
    sys.exit('make-translation: no longer in index.html:\n  ' + '\n  '.join(missing))
for a, b in T:
    s = s.replace(a, b)

os.makedirs(os.path.join(ROOT, OUT), exist_ok=True)
open(os.path.join(ROOT, OUT, 'index.html'), 'w', encoding='utf-8').write(s)
print(f'wrote {OUT}/index.html ({len(T)} strings)')
