"""Loopback-only CardSlinger / CardCorpus development server."""
import argparse, io, json, mimetypes, os, re, sys, threading, traceback, webbrowser

# Python UTF-8 mode must be set before importing the third-party scanner.
# Also cover manual launches that bypass the Windows batch launcher.
if __name__ == "__main__" and not sys.flags.utf8_mode:
    os.environ["PYTHONUTF8"] = "1"
    os.environ["PYTHONIOENCODING"] = "utf-8"
    os.execv(sys.executable, [sys.executable, "-X", "utf8", os.path.abspath(__file__), *sys.argv[1:]])
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.request import Request, urlopen
from urllib.error import HTTPError
from urllib.parse import urlsplit
from functools import lru_cache

ROOT = Path(__file__).resolve().parent
CACHE = ROOT / '.cardcorpus-cache'
DATASET = None
DEVICE = None
SCANNER = None
LOCK = threading.Lock()
MAX_IMAGE = 24 * 1024 * 1024
ASSETS = {'index.html','app.js','app.css','recognition.js','install.js','sw.js','manifest.webmanifest','favicon.ico','favicon.svg','icon-32.png','icon-180.png','icon-192.png','icon-512.png','icon-maskable-512.png','jerni-tcg-logo.webp'}
BASE = 'https://pokemon.cardcorpus.com/v1/'

@lru_cache(maxsize=256)
def read_data(kind, set_id):
    if kind not in ('sets','marketplaces') or not re.fullmatch(r'[a-z0-9-]+/[a-z0-9-]+', set_id):
        raise ValueError('Invalid dataset address')
    rel = Path(kind) / (set_id + '.json')
    if DATASET:
        for local in (DATASET / 'v1' / rel, DATASET / rel):
            if local.is_file():
                return json.loads(local.read_text(encoding='utf-8'))
    local = CACHE / rel
    if local.is_file():
        try: return json.loads(local.read_text(encoding='utf-8'))
        except (OSError, ValueError): pass
    req = Request(BASE + rel.as_posix(), headers={'User-Agent':'CardSlinger Capture Local/1.20.0 (+https://github.com/EliJ91/CardSlinger-Capture)'})
    try:
        with urlopen(req, timeout=15) as r: data = json.load(r)
    except HTTPError as exc:
        if exc.code == 404: return {}
        raise
    local.parent.mkdir(parents=True, exist_ok=True)
    local.write_text(json.dumps(data, ensure_ascii=False), encoding='utf-8')
    return data

def enrich(candidate):
    result = {k: candidate.get(k) for k in ('print','name','set_name','number','variant','score')}
    result['variants'] = []
    address = candidate.get('print') or ''
    try: set_id, card_id = address.rsplit('/', 1)
    except ValueError: return result
    result.update(set_id=set_id, card_id=card_id)
    errors = []
    try:
        data = read_data('sets', set_id)
        card = next((c for c in data.get('cards', []) if c.get('id') == card_id), {})
    except Exception as exc:
        card = {}; errors.append('Card details unavailable: ' + str(exc))
    try:
        mapping = read_data('marketplaces', set_id).get('cards', {}).get(card_id, {})
    except Exception as exc:
        mapping = {}; errors.append('Marketplace data unavailable: ' + str(exc))
    variants = card.get('variants', [])
    if not variants:
        variants = [{'id': k, 'name': k} for k in mapping.get('variants', {})]
    for v in variants:
        vid = v.get('id')
        if not vid: continue
        market = mapping.get('variants', {}).get(vid, {}).get('tcgplayer') or {}
        result['variants'].append({'id':vid, 'name':v.get('name', vid), 'finish':v.get('finish',''), 'product':market.get('product'), 'subtype':market.get('subtype')})
    if errors: result['lookup_warning'] = '; '.join(errors)
    return result

def recognize(payload, catalog):
    global SCANNER
    from PIL import Image, ImageOps
    with Image.open(io.BytesIO(payload)) as original:
        if original.width * original.height > 40_000_000: raise ValueError('Image too large')
        image = ImageOps.exif_transpose(original).convert('RGB')
    with LOCK:
        if SCANNER is None:
            from cardcorpus_scanner import Scanner
            SCANNER = Scanner.load(**({'device': DEVICE} if DEVICE else {}))
        result = SCANNER.scan(image, catalogs='all' if catalog == 'all' else [catalog])
    cards = []
    for card in result.get('cards', []):
        cards.append({'quality':card.get('quality','unsure'), 'candidates':[enrich(c) for c in card.get('candidates', [])[:5]]})
    return {'cards': cards}

class Handler(BaseHTTPRequestHandler):
    def host_ok(self): return self.headers.get('Host') == f'127.0.0.1:{self.server.server_port}'
    def reply(self, code, data):
        raw = json.dumps(data, ensure_ascii=False, default=str).encode('utf-8')
        self.send_response(code); self.send_header('Content-Type','application/json; charset=utf-8'); self.send_header('Cache-Control','no-store'); self.send_header('Content-Length',str(len(raw))); self.end_headers(); self.wfile.write(raw)
    def do_GET(self):
        if not self.host_ok(): self.send_error(403); return
        path = urlsplit(self.path).path
        if path == '/api/health':
            self.reply(200, {'local':True,'model_loaded':SCANNER is not None}); return
        name = path.lstrip('/') or 'index.html'
        if name not in ASSETS: self.send_error(404); return
        raw = (ROOT / name).read_bytes()
        self.send_response(200); self.send_header('Content-Type',mimetypes.guess_type(name)[0] or 'application/octet-stream'); self.send_header('Cache-Control','no-store'); self.send_header('Content-Length',str(len(raw))); self.end_headers(); self.wfile.write(raw)
    def do_POST(self):
        expected = f'http://127.0.0.1:{self.server.server_port}'
        if not self.host_ok() or self.headers.get('Origin') != expected:
            self.reply(403,{'error':'Only this local browser app can submit scans.'}); return
        if self.path != '/api/recognize': self.reply(404,{'error':'Not found'}); return
        try:
            size = int(self.headers.get('Content-Length','0'))
            catalog = self.headers.get('X-Card-Catalog','english')
            if catalog not in ('english','japanese','zh-hans','all'): raise ValueError('Unsupported catalog')
            if size <= 0 or size > MAX_IMAGE: raise ValueError('Invalid image size (24 MB maximum)')
            if self.headers.get_content_type() != 'image/jpeg': raise ValueError('Expected JPEG')
            payload = self.rfile.read(size)
            self.reply(200, recognize(payload,catalog))
        except Exception as exc:
            print('Recognition error:', repr(exc), flush=True)
            traceback.print_exc()
            self.reply(500,{'error':str(exc)})

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=8765)
    parser.add_argument('--dataset', type=Path, help='Optional extracted CardCorpus dataset directory')
    parser.add_argument('--device', choices=['cpu','cuda','mps'])
    parser.add_argument('--no-browser', action='store_true')
    args = parser.parse_args(); DATASET = args.dataset; DEVICE = args.device
    server = ThreadingHTTPServer(('127.0.0.1',args.port), Handler)
    url = f'http://127.0.0.1:{args.port}/'
    print(f'CardSlinger local development: {url}\nFirst recognition downloads models. Keep this window open. Ctrl+C stops the server.', flush=True)
    if not args.no_browser: threading.Timer(0.5,lambda:webbrowser.open(url)).start()
    try: server.serve_forever()
    except KeyboardInterrupt: pass
    finally: server.server_close()
