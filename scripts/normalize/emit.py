"""Toplanan veriyi sitenin veri dosyalarına yazar.

Sitе verisi JS modülleri olarak tutulur: src/data/{key}Data.js
Bu katman, toplanan ham kayıtları sitenin beklediği JS formatına çevirir.
"""

from __future__ import annotations

import json
from pathlib import Path

from paths import DATA_DIR


def _js_scalar(value, *, as_str: bool = False) -> str:
    if value is None:
        return "null"
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, str):  # ör. "Dolmadı"
        return '"' + value.replace('"', '\\"') + '"'
    if isinstance(value, (int, float)):
        if as_str:  # skor: iki ondalıklı, Türkçe virgüllü string ("532,88")
            return '"' + f"{value:.2f}".replace(".", ",") + '"'
        if isinstance(value, float) and value.is_integer():
            return str(int(value))
        return repr(value)
    return json.dumps(value, ensure_ascii=False)


def write_university_data(key: str, entries: list, *, source_note: str) -> int:
    """src/data/{key}Data.js dosyasını yeniden üretir. Yazılan kayıt sayısını döndürür."""
    lines = [
        f"// src/data/{key}Data.js",
        "// OTOMATİK ÜRETİLDİ — DÜZENLEMEYİN.",
        f"// Kaynak: {source_note}",
        "// Yenilemek için: python scripts/run.py yok --write",
        "",
        f"export const {key}Data = [",
    ]
    for e in entries:
        lines.append(
            "  { id: %s, name: %s, type: %s, quota: %s, rank2026: %s, score2026: %s },"
            % (
                _js_scalar(e.get("id")),
                _js_scalar(e.get("name")),
                _js_scalar(e.get("type")),
                _js_scalar(e.get("quota")),
                _js_scalar(e.get("rank2026")),
                _js_scalar(e.get("score2026"), as_str=True),
            )
        )
    lines += ["];", ""]

    Path(DATA_DIR).mkdir(parents=True, exist_ok=True)
    Path(DATA_DIR, f"{key}Data.js").write_text("\n".join(lines), encoding="utf-8")
    return len(entries)


def _employment_entries(entries: list, rate_field: str) -> list:
    lines = []
    for e in entries:
        lines.append(
            "  %s: { %s: %s },"
            % (json.dumps(e["name"], ensure_ascii=False), rate_field, _js_scalar(e.get("rate")))
        )
    return lines


def write_employment_data(bachelor: list, associate: list, *, source_note: str,
                          rate_field: str = "rate2025") -> int:
    """src/data/employmentData.js dosyasını yeniden üretir. Yazılan kayıt sayısını döndürür."""
    lines = [
        "// src/data/employmentData.js",
        "// OTOMATİK ÜRETİLDİ — DÜZENLEMEYİN.",
        f"// Kaynak: {source_note}",
        "// Yenilemek için: python scripts/run.py tuik --write",
        "",
        "// Ön lisans istihdam verileri",
        "export const associateEmploymentData = {",
    ]
    lines += _employment_entries(associate, rate_field)
    lines += ["};", "", "// Lisans istihdam verileri", "export const bachelorEmploymentData = {"]
    lines += _employment_entries(bachelor, rate_field)
    lines += ["};", ""]

    Path(DATA_DIR).mkdir(parents=True, exist_ok=True)
    Path(DATA_DIR, "employmentData.js").write_text("\n".join(lines), encoding="utf-8")
    return len(bachelor) + len(associate)


def _js_key(key: str) -> str:
    """JS nesne anahtarı: 'genel' gibi sade anahtarlar tırnaksız, diğerleri tek tırnaklı."""
    if key.replace("_", "").isalnum() and key.isascii():
        return key
    return "'" + key.replace("'", "\\'") + "'"


def write_uni_tuma(by_key: dict, *, source_note: str, year: int) -> int:
    """src/data/uniTuma.js dosyasını yeniden üretir (site anahtarı -> TÜMA sıraları)."""
    lines = [
        "// src/data/uniTuma.js",
        "// OTOMATİK ÜRETİLDİ — DÜZENLEMEYİN.",
        f"// Kaynak: {source_note}",
        "// Yenilemek için: python scripts/run.py tuma --write",
        "",
        "export const uniTuma = {",
    ]
    for key, entry in by_key.items():
        lines.append(f"  {_js_key(key)}: {{")
        for k, v in entry.items():
            lines.append(f"    {_js_key(k)}: {_js_scalar(v)},")
        lines.append("  },")
    lines += ["};", ""]

    Path(DATA_DIR).mkdir(parents=True, exist_ok=True)
    Path(DATA_DIR, "uniTuma.js").write_text("\n".join(lines), encoding="utf-8")
    return len(by_key)

def write_uni_database(universities: list, *, source_note: str) -> int:
    """src/data/uniDatabase.js dosyasını tüm üniversiteler için yeniden üretir.

    Mevcut 10 üniversitenin tasarım alanları (desc/color/icon/logo/image/qs/tuma)
    korunur; yeni üniversiteler için placeholder konur ve bölüm verisi
    `{key}Data.js` dosyasından import edilir.
    """
    PRESERVED = {
        "koc", "tobb", "bogazici", "itu", "odtu",
        "bilkent", "hacettepe", "marmara", "sabanci", "ytu",
    }

    imports = []
    for u in universities:
        key = u["key"]
        imports.append(f"import {{ {key}Data }} from './{key}Data';")

    lines = [
        "// src/data/uniDatabase.js",
        "// OTOMATİK ÜRETİLDİ — DÜZENLEMEYİN.",
        f"// Kaynak: {source_note}",
        "// Yenilemek için: python scripts/run.py db --write",
        "",
        *imports,
        "",
        "export const uniDatabase = {",
    ]

    for u in universities:
        key = u["key"]
        lines.append(f"  {_js_key(key)}: {{")
        lines.append(f"    key: {_js_scalar(key)},")
        lines.append(f"    name: {_js_scalar(u['name'])},")
        lines.append(f"    type: {_js_scalar(u['type'])},")
        lines.append(f"    city: {_js_scalar(u['city'])},")
        if key in PRESERVED:
            # Mevcut 10 üniversitenin tasarım alanları elle korunur
            lines.append("    // tasarım alanları korunur (desc/color/icon/logo/image/qs/tuma)")
        else:
            lines.append("    lang: '',")
            lines.append("    desc: '',")
            lines.append("    color: '#888',")
            lines.append("    icon: null,")
            lines.append("    logo: '',")
            lines.append("    established: null,")
            lines.append("    internationalStudents: null,")
            lines.append("    totalStudents: null,")
            lines.append("    erasmus: false,")
            lines.append("    image: '',")
            lines.append("    qs: null,")
            lines.append("    qsDetails: {},")
            lines.append("    tuma: null,")
        lines.append(f"    departments: {key}Data,")
        lines.append("  },")

    lines += ["};", ""]

    Path(DATA_DIR).mkdir(parents=True, exist_ok=True)
    Path(DATA_DIR, "uniDatabase.js").write_text("\n".join(lines), encoding="utf-8")
    return len(universities)