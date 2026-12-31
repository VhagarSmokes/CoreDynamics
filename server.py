"""Local CoreDynamics server. No third-party Python packages required."""
import os
from http.server import ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from api import beam, copilot

ROOT=Path(__file__).resolve().parent
ASSETS=set('index.html workspace.css workspace.js app.js model.js forecast.js line.js studio.js dashboard.js experiments.js mechanics.js insights.js night.css style.css roll.svg Roller.step Gra.jpg Pap.jpg Flo.jpg'.split())
TYPES={'css':'text/css','js':'text/javascript','svg':'image/svg+xml','jpg':'image/jpeg','html':'text/html','step':'application/step'}


class Local(copilot.handler):
    def do_GET(self):
        path=urlsplit(self.path).path[1:] or 'index.html'
        if path=='api/copilot':
            return super().do_GET()
        if path=='api/beam':
            return beam.handler.do_GET(self)
        if path not in ASSETS:
            return self.send_error(404)
        data=(ROOT/path).read_bytes()
        self.send_response(200)
        self.send_header('Content-Type',TYPES[path.split('.')[-1]])
        self.send_header('Content-Length',str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        if self.path!='/api/copilot':
            return self.send_error(404)
        if self.headers.get('Host')!='127.0.0.1:8080' or self.headers.get('Origin','http://127.0.0.1:8080')!='http://127.0.0.1:8080':
            return self.send_error(403)
        super().do_POST()


if __name__=='__main__':
    config=ROOT/'.env'
    if config.exists():
        for line in config.read_text(encoding='utf-8-sig').splitlines():
            key,sep,value=line.partition('=')
            if sep and key.strip() in ('GEMINI_API_KEY','GEMINI_MODEL'):
                os.environ.setdefault(key.strip(),value.strip().strip('"').strip("'"))
    print('CoreDynamics · http://127.0.0.1:8080',flush=True)
    ThreadingHTTPServer(('127.0.0.1',8080),Local).serve_forever()
