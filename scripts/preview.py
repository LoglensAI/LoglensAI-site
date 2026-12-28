"""Local static HTTP simulation for cleanUrls. Not a Vercel Functions emulator."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlsplit, unquote
import os,sys
ROOT=Path(__file__).resolve().parent.parent
os.chdir(ROOT)
class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        path=unquote(urlsplit(self.path).path)
        clean=path.lstrip('/')
        if '..' in Path(clean).parts or '\\' in clean:
            self.send_error(400);return
        if clean.split('/')[0] in {'server','supabase','scripts','repository-patch'}:
            self.send_error(404);return
        if path=='/':self.path='/index.html'
        elif Path(clean+'.html').is_file():self.path=path+'.html'
        elif Path(clean).is_file():self.path=path
        else:
            self.send_response(404);self.send_header('Content-Type','text/html; charset=utf-8');self.end_headers();self.wfile.write(Path('404.html').read_bytes());return
        return super().do_GET()
ThreadingHTTPServer(('127.0.0.1',int(sys.argv[1]) if len(sys.argv)>1 else 8124),Handler).serve_forever()
