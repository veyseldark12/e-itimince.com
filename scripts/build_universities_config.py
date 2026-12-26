"""Toplu YÖK Atlas JSON'undan config/universities.py üretici.

Kullanım:
    python scripts/build_universities_config.py            # rapor (dosya yazmaz)
    python scripts/build_universities_config.py --write    # config/universities.py yaz
"""

from __future__ import annotations

import argparse
import os
import sys
import unicodedata

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from paths import ROOT_DIR
from sources.yokatlas_bulk import fetch_yokatlas_bulk

# Bilinen kısaltmalar (mevcut 10 üniversite + yaygın olanlar)
KNOWN_KEYS = {
    "ORTA DOĞU TEKNİK ÜNİVERSİTESİ": "odtu",
    "İSTANBUL TEKNİK ÜNİVERSİTESİ": "itu",
    "BOĞAZİÇİ ÜNİVERSİTESİ": "bogazici",
    "KOÇ ÜNİVERSİTESİ": "koc",
    "SABANCI ÜNİVERSİTESİ": "sabanci",
    "İHSAN DOĞRAMACI BİLKENT ÜNİVERSİTESİ": "bilkent",
    "HACETTEPE ÜNİVERSİTESİ": "hacettepe",
    "MARMARA ÜNİVERSİTESİ": "marmara",
    "YILDIZ TEKNİK ÜNİVERSİTESİ": "ytu",
    "TOBB EKONOMİ VE TEKNOLOJİ ÜNİVERSİTESİ": "tobb",
}

_TR_MAP = str.maketrans("İıŞşÇçĞğÜüÖö", "IiSsCcGgUuOo")


def _slugify(text: str) -> str:
    t = text.translate(_TR_MAP)
    t = unicodedata.normalize("NFKD", t).encode("ascii", "ignore").decode("ascii")
    return "-".join(t.lower().replace("(", "").replace(")", "").split())


def _derive_key(name: str, used: set) -> str:
    upper = name.upper().strip()
    # "(KAYSERİ)" gibi şehir parantezini at
    base = upper.split("(")[0].strip()
    if base in KNOWN_KEYS:
        return KNOWN_KEYS[base]

    words = [w for w in base.split() if w not in ("ÜNİVERSİTESİ", "ÜNİVERSİTE", "VE")]
    initials = "".join(w[0] for w in words).lower()
    candidate = initials if 2 <= len(initials) <= 6 else _slugify(base)[:6]

    key = candidate
    i = 2
    while key in used:
        key = f"{candidate}{i}"
        i += 1
    used.add(key)
    return key


def _uni_type(name: str) -> str:
    return "Vakıf" if "VAKIF" in name.upper() else "Devlet"


def build() -> list:
    grouped = fetch_yokatlas_bulk()
    used: set = set()
    out = []

    for uid, entry in sorted(grouped.items(), key=lambda kv: kv[1]["university"]):
        name = entry["university"].strip()
        key = _derive_key(name, used)
        out.append({
            "key": key,
            "name": name.title(),
            "city": entry["city"].title(),
            "type": _uni_type(name),
            "slugs": [_slugify(name)],
            "aliases": [],
            "yokatlas_id": uid,
        })
    return out


def write_config(unis: list) -> None:
    lines = [
        '"""Sitedeki üniversite anahtarlarını kaynak sitelerdeki slug/isimlerle eşler."""',
        "",
        "UNIVERSITIES = [",
    ]
    for u in unis:
        lines.append("    {")
        lines.append(f'        "key": {u["key"]!r},')
        lines.append(f'        "name": {u["name"]!r},')
        lines.append(f'        "city": {u["city"]!r},')
        lines.append(f'        "type": {u["type"]!r},')
        lines.append(f'        "slugs": {u["slugs"]!r},')
        lines.append(f'        "aliases": {u["aliases"]!r},')
        lines.append(f'        "yokatlas_id": {u["yokatlas_id"]},')
        lines.append("    },")
    lines += [
        "]",
        "",
        "",
        "def find_university(key):",
        "    for u in UNIVERSITIES:",
        '        if u["key"] == key:',
        "            return u",
        "    return None",
        "",
    ]
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "config", "universities.py")
    with open(path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--write", action="store_true")
    args = p.parse_args()

    unis = build()
    print(f"[+] {len(unis)} üniversite üretildi")
    for u in unis[:5]:
        print(f"    {u['key']:>10}  {u['name']}  ({u['city']})")
    if args.write:
        write_config(unis)
        print("    -> scripts/config/universities.py yazıldı")
    else:
        print("(Dosya yazılmadı. Yazmak için: --write)")


if __name__ == "__main__":
    main()