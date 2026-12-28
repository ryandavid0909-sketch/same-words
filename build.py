#!/usr/bin/env python3
"""Join src/ into one self-contained index.html. No dependencies."""
import base64, pathlib, re
root = pathlib.Path(__file__).parent; src = root / "src"
css = re.sub(r"url\((fonts/[^)]+)\)", lambda m: "url(data:font/woff2;base64," + base64.b64encode((src / m[1]).read_bytes()).decode() + ")", (src / "style.css").read_text())
js = (src / "mill.js").read_text() + (src / "content.js").read_text() + (src / "app.js").read_text()
html = (src / "index.html").read_text().replace("/*STYLE*/", css).replace("/*SCRIPT*/", js)
(root / "index.html").write_text(html); print("index.html", len(html) // 1024, "KB")
