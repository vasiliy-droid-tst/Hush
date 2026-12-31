"""Serves the game from this computer, with a local AI beside it, so that Qwen can lead the hunters
(the game looks for ai/v1 next to the page).

    python3 tools/play-server.py [--port 8600] [--bind 0.0.0.0] [--ai http://127.0.0.1:8080/v1] [--key-file FILE] [--share]

The AI's key stays here: it is added on the way and never sent to the page. Only the two things the game needs
are passed on (the list of models, and short chat answers), and only for the game's own page.
Only this computer may ask the AI, unless --share is given: then every device that can open the page may.

The button "Save all to the game" (Place my weapons) writes data/places.json. Only the game's designer may: at
this computer (http://localhost:PORT/), or on a device opened once with http://…/#designer=KEY, the KEY being in
designer-key.txt (made at the first start, never served, not in git). Only plain numbers get through, and the positions before are kept in data/places.old.json."""
import ipaddress
import http.cookies
import argparse
import hmac
import http.client
import json
import math
import os
import re
import secrets
import threading
import urllib.parse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ap = argparse.ArgumentParser()
ap.add_argument("--port", type=int, default=8600)
ap.add_argument("--bind", default="127.0.0.1")
ap.add_argument("--ai", default="http://127.0.0.1:8080/v1")
ap.add_argument("--key-file", default="")
ap.add_argument("--share", action="store_true")
ap.add_argument("--journal", default="", help="where Qwen keeps its journal (default: qwen-journal.md beside index.html)")
o = ap.parse_args()
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AI = urllib.parse.urlsplit(o.ai)
JOURNAL = os.path.abspath(o.journal or os.path.join(ROOT, "qwen-journal.md"))
ONE = threading.Lock()          # one question at a time
PLACES = os.path.join(ROOT, "data", "places.json")
SAVE = threading.Lock()
KEYFILE = os.path.join(ROOT, "designer-key.txt")


