"""KAYNAK: hangibolum.org — TÜİK "Yükseköğretim İstihdam Göstergeleri".

Resmî TÜİK arayüzü zorlu olduğu için veri, TÜİK göstergelerini temiz bir tabloya
döken hangibolum.org'dan çekilir. Sayfa sunucu tarafında render edilir; her bölüm
bir satırdır:

    <tr data-ara="Tıp">
      <td><a href="/istihdam/tip">Tıp</a><div class="u">Sağlık ve refah</div></td>
      <td class="n" data-v="95.5">%95,5</td>    <- istihdam oranı
      <td class="n" data-v="3.9">3,9 ay</td>     <- ilk iş bulma süresi
      <td data-v="4.994">Çok yüksek</td>         <- kazanç grubu
    </tr>

Çıktı (ham):
    { "bachelor": [{name, rate}], "associate": [{name, rate}] }
    rate: istihdam yüzdesi (ondalık noktalı float, ör. 95.5)
"""

from __future__ import annotations

import re
from html import unescape

from lib.http import fetch_text

SOURCES = [
    {"key": "bachelor", "cache_name": "tuik-istihdam-lisans", "url": "https://hangibolum.org/istihdam"},
    {"key": "associate", "cache_name": "tuik-istihdam-onlisans", "url": "https://hangibolum.org/istihdam/onlisans"},
]

# TÜİK tablosunda karşılığı olmayan yeni bölümler için yakın eşleme (site uyumu).
# (hedef bölüm adı, kaynaktaki eşleşecek bölüm adı)
MANUAL_ALIASES = [
    ("Elektrik Elektronik Mühendisliği", "Elektrik-elektronik mühendisliği"),
    ("Yapay Zeka Mühendisliği", "Bilgisayar mühendisliği"),
    ("Yapay Zeka ve Veri Mühendisliği", "Bilgisayar mühendisliği"),
    ("Siber Güvenlik Mühendisliği", "Bilgisayar mühendisliği"),
    ("Veri Bilimi ve Analitiği", "İstatistik"),
    ("Fen Bilgisi Öğretmenliği", "Fen bilgisi öğretmenliği"),
    ("İngilizce Öğretmenliği", "İngilizce öğretmenliği"),
    ("Çeviribilimi", "Mütercim ve tercümanlık"),
    ("Dil ve Konuşma Terapisi", "Dil ve konuşma terapisi"),
]

_ROW_RE = re.compile(r'<tr data-ara="([^"]*)">(.*?)</tr>', re.S)
_RATE_RE = re.compile(r'<td class="n" data-v="([0-9]+(?:\.[0-9]+)?)"')


def _norm(text: str) -> str:
    """Türkçe'ye duyarlı, aksan-bağımsız anahtar (JS normalizeText ile aynı mantık)."""
    return (
        text.replace("İ", "i").replace("I", "ı").replace("Ş", "ş").replace("Ç", "ç")
        .replace("Ğ", "ğ").replace("Ü", "ü").replace("Ö", "ö").lower()
    )


def _parse(html: str) -> list:
    out, seen = [], set()
    for m in _ROW_RE.finditer(html):
        name = unescape(m.group(1)).strip()
        if not name or name in seen:
            continue
        rate_m = _RATE_RE.search(m.group(2))  # ilk "data-v" = istihdam oranı
        if not rate_m:
            continue
        seen.add(name)
        out.append({"name": name, "rate": float(rate_m.group(1))})
    return out


def fetch_tuik_istihdam(*, force: bool = False) -> dict:
    result = {}
    for src in SOURCES:
        html = fetch_text(src["url"], cache_name=src["cache_name"], force=force)
        result[src["key"]] = _parse(html)

    # Elle tanımlı alias'ları (yakın eşleme) lisans listesine ekle
    by_norm = {_norm(e["name"]): e["rate"] for e in result["bachelor"]}
    existing = {_norm(e["name"]) for e in result["bachelor"]}
    for alias, source_name in MANUAL_ALIASES:
        key = _norm(alias)
        if key in existing:
            continue
        rate = by_norm.get(_norm(source_name))
        if rate is not None:
            result["bachelor"].append({"name": alias, "rate": rate})
    return result
