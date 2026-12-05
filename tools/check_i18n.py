"""Consistency checks for the three dictionaries and the HTML pages.

Usage: python tools/check_i18n.py      (exit code 0 = all checks passed)

Checks:
  1. kk/ru/en have identical key sets and no empty values (NFR-07, T-03).
  2. Every key used in HTML (data-i18n, data-i18n-attr) and in JS (t("...")) exists.
  3. No dictionary key is unused.
  4. The Russian fallback text in the HTML matches ru.json (run sync_fallback.py).
  5. The shared header and footer are identical on all pages (decision D-3).
  6. Placeholders such as {name} appear in all three languages.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sync_fallback import parse_spec, sync  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
LANGS = ("kk", "ru", "en")


def load() -> dict[str, dict[str, str]]:
    return {l: json.loads((ROOT / "i18n" / f"{l}.json").read_text(encoding="utf-8")) for l in LANGS}


def used_keys(known: set[str]) -> set[str]:
    """Keys referenced in HTML, in t("...") calls, or as string literals in JS."""
    keys: set[str] = set()
    for page in ROOT.glob("*.html"):
        text = page.read_text(encoding="utf-8")
        keys |= set(re.findall(r'\sdata-i18n="([^"]+)"', text))
        for spec in re.findall(r'\sdata-i18n-attr="([^"]+)"', text):
            keys |= {k for _, k in parse_spec(spec)}
    for script in (ROOT / "js").glob("*.js"):
        source = script.read_text(encoding="utf-8")
        keys |= set(re.findall(r'\bt\(\s*"([a-z0-9.]+)"', source))
        keys |= {k for k in re.findall(r'"([a-z0-9]+(?:\.[a-z0-9]+)+)"', source) if k in known}
    return keys


def shared_block(text: str, tag: str) -> str:
    m = re.search(rf'<{tag} class="site-{tag}">.*?</{tag}>', text, re.S)
    block = m.group(0) if m else ""
    block = block.replace(' aria-current="page"', "")
    return re.sub(r'(href|src)="/', r'\1="', block)  # 404.html uses absolute paths


def main() -> int:
    errors: list[str] = []
    d = load()
    base = set(d["ru"])

    for l in LANGS:
        keys = set(d[l])
        if keys != base:
            errors.append(f"{l}: missing {sorted(base - keys)} extra {sorted(keys - base)}")
        empty = [k for k, v in d[l].items() if not str(v).strip()]
        if empty:
            errors.append(f"{l}: empty values {empty}")

    used = used_keys(base)
    if used - base:
        errors.append(f"keys used but not defined: {sorted(used - base)}")
    if base - used:
        errors.append(f"keys defined but unused: {sorted(base - used)}")

    for k, v in d["ru"].items():
        ph = set(re.findall(r"\{\w+\}", v))
        for l in ("kk", "en"):
            if set(re.findall(r"\{\w+\}", d[l][k])) != ph:
                errors.append(f"{l}: placeholder mismatch in {k}")

    headers, footers = {}, {}
    for page in sorted(ROOT.glob("*.html")):
        text = page.read_text(encoding="utf-8")
        synced, missing = sync(text, d["ru"])
        if synced != text:
            errors.append(f"{page.name}: Russian fallback out of date, run tools/sync_fallback.py")
        headers[page.name] = shared_block(text, "header")
        footers[page.name] = shared_block(text, "footer")
    for name, blocks in (("header", headers), ("footer", footers)):
        if len(set(blocks.values())) > 1:
            errors.append(f"shared {name} differs between pages: {sorted(blocks)}")

    print(f"dictionaries: {len(base)} keys x {len(LANGS)} languages; keys used: {len(used)}")
    if errors:
        print("FAILED")
        for e in errors:
            print(" -", e)
        return 1
    print("OK: all i18n and shared-markup checks passed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
