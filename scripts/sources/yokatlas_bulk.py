"""KAYNAK: Toplu YÖK Atlas JSON (data/raw/yokatlas.json).

Tüm üniversitelerin bölüm/program listesini tek dosyadan okur.
Bu kaynakta taban puan / başarı sırası YOKTUR; sadece:
    program_code, type, university_id, university, program,
    program_group, city, faculty

Çıktı (university_id'ye göre gruplanmış dict):
    {
      173499: {
        "university": "ABDULLAH GÜL ÜNİVERSİTESİ (KAYSERİ)",
        "city": "KAYSERİ",
        "programs": [
          {"name": "Bilgisayar Mühendisliği (İngilizce)", "type": "lisans",
           "faculty": "MÜHENDİSLİK FAKÜLTESİ"},
          ...
        ]
      },
      ...
    }
"""

from __future__ import annotations

import json
from pathlib import Path

from paths import ROOT_DIR

_BULK_PATH = Path(ROOT_DIR, "data", "raw", "yokatlas.json")


def fetch_yokatlas_bulk(*, force: bool = False) -> dict:
    """data/raw/yokatlas.json dosyasını okur, university_id'ye göre gruplar."""
    path = Path(_BULK_PATH)
    if not path.exists():
        raise FileNotFoundError(
            f"Toplu YÖK Atlas dosyası bulunamadı: {path}\n"
            "Dosyayı data/raw/yokatlas.json olarak indirin."
        )

    raw = json.loads(path.read_text(encoding="utf-8"))
    grouped: dict = {}

    for row in raw:
        uid = row.get("university_id")
        if uid is None:
            continue
        entry = grouped.setdefault(uid, {
            "university": row.get("university", ""),
            "city": row.get("city", ""),
            "programs": [],
        })
        entry["programs"].append({
            "name": row.get("program", ""),
            "type": row.get("type", ""),
            "faculty": row.get("faculty", ""),
        })

    return grouped