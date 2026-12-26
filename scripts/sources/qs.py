"""KAYNAK: QS World University Rankings (alternatif yayıncı siteler).

Hedef veri: src/data/uniDatabase.js içindeki `qs` (genel sıra) ve `qsDetails`
(alan bazlı sıralar; ör. 'Mühendislik ve Teknoloji': 243).

DURUM: İskelet. Resmî QS sitesi yerine sıralamayı yayınlayan alternatif kaynak
belirlenip parse eklenecek.
"""

from __future__ import annotations


def fetch_qs(*, force: bool = False):
    raise NotImplementedError(
        "QS sıralaması kaynağı henüz uygulanmadı. Alternatif kaynak belirlenip parse eklenecek."
    )
