#!/usr/bin/env python3
"""Serve the standalone Kestrel web app. Only app assets are available."""
import argparse
import io
import re
import functools
import http.server
import ssl
from pathlib import Path
from urllib.parse import urlsplit

WEB = Path(__file__).resolve().parent / "Kestrel" / "Web"
FILES = {"/" + p.relative_to(WEB).as_posix() for p in WEB.rglob("*")
         if p.is_file() and not p.is_symlink() and p.suffix in
         {".html", ".css", ".js", ".webmanifest", ".png", ".svg", ".webp", ".ttf", ".txt", ".mp4"}}

class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".webmanifest": "application/manifest+json",
        ".webp": "image/webp",
        ".mp4": "video/mp4",
        ".ttf": "font/ttf",
    }
    def send_head(self):
        path = urlsplit(self.path).path
        if path == "/":
            self.send_response(302)
            self.send_header("Location", "/app.html")
            self.end_headers()
            return None
        if path not in FILES:
            self.send_error(404)
            return None
        if path.endswith(".mp4"):
            data = (WEB / path[1:]).read_bytes()
            n = len(data)
            match = re.fullmatch(r"bytes=(\d*)-(\d*)", self.headers.get("Range", ""))
            if match and any(match.groups()):
                left, right = match.groups()
                start = int(left) if left else max(0, n - int(right))
                end = min(n - 1, int(right)) if left and right else n - 1
                if start > end:
                    self.send_response(416)
                    self.send_header("Content-Range", f"bytes */{n}")
                    self.send_header("Content-Length", "0")
                    self.end_headers()
                    return None
                self.send_response(206)
                self.send_header("Content-Range", f"bytes {start}-{end}/{n}")
                data = data[start:end+1]
            else:
                self.send_response(200)
            self.send_header("Content-Type", "video/mp4")
            self.send_header("Accept-Ranges", "bytes")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            return io.BytesIO(data)
        return super().send_head()

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Content-Security-Policy",
                         "default-src 'self'; style-src 'self' 'unsafe-inline'; "
                         "img-src 'self' data:; media-src 'self' blob:; object-src 'none'; "
                         "connect-src 'self' https://*.supabase.co; "
                         "frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
        super().end_headers()

    def log_message(self, format, *args):
        pass

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--bind", default="127.0.0.1", help="IPv4 address. LAN use requires HTTPS.")
    p.add_argument("--port", type=int, default=8765)
    p.add_argument("--cert", help="Path to a trusted HTTPS certificate chain")
    p.add_argument("--key", help="Path to the matching private key outside the Web folder")
    args = p.parse_args()
    if bool(args.cert) != bool(args.key):
        p.error("Provide both --cert and --key.")
    if not args.cert and args.bind != "127.0.0.1":
        p.error("For LAN use, provide --cert and --key and connect by your trusted HTTPS hostname.")
    if "/app.html" not in FILES:
        p.error("Keep this script next to the Kestrel folder after extraction.")
    handler = functools.partial(Handler, directory=str(WEB))
    with http.server.ThreadingHTTPServer((args.bind, args.port), handler) as server:
        if args.cert:
            ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
            ctx.load_cert_chain(certfile=args.cert, keyfile=args.key)
            server.socket = ctx.wrap_socket(server.socket, server_side=True)
            print("Open your HTTPS hostname on port", server.server_port, "at /app.html")
        else:
            print(f"On this device, open http://127.0.0.1:{server.server_port}/app.html")
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("Stopped.")

if __name__ == "__main__":
    main()
