# -*- coding: utf-8 -*-
import re
from pathlib import Path

root = Path(r"C:\Users\user\Desktop\kotranews_new\public")
html_dir = root / "html"

linked = set()
css_href = re.compile(r"""href=["']([^"']+\.css)""", re.I)
for html in html_dir.rglob("*.html"):
    text = html.read_text(encoding="utf-8", errors="ignore")
    for m in css_href.finditer(text):
        href = m.group(1)
        if href.startswith(("http://", "https://", "//")):
            continue
        abs_css = (html.parent / href).resolve()
        if abs_css.exists():
            linked.add(abs_css)

print("=== LINKED CSS ===")
for p in sorted(linked):
    print(p.relative_to(root).as_posix())

scan = set(linked)
for css in list(linked):
    scss = css.with_suffix(".scss")
    if scss.exists():
        scan.add(scss)

for p in (root / "js").glob("*.js"):
    scan.add(p.resolve())
for p in html_dir.rglob("*.html"):
    scan.add(p.resolve())

exclude_names = {
    "search_result.css",
    "board.css",
    "common.css",
}
scan = {p for p in scan if p.name.lower() not in exclude_names}

url_re = re.compile(
    r"""url\(\s*['"]?([^'")]+)['"]?\s*\)|src\s*=\s*['"]([^'"]+\.(?:png|jpe?g|gif|svg|webp|ico|eot|woff2?|ttf))['"]""",
    re.I,
)
skip_re = re.compile(r"(?i)^(data:|https?:|//)|ajaxa|ajaxf|fileView|/assets/|\\assets\\")

wrong, missing = [], []


def find_alts(name: str):
    alts = []
    for p in root.rglob(name):
        s = str(p)
        if any(x in s for x in (".history", "html_org", "node_modules")):
            continue
        alts.append(p.relative_to(root).as_posix())
        if len(alts) >= 3:
            break
    return alts


seen = set()
for f in sorted(scan):
    try:
        text = f.read_text(encoding="utf-8", errors="ignore")
    except Exception:
        continue
    for m in url_re.finditer(text):
        raw = (m.group(1) or m.group(2) or "").strip().strip("\"'")
        if not raw or skip_re.search(raw):
            continue
        if raw.startswith(("about:", "javascript:", "#")):
            continue
        path_only = re.split(r"[?#]", raw)[0]
        if not re.search(r"\.(png|jpe?g|gif|svg|webp|ico|eot|woff2?|ttf)$", path_only, re.I):
            continue
        if path_only.startswith("/"):
            resolved = (root / path_only.lstrip("/")).resolve()
        else:
            resolved = (f.parent / path_only).resolve()
        key = (f.relative_to(root).as_posix(), raw)
        if key in seen:
            continue
        seen.add(key)
        exists = resolved.exists()
        try:
            rel = resolved.relative_to(root).as_posix()
        except ValueError:
            rel = str(resolved)
        from_rel = f.relative_to(root).as_posix()
        if not exists:
            alts = find_alts(Path(path_only).name)
            item = {
                "from": from_rel,
                "declared": raw,
                "resolves": rel,
                "alts": alts,
            }
            if alts:
                wrong.append(item)
            else:
                missing.append(item)

print("\n=== WRONG PATH (exists elsewhere) ===")
if not wrong:
    print("(none)")
else:
    for i in wrong:
        print(
            f"{i['from']}: {i['declared']}  -> missing {i['resolves']}  | actual: {', '.join(i['alts'])}"
        )

print("\n=== MISSING (not in repo) ===")
if not missing:
    print("(none)")
else:
    for i in missing:
        print(f"{i['from']}: {i['declared']}  -> {i['resolves']}")

print(f"\nwrong={len(wrong)} missing={len(missing)}")
