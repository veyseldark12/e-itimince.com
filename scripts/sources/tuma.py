"""KAYNAK: uniar.net — TÜMA (Türkiye Üniversite Memnuniyet Araştırması) sıralaması.

Resmî TÜMA arayüzü / uniar.net sayfası JavaScript ile yüklendiği için HTML'de veri
yoktur. ÜniAR'ın ön yüzü, verisini herkese açık bir Supabase (PostgREST) backend'inden
çeker. Bu modül o REST API'yi doğrudan kullanır:

    GET {SUPABASE}/rest/v1/universities        -> id <-> slug/name eşlemesi
    GET {SUPABASE}/rest/v1/university_scores    -> product=tuma      (genel sıra)
                                                    product=alan-tuma (alan bazlı sıra)

Not: Aşağıdaki anahtar Supabase 'anon' (public) anahtarıdır; uniar.net'in tarayıcı
paketinde açıkça yer alır, gizli değildir.

Çıktı (site anahtarına göre):
    {
      "koc": {"genel": 10, "Mühendislik": 7, "İşletme ve Ekonomi": 1, ...},
      "itu": {"genel": 4, ...},
      ...
    }
"""

from __future__ import annotations

from lib.http import fetch_json

SUPABASE_URL = "https://iqkhxqbajmgtcjdirbjp.supabase.co"
SUPABASE_ANON_KEY = (
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9."
    "eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imlxa2h4cWJham1ndGNqZGlyYmpwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODMyNzI4NDEsImV4cCI6MjA5ODg0ODg0MX0."
    "xS2YnnDnGe2fhaImLcaBTK979EXxRVJqpPMtBwasvHE"
)

TUMA_YEAR = 2026

# site anahtarı -> uniar.net üniversite slug'ı
SITE_TO_UNIAR_SLUG = {
    "koc": "koc",
    "tobb": "tobb-etu",
    "bogazici": "bogazici",
    "itu": "itu",
    "odtu": "odtu",
    "bilkent": "bilkent",
    "hacettepe": "hacettepe",
    "marmara": "marmara",
    "sabanci": "sabanci",
    "ytu": "yildiz-teknik",
}

# uniar alan slug'ı -> sitedeki TÜMA alan etiketi (rankHelpers.tumaMappings ile aynı)
FIELD_LABELS = {
    "muhendislik": "Mühendislik",
    "tip-saglik": "Tıp ve Sağlık Bilimleri",
    "hukuk": "Hukuk",
    "isletme-ekonomi": "İşletme ve Ekonomi",
    "psikoloji": "Psikoloji",
    "egitim": "Eğitim Bilimleri",
    "sanat-mimarlik": "Sanat, Mimarlık, Tasarım",
    "sosyal": "Sosyal Bilimler",
    "fen-yasam": "Fen ve Yaşam Bilimleri",
}


def _sb_get(path: str, cache_name: str, *, force: bool) -> list:
    """Supabase REST endpoint'inden JSON okur (disk önbellekli)."""
    url = f"{SUPABASE_URL}/rest/v1/{path}"
    headers = {"apikey": SUPABASE_ANON_KEY, "Authorization": f"Bearer {SUPABASE_ANON_KEY}"}
    return fetch_json(url, cache_name=cache_name, headers=headers, force=force)


def fetch_tuma(*, force: bool = False) -> dict:
    """TÜMA genel + alan bazlı sıralamayı site anahtarlarına göre döndürür."""
    universities = _sb_get("universities?select=id,slug", f"uniar-universities", force=force)
    id_by_slug = {u["slug"]: u["id"] for u in universities}

    general = _sb_get(
        f"university_scores?select=university_id,rank&product=eq.tuma&year=eq.{TUMA_YEAR}",
        f"uniar-tuma-{TUMA_YEAR}", force=force,
    )
    fields = _sb_get(
        f"university_scores?select=university_id,field,rank&product=eq.alan-tuma&year=eq.{TUMA_YEAR}",
        f"uniar-alan-tuma-{TUMA_YEAR}", force=force,
    )

    rank_by_id = {r["university_id"]: r["rank"] for r in general}
    fields_by_id: dict = {}
    for r in fields:
        fields_by_id.setdefault(r["university_id"], {})[r["field"]] = r["rank"]

    result: dict = {}
    for site_key, slug in SITE_TO_UNIAR_SLUG.items():
        uid = id_by_slug.get(slug)
        if uid is None:
            continue
        entry: dict = {}
        genel = rank_by_id.get(uid)
        if genel:
            entry["genel"] = genel
        for field_slug, label in FIELD_LABELS.items():
            rank = fields_by_id.get(uid, {}).get(field_slug)
            if rank:
                entry[label] = rank
        if entry:
            result[site_key] = entry
    return result
