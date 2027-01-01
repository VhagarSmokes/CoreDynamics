import io
import json
import os
import threading
import unittest
from unittest.mock import patch
from urllib.request import urlopen, Request
from urllib.error import HTTPError
from server import Local, ThreadingHTTPServer, beam


class Checks(unittest.TestCase):
    def test_beam(self):
        args=(2400,500,120,200,25)
        self.assertAlmostEqual(beam.midspan(*args),0.11407988688667854,9)
        for values in [args,(1200,900,60,400,100),(4000,300,240,100,0)]:
            response=beam.result('/?v='+','.join(map(str,values)))
            self.assertAlmostEqual(beam.midspan(*values),response['mm'],9)
        with self.assertRaises(ValueError):
            beam.result('/?v=1,2,0,1,0')

    def test_routes(self):
        with ThreadingHTTPServer(('127.0.0.1',0),Local) as server:
            thread=threading.Thread(target=server.serve_forever,daemon=True)
            thread.start()
            url='http://127.0.0.1:'+str(server.server_port)
            def ask():
                return urlopen(Request(url+'/api/copilot',b'{"question":"Costs?"}',
                    headers={'Host':'127.0.0.1:8080','Content-Type':'application/json'}))
            with patch.dict(os.environ,GEMINI_API_KEY=''):
                self.assertFalse(json.load(urlopen(url+'/api/copilot'))['configured'])
                with self.assertRaises(HTTPError) as error:
                    ask()
                self.assertEqual(error.exception.code,503)
            with patch.dict(os.environ,GEMINI_API_KEY='fixture'), patch('api.copilot.urllib.request.urlopen') as upstream:
                upstream.return_value=io.BytesIO(b'{"candidates":[{"content":{"parts":[{"text":"Example"}]}}]}')
                self.assertEqual(json.load(ask())['answer'],'Example')
                self.assertNotIn(b'fixture',upstream.call_args.args[0].data)
            with self.assertRaises(HTTPError) as error:
                urlopen(url+'/.env')
            self.assertEqual(error.exception.code,404)
            server.shutdown()


if __name__=='__main__':
    unittest.main()
