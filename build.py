#!/usr/bin/env python3
"""Builds index.html, the single page that is served, from the parts in src/.
Run it from the repository folder after editing anything in src/:  python3 build.py"""
import glob, os
here = os.path.dirname(os.path.abspath(__file__))
read = lambda p: open(os.path.join(here, 'src', p), encoding='utf-8').read()
js = ''.join(read(os.path.relpath(f, os.path.join(here, 'src'))) for f in sorted(glob.glob(os.path.join(here, 'src', 'js', '*.js'))))
page = read('head.html') + '<style>\n' + read('style.css') + '</style>\n</head>\n' + read('body.html') + '<script>\n' + js + '</script>\n' + read('tail.html')
open(os.path.join(here, 'index.html'), 'w', encoding='utf-8').write(page)
print('index.html written,', len(page), 'characters')
