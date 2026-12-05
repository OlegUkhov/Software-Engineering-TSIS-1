"""Copy Russian text from i18n/ru.json into the HTML pages as the no-JS fallback.

Usage: python tools/sync_fallback.py

Every element with data-i18n="key" must contain plain text only (decision D-6),
so its content is replaced with the escaped Russian value. Attributes listed in
data-i18n-attr="attr:key; attr2:key2" are set the same way. Run this after
editing ru.json; tools/check_i18n.py fails if the HTML is out of date.
"""
from __future__ import annotations

import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAGES = sorted(ROOT.glob("*.html"))

TEXT_RE = re.compile(
    r'(<(?P<tag>[a-zA-Z][a-zA-Z0-9]*)\b[^>]*?\sdata-i18n="(?P<key>[^"]+)"[^>]*>)'
    r"(?P<body>[^<]*)"
    r"(</(?P=tag)>)"
)
TAG_WITH_ATTR_RE = re.compile(r'<[a-zA-Z][^>]*\sdata-i18n-attr="(?P<spec>[^"]+)"[^>]*>')


def parse_spec(spec: str) -> list[tuple[str, str]]:
    pairs = []
    for part in spec.split(";"):
        part = part.strip()
        if part:
            attr, key = part.split(":", 1)
            pairs.append((attr.strip(), key.strip()))
    return pairs


def sync(text: str, ru: dict[str, str]) -> tuple[str, list[str]]:
    missing: list[str] = []

    def fill_text(m: re.Match) -> str:
        key = m.group("key")
        if key not in ru:
            missing.append(key)
            return m.group(0)
        return m.group(1) + html.escape(ru[key], quote=False) + m.group(5)

    def fill_attrs(m: re.Match) -> str:
        tag = m.group(0)
        for attr, key in parse_spec(m.group("spec")):
            if key not in ru:
                missing.append(key)
                continue
            value = html.escape(ru[key], quote=True)
            attr_re = re.compile(rf'(\s{re.escape(attr)}=")[^"]*(")')
            if attr_re.search(tag):
                tag = attr_re.sub(lambda a: a.group(1) + value + a.group(2), tag, count=1)
            else:
                tag = tag.replace(" data-i18n-attr=", f' {attr}="{value}" data-i18n-attr=', 1)
        return tag

    text = TEXT_RE.sub(fill_text, text)
    text = TAG_WITH_ATTR_RE.sub(fill_attrs, text)
    return text, missing


def main() -> int:
    ru = json.loads((ROOT / "i18n" / "ru.json").read_text(encoding="utf-8"))
    problems = 0
    for page in PAGES:
        original = page.read_text(encoding="utf-8")
        updated, missing = sync(original, ru)
        if missing:
            problems += len(missing)
            print(f"{page.name}: keys missing in ru.json: {sorted(set(missing))}")
        if updated != original:
            page.write_text(updated, encoding="utf-8", newline="\n")
            print(f"{page.name}: updated")
        else:
            print(f"{page.name}: up to date")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
