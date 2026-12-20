#!/usr/bin/env python3
"""Local preview server for the OW site.

Serves this folder on http://localhost:8080 with caching DISABLED, so edits
to HTML/CSS/JS always show up on reload (no stale cached pages during dev).
This file is only for local previewing — it is not part of the deployed site.
"""
import http.server
import socketserver
import os

PORT = 8080
os.chdir(os.path.dirname(os.path.abspath(__file__)))


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()


socketserver.TCPServer.allow_reuse_address = True
with socketserver.TCPServer(("", PORT), NoCacheHandler) as httpd:
    print(f"OW site (no-cache) serving on http://localhost:{PORT}")
    httpd.serve_forever()
