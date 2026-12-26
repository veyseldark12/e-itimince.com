"""Küçük HTML yardımcıları (regex tabanlı, bağımlılıksız).

Kaynak sayfalar Nuxt/Vue ile üretildiği için tablo yapısı düzenli; ağır bir
HTML parser'a gerek kalmadan güvenle ayıklanabiliyor.
"""

from __future__ import annotations

import re
from html import unescape

_TAG_RE = re.compile(r"<[^>]+>")


def text_of(fragment: str) -> str:
    """HTML parçasından düz metin çıkarır (etiketleri siler, boşlukları sadeleştirir)."""
    if not fragment:
        return ""
    return re.sub(r"\s+", " ", unescape(_TAG_RE.sub("", fragment))).strip()


def find_table(html: str, anchor_text: str):
    """`anchor_text` (ör. 'Başarı Sırası') geçen <table> ... </table> bloğunu döndürür."""
    i = html.find(anchor_text)
    if i < 0:
        return None
    start = html.rfind("<table", 0, i)
    end = html.find("</table>", i)
    if start < 0 or end < 0:
        return None
    return html[start:end + len("</table>")]


def rows(table_html: str):
    """Tablodaki <tr> ... </tr> bloklarını döndürür (yalnızca tbody kısmı)."""
    body = table_html
    j = table_html.find("<tbody")
    if j >= 0:
        body = table_html[j:]
    return re.findall(r"<tr\b[^>]*>(.*?)</tr>", body, re.S)


def cells(row_html: str):
    """Satırdaki <td> ... </td> hücrelerini döndürür."""
    return re.findall(r"<td\b[^>]*>(.*?)</td>", row_html, re.S)


def spans(cell_html: str):
    """Hücre içindeki <span> metinlerini sırayla döndürür."""
    return [text_of(s) for s in re.findall(r"<span\b[^>]*>(.*?)</span>", cell_html, re.S)]


def anchors(cell_html: str):
    """Hücre içindeki <a> metinlerini sırayla döndürür."""
    return [text_of(a) for a in re.findall(r"<a\b[^>]*>(.*?)</a>", cell_html, re.S)]
