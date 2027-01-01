"""Local CoreDynamics server. No third-party Python packages required."""
import os
import local_tools
from http.server import ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from api import beam, copilot

ROOT=Path(__file__).resolve().parent
ASSETS=set('index.html extras.js bench.js labs.js workspace.css workspace.js app.js model.js forecast.js line.js studio.js dashboard.js experiments.js mechanics.js insights.js night.css style.css roll.svg Roller.step Gra.jpg Pap.jpg Flo.jpg'.split())
TYPES={'ico':'image/x-icon','css':'text/css','js':'text/javascript','svg':'image/svg+xml','jpg':'image/jpeg','html':'text/html','step':'application/step'}


class Local(copilot.handler):
    def do_GET(self):
        path=urlsplit(self.path).path[1:] or 'index.html'
        if path=='local/telemetry':
            if self.headers.get('Host')!='127.0.0.1:8080':
                return self.send_error(403)
            return self.reply(200,**local_tools.latest)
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
        if self.headers.get('Host')!='127.0.0.1:8080' or self.headers.get('Origin','http://127.0.0.1:8080')!='http://127.0.0.1:8080':
            return self.send_error(403)
        if self.path.startswith('/local/'):
            try:
                length=int(self.headers.get('Content-Length',0))
                if not 0<length<=4_000_000 or self.headers.get('X-Workspace')!='1':
                    raise ValueError
                result=local_tools.handle(self.path[7:],self.rfile.read(length))
                if isinstance(result,bytes):
                    self.send_response(200)
                    self.send_header('Content-Type','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
                    self.end_headers()
                    return self.wfile.write(result)
                return self.reply(200,**result)
            except ImportError:
                return self.reply(503,error='Install the optional packages in desktop-requirements.txt.')
            except Exception:
                return self.reply(400,error='Check the selected file, project or values. Max 4 MB.')
        if self.path!='/api/copilot':
            return self.send_error(404)
        super().do_POST()


if __name__=='__main__':
    config=ROOT/'.env'
    if config.exists():
        for line in config.read_text(encoding='utf-8-sig').splitlines():
            key,sep,value=line.partition('=')
            if sep and key.strip() in ('GEMINI_API_KEY','GEMINI_MODEL','MQTT_HOST','MQTT_USER','MQTT_PASSWORD','MQTT_TOPIC'):
                os.environ.setdefault(key.strip(),value.strip().strip('"').strip("'"))
    if os.getenv('MQTT_HOST'):
        bridge=local_tools.mqtt()
    print('CoreDynamics · http://127.0.0.1:8080',flush=True)
    ThreadingHTTPServer(('0.0.0.0' if os.getenv('CD_CONTAINER')=='1' else '127.0.0.1',8080),Local).serve_forever()
