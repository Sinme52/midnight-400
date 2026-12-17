"""Build a self-contained offline game with the final car models."""
import base64
import json
import mimetypes
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MODELS = ROOT / "models/04-final"


def encoded(path):
    return base64.b64encode(path.read_bytes()).decode("ascii")


def uri(name):
    return "data:" + mimetypes.guess_type(name)[0] + ";base64," + encoded(ROOT / name)


def bundle():
    cars = json.loads((MODELS / "cars.json").read_text(encoding="utf-8"))
    for car in cars:
        car["bytes"] = encoded(MODELS / (car["file"] + ".glb"))
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    css = (ROOT / "style.css").read_text(encoding="utf-8")
    css = css.replace(":root{--hero:url(assets/hero.png)}", "")
    css = re.sub(r"url\((assets/[^)]+)\)", lambda m: "url(" + uri(m[1]) + ")", css)
    html = html.replace('<link rel="stylesheet" href="style.css">', "<style>" + css + "</style>")
    html = re.sub('<link rel="preload"[^>]+>', "", html)
    images = {k: uri("assets/" + k + ".png") for k in ("cars0", "cars1", "city", "hero")}
    init = "window.GTAssets=" + json.dumps(cars) + ";const bundled=" + json.dumps(images) + ";"
    init += """
    for(const key in bundled){
        const img=Uint8Array.from(atob(bundled[key].split(",")[1]),s=>s.charCodeAt(0));
        bundled[key]=URL.createObjectURL(new Blob([img],{type:"image/png"}));
        document.documentElement.style.setProperty("--"+key,"url("+bundled[key]+")")
    }"""

    def inline(match):
        js = (ROOT / match[1]).read_text(encoding="utf-8")
        js = js.replace(".load('assets/city.png')", ".load(bundled.city)")
        js = js.replace('url(assets/cars${Math.floor(id/6)}.png)', 'var(--cars${Math.floor(id/6)})')
        return "<script>\n" + js + "\n</script>"

    html = re.sub(r'<script src="([^"]+)"></script>', inline, html)
    html = html.replace("<body>", "<body><script>" + init + "</script>")
    for license_file in sorted((ROOT / "assets").glob("*LICENSE")):
        html += "\n<!--\n" + license_file.read_text(encoding="utf-8").replace("--", "—") + "\n-->"
    dest = ROOT / "dist/MIDNIGHT-400.html"
    dest.parent.mkdir(exist_ok=True)
    dest.write_text(html, encoding="utf-8")
    print(dest)


if __name__ == "__main__":
    bundle()
