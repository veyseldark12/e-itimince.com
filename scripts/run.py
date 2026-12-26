"""Veri otomasyonu CLI.

Kullanım:
    python scripts/run.py yok                 # YÖK bölüm verilerini çek + rapor (dosya yazmaz)
    python scripts/run.py yok --write         # src/data/*.js dosyalarına yaz
    python scripts/run.py yok --uni odtu      # yalnızca bir üniversite
    python scripts/run.py yok --force         # önbelleği yok say, yeniden indir

Diğer kaynaklar (tuma / qs / tuik) mimariye hazır; parse mantığı eklendikçe
yukarıdaki komutlarla çalışacak.
"""

from __future__ import annotations

import argparse
import os
import sys
from normalize.emit import write_university_data, write_employment_data, write_uni_tuma, write_uni_database
from sources.yokatlas_bulk import fetch_yokatlas_bulk
# scripts/ klasörünü import yoluna ekle (paths, config, lib, sources ...)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from config.universities import UNIVERSITIES
from sources.yok_bolum import fetch_yok_bolum
from sources.tuik_istihdam import fetch_tuik_istihdam
from sources.tuma import fetch_tuma, TUMA_YEAR
from normalize.emit import write_university_data, write_employment_data, write_uni_tuma


def cmd_yok(args) -> int:
    unis = UNIVERSITIES if not args.uni else [u for u in UNIVERSITIES if u["key"] == args.uni]
    if not unis:
        print(f"[!] Bilinmeyen üniversite anahtarı: {args.uni}")
        return 1

    total = 0
    for u in unis:
        rows, used_slug = None, None
        for slug in u["slugs"]:
            try:
                rows = fetch_yok_bolum(slug, force=args.force, cache_prefix=f"{u['key']}")
                if rows:
                    used_slug = slug
                    break
            except Exception as exc:  # noqa: BLE001
                print(f"    (slug denemesi başarısız: {slug} -> {exc})")

        if not rows:
            print(f"[!] {u['key']}: bölüm verisi bulunamadı (slug'ları kontrol et)")
            continue

        for i, r in enumerate(rows, 1):
            r["id"] = i

        print(f"[+] {u['key']}: {len(rows)} bölüm  (kaynak slug: {used_slug})")
        if args.write:
            n = write_university_data(u["key"], rows, source_note="miletakademi.net (ÖSYM/YÖK Atlas verisi)")
            print(f"    -> src/data/{u['key']}Data.js yazıldı ({n} kayıt)")
        total += len(rows)

    print(f"\nToplam: {total} bölüm")
    if not args.write:
        print("(Dosya yazılmadı. Yazmak için: --write)")
    return 0


def cmd_stub(name: str) -> int:
    print(f"[i] '{name}' kaynağı mimariye hazır; parse mantığı henüz eklenmedi.")
    return 0


def cmd_tuik(args) -> int:
    data = fetch_tuik_istihdam(force=args.force)
    bachelor = data.get("bachelor", [])
    associate = data.get("associate", [])
    print(f"[+] TÜİK istihdam: lisans {len(bachelor)} bölüm, ön lisans {len(associate)} bölüm")
    if args.write:
        n = write_employment_data(
            bachelor, associate,
            source_note="hangibolum.org (TÜİK yükseköğretim istihdam göstergeleri)",
        )
        print(f"    -> src/data/employmentData.js yazıldı ({n} kayıt)")
    else:
        print("(Dosya yazılmadı. Yazmak için: --write)")
    return 0


def cmd_tuma(args) -> int:
    data = fetch_tuma(force=args.force)
    print(f"[+] TÜMA memnuniyet ({TUMA_YEAR}): {len(data)} üniversite")
    for key in sorted(data):
        entry = data[key]
        print(f"    {key:>10}: genel #{entry.get('genel', '-')}  ({len(entry) - 1} alan)")
    if args.write:
        n = write_uni_tuma(
            data, source_note=f"uniar.net (TÜMA {TUMA_YEAR} — Türkiye Üniversite Memnuniyet Araştırması)",
            year=TUMA_YEAR,
        )
        print(f"    -> src/data/uniTuma.js yazıldı ({n} üniversite)")
    else:
        print("(Dosya yazılmadı. Yazmak için: --write)")
    return 0
def cmd_db(args) -> int:
    grouped = fetch_yokatlas_bulk(force=args.force)
    unis = []
    for uid, entry in sorted(grouped.items(), key=lambda kv: kv[1]["university"]):
        name = entry["university"].strip()
        key = name.upper().split("(")[0].strip().lower().replace(" ", "-")[:12]
        unis.append({
            "key": key,
            "name": name,
            "city": entry["city"],
            "type": "Vakıf" if "VAKIF" in name.upper() else "Devlet",
            "programs": entry["programs"],
        })

    print(f"[+] {len(unis)} üniversite, toplam {sum(len(u['programs']) for u in unis)} bölüm")

    if args.write:
        for u in unis:
            entries = []
            for i, p in enumerate(u["programs"], 1):
                entries.append({
                    "id": i,
                    "name": p["name"],
                    "type": p["type"][:3].upper() if p["type"] else None,
                    "quota": None,
                    "rank2026": "Dolmadı",
                    "score2026": "Dolmadı",
                })
            write_university_data(u["key"], entries, source_note="yokatlas.json (YÖK Atlas toplu)")
        n = write_uni_database(unis, source_note="yokatlas.json (YÖK Atlas toplu)")
        print(f"    -> src/data/uniDatabase.js yazıldı ({n} üniversite)")
    else:
        print("(Dosya yazılmadı. Yazmak için: --write)")
    return 0


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description="Eğitimince veri otomasyonu")
    sub = parser.add_subparsers(dest="command", required=True)

    p_yok = sub.add_parser("yok", help="YÖK bölüm verileri (miletakademi.net)")
    p_yok.add_argument("--uni", help="yalnızca bu anahtarı işle (ör. odtu)")
    p_yok.add_argument("--write", action="store_true", help="src/data/*.js dosyalarına yaz")
    p_yok.add_argument("--force", action="store_true", help="önbelleği yok say, yeniden indir")
    p_yok.set_defaults(func=cmd_yok)

    p_tuik = sub.add_parser("tuik", help="TÜİK istihdam verileri (hangibolum.org)")
    p_tuik.add_argument("--write", action="store_true", help="src/data/employmentData.js dosyasına yaz")
    p_tuik.add_argument("--force", action="store_true", help="önbelleği yok say, yeniden indir")
    p_tuik.set_defaults(func=cmd_tuik)

    p_tuma = sub.add_parser("tuma", help="TÜMA memnuniyet sıralaması (uniar.net)")
    p_tuma.add_argument("--write", action="store_true", help="src/data/uniTuma.js dosyasına yaz")
    p_tuma.add_argument("--force", action="store_true", help="önbelleği yok say, yeniden indir")
    p_tuma.set_defaults(func=cmd_tuma)

    for name in ("qs",):
        sp = sub.add_parser(name, help=f"{name} verisi (henüz uygulanmadı)")
        sp.add_argument("--force", action="store_true")
        sp.set_defaults(func=lambda _a, _n=name: cmd_stub(_n))
    p_db = sub.add_parser("db", help="Tüm üniversiteleri toplu JSON'dan üret")
    p_db.add_argument("--write", action="store_true")
    p_db.add_argument("--force", action="store_true")
    p_db.set_defaults(func=cmd_db)
    args = parser.parse_args(argv)
    return args.func(args)


if __name__ == "__main__":
    raise SystemExit(main())
