"""Renderiza os diagramas documentados sem mudar seu conteúdo.

Uso: MERMAID_CLI=/caminho/mmdc PLANTUML_JAR=/caminho/plantuml.jar python scripts/render_diagrams.py
Requer Chromium, Java e Graphviz, além de Mermaid CLI e PlantUML.
"""
from pathlib import Path
import json
import os
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs/figuras"
OUT.mkdir(parents=True, exist_ok=True)
config = OUT / "puppeteer.json"
config.write_text(json.dumps({"executablePath": os.environ.get("CHROMIUM", "/usr/bin/chromium"), "args": ["--no-sandbox"]}))
source = (ROOT / "docs/DIAGRAMAS.md").read_text()
figures = []
for index, match in enumerate(re.finditer(r"```(mermaid|plantuml)\n(.*?)```", source, re.S), 1):
    kind, code = match.groups()
    stem = OUT / f"diagrama-{index:02d}"
    if kind == "mermaid":
        path = stem.with_suffix(".mmd")
        path.write_text(code)
        subprocess.run([os.environ.get("MERMAID_CLI", "mmdc"), "-i", str(path), "-o", str(stem.with_suffix(".png")), "-p", str(config), "-b", "white", "--size", "1400", "-s", "2"], check=True)
    else:
        path = stem.with_suffix(".puml")
        path.write_text(code)
        jar = os.environ["PLANTUML_JAR"]
        subprocess.run(["java", "-Djava.awt.headless=true", "-jar", jar, "-tpng", str(path)], check=True)
    figures.append({"kind": kind, "path": str(stem.with_suffix(".png").relative_to(ROOT))})
(OUT / "index.json").write_text(json.dumps(figures, indent=2))
config.unlink(missing_ok=True)
print(f"{len(figures)} diagramas renderizados")
