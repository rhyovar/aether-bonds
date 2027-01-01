"""Build the single-file game: src/index.html + src/js/*.js + art/*.webp -> index.html

Run:  python3 tools/build.py
The output opens straight from disk (file://) — no server, no dependencies.
"""
import base64
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def main():
    with open(os.path.join(ROOT, 'src', 'order.json')) as fh:
        order = json.load(fh)
    with open(os.path.join(ROOT, 'art', 'manifest.json')) as fh:
        manifest = json.load(fh)
    data = {}
    for name in sorted(os.listdir(os.path.join(ROOT, 'art'))):
        if name.endswith('.webp'):
            with open(os.path.join(ROOT, 'art', name), 'rb') as fh:
                data[name[:-5]] = 'data:image/webp;base64,' + base64.b64encode(fh.read()).decode()
    assets = ('<script>\nvar AB = {};\nAB.MANIFEST = ' + json.dumps(manifest, separators=(',', ':')) +
              ';\nAB.ASSET_DATA = ' + json.dumps(data, separators=(',', ':')) + ';\n</script>')
    js = []
    for f in order:
        with open(os.path.join(ROOT, 'src', 'js', f)) as fh:
            js.append('// ---- ' + f + '\n' + fh.read())
    game = '<script>\n' + '\n'.join(js).replace('</script', '<\\/script') + '\n</script>'
    with open(os.path.join(ROOT, 'src', 'index.html')) as fh:
        html = fh.read()
    html = html.replace('<!--ASSETS-->', assets).replace('<!--GAME-->', game)
    out = os.path.join(ROOT, 'index.html')
    with open(out, 'w') as fh:
        fh.write(html)
    print('wrote index.html', os.path.getsize(out) // 1024, 'KB')


if __name__ == '__main__':
    main()
