"""Probe /ask as guest and as demo_member: print status, points and which sources each point cites."""
import sys; sys.stdout.reconfigure(encoding="utf-8")
import json, sys, urllib.request

API = "http://127.0.0.1:8000"
import urllib.parse
def call(path, body, token=None):
    if path == "/login":  # form fields
        req = urllib.request.Request(API + path, data=urllib.parse.urlencode(body).encode())
    else:
        req = urllib.request.Request(API + path, data=json.dumps(body).encode(), headers={"Content-Type": "application/json", **({"Authorization": "Bearer " + token} if token else {})})
    return json.load(urllib.request.urlopen(req, timeout=180))

user, pw = open("demo-video/scratch/demo_member.txt").read().split()
token = call("/login", {"username": user, "password": pw})["access_token"]
for q, who in [(a.split("::")[0], a.split("::")[1]) for a in sys.argv[1:]]:
    r = call("/ask", {"question": q, "history": [], "product": None}, token if who == "member" else None)
    pts = r.get("points") or []
    print(f"\n[{who}] {q[:90]}\n  status={r.get('status')} points={len(pts)} pages_cited={sorted({c.split("#")[0].split("/")[-1] for p in pts for c in (p.get("cited") or [])})}")
    for p in pts[:6]:
        print("   -", (p.get("text") or "")[:100].replace("\n", " "), "->", p.get("cited"))
    if not pts:
        print("  ", (r.get("summary") or r.get("message") or "")[:160])
