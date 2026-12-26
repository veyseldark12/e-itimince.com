"""KAYNAK: miletakademi.net — YÖK Atlas tabanlı üniversite/bölüm verileri.

YÖK Atlas'ın resmi sitesi yapısal olarak zorlu, kariyer.net ise bot doğrulaması
(basılı tut) çıkardığı için veri, ÖSYM/YÖK Atlas kılavuzlarından derlenen ve
kazımaya açık olan miletakademi.net'ten çekilir.

URL yapısı:
    https://miletakademi.net/{slug}-taban-puanlari
Tüm lisans programları tek sayfada gelir (sayfalama yok).

Her program bir <tr class="siralama"> satırıdır. Satırdaki elemanlar veriyi
`data-*` / özel niteliklerde tutar:
    bolum-adi              → program adı      (ör. "Bilgisayar Mühendisliği (İngilizce)")
    puan-turu              → SAY / EA / SÖZ / DİL
    kontenjan              → "150 + 4"  (ilk sayı = asıl kontenjan)
    son-kisi-puani         → taban puan     (ör. "539,79")
    basari_puani_year_2026 → başarı sırası  (ör. "1.205")
    sehir / fakulte        → şehir (KKTC dahil) / fakülte

Çıktı (ham) — her bölüm için:
    { name, type, quota, rank2026, score2026 }

Program dolmadıysa kaynak puan/sıra vermez; ikisi de sitenin beklediği
"Dolmadı" metnine normalize edilir.
"""

from __future__ import annotations

import re
from html import unescape

from lib.http import fetch_text

BASE = "https://miletakademi.net/{slug}-taban-puanlari"

_TARGET_YEAR = "2026"  # sitenin veri modeli: rank2026 / score2026 (en güncel YKS yılı)
_RANK_ATTR = f"basari_puani_year_{_TARGET_YEAR}"
_DOLMADI = "Dolmadı"

_ROW_RE = re.compile(r'<tr class="siralama".*?</tr>', re.S)
_QUOTA_RE = re.compile(r"\d+")


def _to_int(text):
    """Başarı sırası: Türkçe binlik ayracı ('.') silinir.
    '1.205' -> 1205 ; '252.139' -> 252139 ; boş/'Dolmadı' -> None."""
    if not text:
        return None
    digits = re.sub(r"[^\d]", "", text)
    return int(digits) if digits else None


def _to_float(text):
    """Taban puan: ondalık ayracı ',' -> '.' ; binlik ayracı '.' silinir.
    '539,79' -> 539.79 ; '1.234,56' -> 1234.56 ; boş -> None."""
    if not text:
        return None
    t = text.strip()
    if t in ("-", "—", "Dolmadı", ""):
        return None
    try:
        return float(t.replace(".", "").replace(",", "."))
    except ValueError:
        return None


def _to_quota(text):
    """Kontenjan: '+' öncesindeki asıl sayı alınır.
    '150 + 4' -> 150 ; '60' -> 60 ; boş -> None."""
    if not text:
        return None
    m = _QUOTA_RE.search(text)
    return int(m.group(0)) if m else None


def _attr(fragment: str, name: str):
    m = re.search(rf'{name}="([^"]*)"', fragment)
    return unescape(m.group(1)) if m else None


def _parse(html: str):
    out = []
    for row in _ROW_RE.findall(html):
        name = _attr(row, "bolum-adi")
        if not name:
            continue

        score = _to_float(_attr(row, "son-kisi-puani"))
        rank = _to_int(_attr(row, _RANK_ATTR))

        # Dolmayan program: kaynak puan/sıra vermez → "Dolmadı"
        if score is None:
            score, rank = _DOLMADI, _DOLMADI
        elif rank is None or rank == 0:
            rank = _DOLMADI

        out.append({
            "name": name,
            "type": _attr(row, "puan-turu"),
            "quota": _to_quota(_attr(row, "kontenjan")),
            "rank2026": rank,
            "score2026": score,
        })
    return out


def fetch_yok_bolum(slug: str, *, force: bool = False, cache_prefix: str = None):
    """Bir üniversitenin tüm bölümlerini döndürür (tek sayfa)."""
    prefix = cache_prefix or slug
    html = fetch_text(BASE.format(slug=slug), cache_name=f"mileta-{prefix}", force=force)

    rows, seen = [], set()
    for r in _parse(html):
        if r["name"] in seen:  # aynı bölüm tekrar ederse bir kez al
            continue
        seen.add(r["name"])
        rows.append(r)
    return rows
