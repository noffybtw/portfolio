#!/usr/bin/env python3
"""wall.py: all pictures of the project list small on one sheet, 7 beside each other in the order of the projects: the wall that opens /projects/ and the small pictures of the three pages.
Writes site/assets/pages/wall-en.webp and wall-cs.webp from site/assets/list/. Run it again when a picture or the order of the projects changes (tools/templates/pages.html counts the places the same way)."""
import json, pathlib
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[1]
COLS, W, H = 7, 304, 190

if __name__ == "__main__":
    slugs = [p["slug"] for p in sorted((json.loads(f.read_text(encoding="utf-8")) for f in (ROOT / "content/projects").glob("*.json")), key=lambda p: p["order"])]
    src, out = ROOT / "site/assets/list", ROOT / "site/assets/pages"; out.mkdir(exist_ok=True)
    for lang in ("en", "cs"):
        sheet = Image.new("RGB", (COLS * W, -(-len(slugs) // COLS) * H), (15, 18, 22))
        for i, slug in enumerate(slugs):
            f = src / f"{slug}-cs-1280.webp"; f = f if lang == "cs" and f.is_file() else src / f"{slug}-1280.webp"
            sheet.paste(Image.open(f).convert("RGB").resize((W, H), Image.LANCZOS), (i % COLS * W, i // COLS * H))
        sheet.save(out / f"wall-{lang}.webp", quality=74, method=6)
        print(f"wall-{lang}.webp {sheet.size} {(out / f'wall-{lang}.webp').stat().st_size // 1024} KB, {len(slugs)} pictures")
