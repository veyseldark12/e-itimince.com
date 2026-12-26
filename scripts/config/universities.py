"""Sitedeki üniversite anahtarlarını (src/data/uniDatabase key'leri) kaynak
sitelerdeki slug/isimlerle eşler.

Yeni üniversite eklerken SADECE burayı güncelle:
  key   : sitе verisindeki anahtar (src/data/{key}Data.js)
  slugs : kaynak sitede (kariyer.net) denenecek URL parçaları — ilk çalışanı kullanılır
  aliases: başka kaynaklarda geçebilecek farklı yazımlar (fuzzy eşleme için)
"""

UNIVERSITIES = [
    {"key": "odtu", "name": "Orta Doğu Teknik Üniversitesi",
     "slugs": ["orta-dogu-teknik-universitesi"], "aliases": ["ODTÜ", "METU"]},
    {"key": "itu", "name": "İstanbul Teknik Üniversitesi",
     "slugs": ["istanbul-teknik-universitesi"], "aliases": ["İTÜ", "ITU"]},
    {"key": "bogazici", "name": "Boğaziçi Üniversitesi",
     "slugs": ["bogazici-universitesi"], "aliases": ["Boğazici University"]},
    {"key": "koc", "name": "Koç Üniversitesi",
     "slugs": ["koc-universitesi"], "aliases": ["Koc University"]},
    {"key": "sabanci", "name": "Sabancı Üniversitesi",
     "slugs": ["sabanci-universitesi"], "aliases": ["Sabanci University"]},
    {"key": "bilkent", "name": "İhsan Doğramacı Bilkent Üniversitesi",
     "slugs": ["ihsan-dogramaci-bilkent-universitesi", "bilkent-universitesi"],
     "aliases": ["Bilkent Üniversitesi", "Bilkent University"]},
    {"key": "hacettepe", "name": "Hacettepe Üniversitesi",
     "slugs": ["hacettepe-universitesi"], "aliases": ["Hacettepe"]},
    {"key": "marmara", "name": "Marmara Üniversitesi",
     "slugs": ["marmara-universitesi"], "aliases": ["Marmara"]},
    {"key": "ytu", "name": "Yıldız Teknik Üniversitesi",
     "slugs": ["yildiz-teknik-universitesi"], "aliases": ["YTÜ", "Yildiz Teknik"]},
    {"key": "tobb", "name": "TOBB Ekonomi ve Teknoloji Üniversitesi",
     "slugs": ["tobb-ekonomi-ve-teknoloji-universitesi"], "aliases": ["TOBB ETÜ", "TOBB"]},
]


def find_university(key):
    for u in UNIVERSITIES:
        if u["key"] == key:
            return u
    return None