def designer_key():
    try:
        with open(KEYFILE, encoding="utf-8") as f:
            k = f.read().strip()
    except FileNotFoundError:
        k = ""
    if len(k) < 16:
        k = secrets.token_urlsafe(18)
        with open(os.open(KEYFILE, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "w", encoding="utf-8") as f:
            f.write(k + "\n")
    return k


KEY = designer_key()


PASS = os.path.join(ROOT, "private-pass.txt")


def own_pass():
    try:
        with open(PASS, encoding="ascii") as f:
            k, w = f.read().split()
        return (k, w) if len(w) >= 8 else ("", "")
    except (OSError, ValueError):
        return "", ""


def places(d):          # what the page sends, reduced to weapon -> moment -> six numbers; the page checks the limits again
    out = {}
    for w, m in list(d.items())[:40]:
        if not re.fullmatch(r"[a-z]{1,12}", w):
            raise ValueError(w)
        for k in ("walk", "aim", "run", "reload", "nwalk", "naim", "nrun", "nreload"):
            if k in m:
                v = [float(x) for x in m[k]]
                if len(v) != 6 or not all(math.isfinite(x) and abs(x) <= 30 for x in v):
                    raise ValueError(k)
                out.setdefault(w, {})[k] = [round(x, 3) for x in v]
    return out


class H(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def log_message(self, *a):
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def path_ok(self):          # nothing hidden (.git and the like)
        # (the journal is about the player: only the game itself gets it, below)
        parts = [p for p in urllib.parse.unquote(self.path.split("?")[0].split("#")[0]).split("/") if p]
        if any(p.lower() == "private" for p in parts) and not self.here() and not self.passed():       # (maps that belong to others: never leave this PC)
            return False
        return not any(p.startswith(".") or p.lower().startswith(("qwen-journal", "designer-key", "private-pass")) for p in parts)

    def may_ask(self):
        return o.share or self.client_address[0] == "127.0.0.1"

    def here(self):             # a browser on this very PC
        return self.client_address[0] == "127.0.0.1" and (self.headers.get("Host") or "").rsplit(":", 1)[0] in ("localhost", "127.0.0.1")

    # one more device of the user's own, on the home network, may see data/private. private-pass.txt: "code <word>" until somebody
    # has opened /own/<word>; then "pass <long word>", which only that browser knows (tools/pass.sh makes a new code and ends the old pass)
    def at_home(self):
        a = ipaddress.ip_address(self.client_address[0])
        return a.version == 4 and a.is_private and not a.is_loopback

    def passed(self):
        kind, word = own_pass()
        c = http.cookies.SimpleCookie()
        try:
            c.load(self.headers.get("Cookie") or "")
        except http.cookies.CookieError:
            return False
        return kind == "pass" and self.at_home() and "own" in c and hmac.compare_digest(c["own"].value.encode("latin-1", "replace"), word.encode())

    def let_in(self, code):
        with SAVE:
            kind, word = own_pass()
            if kind != "code" or not self.at_home() or not hmac.compare_digest(code.encode("latin-1", "replace"), word.encode()):
                return self.send_error(404)
            new = secrets.token_urlsafe(32)
            with open(os.open(PASS, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "w") as f:
                f.write("pass " + new)
        self.send_response(303)
        self.send_header("Set-Cookie", f"own={new}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Strict")
        self.send_header("Location", "/")
        self.send_header("Content-Length", "0")
        self.end_headers()

    def designer(self):
        return self.here() or hmac.compare_digest((self.headers.get("X-Designer") or "").encode("latin-1", "replace"), KEY.encode())

    def answer(self, code, data):
        body = data if isinstance(data, bytes) else json.dumps(data).encode()
        try:
            self.send_response(code)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):       # the page has been closed meanwhile
            self.close_connection = True

    def ask(self, method, path, body=None):
        head = {"Content-Type": "application/json"}
        if o.key_file:
            with open(o.key_file, encoding="utf-8") as f:
                head["Authorization"] = "Bearer " + f.read().split()[0]
        c = (http.client.HTTPSConnection if AI.scheme == "https" else http.client.HTTPConnection)(AI.hostname, AI.port, timeout=40)
        try:
            c.request(method, AI.path.rstrip("/") + path, body, head)
            r = c.getresponse()
            self.answer(r.status, r.read())
        except OSError:
            self.answer(502, {"error": "the AI isn't running"})
        finally:
            c.close()

    def journal(self, text=None):
        try:
            if text is not None:
                with open(JOURNAL + ".new", "w", encoding="utf-8") as f:
                    f.write(text)
                os.replace(JOURNAL + ".new", JOURNAL)
                return self.answer(200, {"ok": True})
            with open(JOURNAL, encoding="utf-8", errors="replace") as f:
                return self.answer(200, {"text": f.read(40000)})
        except FileNotFoundError:
            return self.answer(200, {"text": ""})
        except OSError:
            return self.answer(500, {"error": "the journal cannot be written"})

    def save_places(self, d):
        text = "{" + ",".join("\n" + json.dumps(w) + ": " + json.dumps(m) for w, m in places(d).items()) + "\n}\n"
        try:
            with SAVE:
                if os.path.exists(PLACES):
                    with open(PLACES, "rb") as f, open(PLACES.replace(".json", ".old.json"), "wb") as g:
                        g.write(f.read())
                with open(PLACES + ".new", "w", encoding="utf-8") as f:
                    f.write(text)
                os.replace(PLACES + ".new", PLACES)
            return self.answer(200, {"ok": True})
        except OSError:
            return self.answer(500, {"error": "the positions cannot be written"})

    def do_GET(self):
        if self.path.startswith("/own/"):
            return self.let_in(self.path[5:])
        if self.path == "/save/places":
            return self.answer(200, {"ok": True}) if self.designer() else self.answer(403, {"error": "only for the designer"})
        if self.path == "/ai/v1/journal":
            return self.journal() if self.may_ask() else self.answer(403, {"error": "not allowed"})
        if self.path == "/ai/v1/models":
            return self.ask("GET", "/models") if self.may_ask() else self.answer(403, {"error": "not allowed"})
        return super().do_GET() if self.path_ok() else self.send_error(404)

    def do_HEAD(self):
        return super().do_HEAD() if self.path_ok() else self.send_error(404)

    def do_POST(self):
        n = int(self.headers.get("Content-Length") or 0)
        origin = urllib.parse.urlsplit(self.headers.get("Origin") or "").netloc
        place = self.path == "/save/places"
        if not (place and self.designer() or self.may_ask() and self.path in ("/ai/v1/chat/completions", "/ai/v1/journal")) or not 0 < n < 60000 or origin != self.headers.get("Host"):
            self.close_connection = True
            return self.answer(403, {"error": "not allowed"})
        try:
            d = json.loads(self.rfile.read(n))
            if place:
                return self.save_places(d)
            if self.path == "/ai/v1/journal":
                return self.journal(d["text"]) if isinstance(d.get("text"), str) and len(d["text"]) < 40000 else self.answer(400, {"error": "not understood"})
            d = {k: d[k] for k in ("model", "messages", "temperature", "response_format", "chat_template_kwargs") if k in d} | {"max_tokens": min(600, int(d.get("max_tokens") or 400)), "stream": False}
        except (ValueError, TypeError, AttributeError):
            return self.answer(400, {"error": "not understood"})
        if not ONE.acquire(timeout=30):
            return self.answer(503, {"error": "the AI is busy"})
        try:
            self.ask("POST", "/chat/completions", json.dumps(d).encode())
        finally:
            ONE.release()


if __name__ == "__main__":
    print(f"The game: http://{o.bind}:{o.port}/", flush=True)
    ThreadingHTTPServer((o.bind, o.port), H).serve_forever()
