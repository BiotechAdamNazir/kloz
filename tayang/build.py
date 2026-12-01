"""Build a projector ("tayang") Kloz page from an essay + its gap list.
    python3 tayang/build.py <essay-id>
reads essays/<id>.json and tayang/<id>.gaps.json, writes tayang/<id>.html (self-contained)."""
import json, os, sys, hashlib
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
eid = sys.argv[1]
e = json.load(open(f"{ROOT}/essays/{eid}.json", encoding="utf-8"))
gaps = set(json.load(open(f"{ROOT}/tayang/{eid}.gaps.json")))
LV = {i["id"]: i["label"] for i in json.load(open(f"{ROOT}/catalog.json", encoding="utf-8"))["levels"]}
def cat(u):
    k = u["k"]
    if u.get("w") == "pw" and k.startswith("FRASA"): return "pw"
    if k.startswith("KA"): return "adj"
    if k.startswith("KT.sendi"): return "sendi"
    if k.startswith("KT.hubung"): return "hubung"
    if k.startswith("KK"): return "kerja"
    sys.exit(f"gap '{u['t']}' has class {k}: not one of adj/sendi/hubung/kerja/pw")
units = []
for i, u in enumerate(e["units"]):
    d = {"t": u["t"]}
    if i in gaps:
        d.update(g=1, c=cat(u), a=u.get("a", []))
    units.append(d)
DECOY_CAT = {"kepada": "sendi", "oleh": "sendi", "kenyang": "adj", "tidur": "kerja"}
data = {"id": eid, "title": e["title"], "level": LV.get(e["level"], e["level"]), "status": e.get("status", "draf"),
        "paras": e["paras"], "units": units,
        "umpan": [{"t": w, "c": DECOY_CAT[w]} for w in e.get("umpan", [])]}
data["v"] = hashlib.md5(json.dumps([data["paras"], sorted(gaps)]).encode()).hexdigest()[:8]
html = open(f"{ROOT}/tayang/template.html", encoding="utf-8").read()
html = html.replace("__TITLE__", e["title"]).replace("__LEVEL__", data["level"]).replace(
    "__DATA__", json.dumps(data, ensure_ascii=False).replace("<", "\\u003c"))
open(f"{ROOT}/tayang/{eid}.html", "w", encoding="utf-8").write(html)
print(f"https://biotechadamnazir.github.io/kloz/tayang/{eid}.html")
