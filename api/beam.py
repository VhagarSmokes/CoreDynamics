"""Midspan displacement by virtual work for a symmetric, stepped steel roll."""
import ctypes
import json
import math
import os
from http.server import BaseHTTPRequestHandler
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

native = None
library = Path(__file__).resolve().parent.parent / ('roller.dll' if os.name == 'nt' else 'roller.so')
if library.is_file():
    native = ctypes.CDLL(str(library)).midspan
    native.argtypes = [ctypes.c_double] * 5
    native.restype = ctypes.c_double


def midspan(face, diameter, journal, stub, load):
    def weight(d):
        return math.pi * d*d / 4 * 7.85e-6 * 9.81
    q1, q2 = weight(journal), weight(diameter) + load
    reaction = stub*q1 + face*q2/2

    def segment(lo, hi, d):
        def integrand(x):
            moment = reaction*x - q1*x*x/2 - (q2-q1)*max(0, x-stub)**2/2
            return moment*x / (200000 * math.pi * d**4 / 64)
        # Symmetric halves cancel the half-unit reaction. Simpson is exact per cubic.
        return (hi-lo)*(integrand(lo)+4*integrand((lo+hi)/2)+integrand(hi))/6
    return segment(0, stub, journal) + segment(stub, stub+face/2, diameter)


def result(url):
    args = parse_qs(urlsplit(url).query).get('v', [''])[0].split(',')
    bounds = [(1200,4000),(300,900),(60,240),(100,400),(0,100)]
    values = list(map(float, args))
    if len(values)!=5 or not all(lo<=v<=hi for v,(lo,hi) in zip(values,bounds)):
        raise ValueError
    return {'mm': (native or midspan)(*values), 'solver': 'C++' if native else 'Python'}


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        try:
            data=json.dumps(result(self.path)).encode()
        except ValueError:
            return self.send_error(400)
        self.send_response(200)
        self.send_header('Content-Type','application/json')
        self.end_headers()
        self.wfile.write(data)
