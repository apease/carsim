"""Inline the engine and app scripts into the page template.

Writes two files:
  dist/driveway-collision-simulator.html  page body for publishing as an artifact
  dist/index.html                          standalone page you can open in a browser
"""
from pathlib import Path

root = Path(__file__).parent
src = root / "src"
page = (src / "page.html").read_text()
page = page.replace("/*ENGINE*/", (src / "engine.js").read_text()).replace("/*APP*/", (src / "app.js").read_text())
out = root / "dist"
out.mkdir(exist_ok=True)
(out / "driveway-collision-simulator.html").write_text(page)
(out / "index.html").write_text("<!doctype html>\n<html lang=\"en\">\n<head>\n" + page + "\n</html>\n")
print("built", out)
