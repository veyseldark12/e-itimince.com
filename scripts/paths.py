"""Ortak yol tanımları (script dizini, repo kökü, önbellek ve veri klasörleri).

Bu modül her yerden `import paths` ile kullanılır; bu yüzden scripts/ klasörü
sys.path'e eklenmiş olmalıdır (run.py bunu otomatik yapar).
"""

from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPTS_DIR.parent

# Kaynaklardan indirilen ham HTML/JSON burada tutulur (.gitignore'da hariç)
CACHE_DIR = SCRIPTS_DIR / ".cache"

# Sitе verisinin üretildiği klasör: src/data/{key}Data.js
DATA_DIR = REPO_ROOT / "src" / "data"
