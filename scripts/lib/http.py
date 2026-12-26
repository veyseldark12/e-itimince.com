"""Kaynak sitelerden veri indirmek için ortak HTTP katmanı.

Yalnızca Python standart kütüphanesini kullanır (ek kurulum gerekmez).

Özellikler:
  - Disk önbelleği (scripts/.cache): aynı veriyi tekrar indirmez; normalize/parse
    aşamasını ağdan bağımsız çalıştırmanı sağlar.
  - Yeniden deneme (retry) + nazik bekleme: kaynak siteleri yormaz.
  - Tarayıcı benzeri User-Agent: basit bot engellerini aşar.
"""

from __future__ import annotations

import json
import time
import urllib.request
import urllib.error
from pathlib import Path

from paths import CACHE_DIR

USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
)


def cache_path(name: str, ext: str = "html") -> Path:
    return Path(CACHE_DIR) / f"{name}.{ext}"


def read_cache(name: str, ext: str = "html"):
    p = cache_path(name, ext)
    return p.read_text(encoding="utf-8") if p.exists() else None


def write_cache(name: str, content: str, ext: str = "html") -> None:
    Path(CACHE_DIR).mkdir(parents=True, exist_ok=True)
    cache_path(name, ext).write_text(content, encoding="utf-8")


def fetch_text(url, *, cache_name=None, ext="html", headers=None, retry=3,
               force=False, rate_limit_ms=800):
    """Metin (HTML/JSON) indirir. cache_name verilirse diske yazar/okur."""
    if cache_name and not force:
        cached = read_cache(cache_name, ext)
        if cached:
            return cached

    last_err = None
    for attempt in range(1, retry + 1):
        try:
            req = urllib.request.Request(url, headers={
                "User-Agent": USER_AGENT,
                "Accept": "text/html,application/json,*/*",
                "Accept-Language": "tr-TR,tr;q=0.9,en;q=0.8",
                **(headers or {}),
            })
            with urllib.request.urlopen(req, timeout=60) as resp:
                data = resp.read().decode("utf-8", "ignore")
            if cache_name:
                write_cache(cache_name, data, ext)
            time.sleep(rate_limit_ms / 1000)
            return data
        except Exception as exc:  # ağ/HTTP hatası → yeniden dene
            last_err = exc
            if attempt < retry:
                time.sleep((rate_limit_ms * attempt) / 1000)

    raise RuntimeError(f"İndirilemedi ({retry} deneme): {url} — {last_err}")


def fetch_json(url, **kwargs):
    kwargs.setdefault("ext", "json")
    return json.loads(fetch_text(url, **kwargs))
