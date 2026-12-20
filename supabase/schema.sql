-- ============================================================
-- Faz 1: Müfredat & Konu Takibi için Supabase Şeması
-- Çalıştırma: Supabase paneli → SQL Editor → Yeni Sorgu → Aşağıdaki SQL'i yapıştır
-- ============================================================

-- 1) classes tablosuna sınıf düzeyi (9-12) kolonu ekle
ALTER TABLE classes ADD COLUMN IF NOT EXISTS grade smallint;
COMMENT ON COLUMN classes.grade IS 'Sınıf düzeyi: 9, 10, 11 veya 12';

-- 2) Sınıfın konu ilerlemesi tablosu
CREATE TABLE IF NOT EXISTS class_topic_progress (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id    uuid NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  subject     text NOT NULL,            -- Örn: 'Matematik'
  unit        text NOT NULL,            -- Örn: 'Sayılar'
  topic       text NOT NULL,            -- Örn: 'Gerçek Sayıların Üslü Gösterimi'
  status      text NOT NULL DEFAULT 'not_started'
            CHECK (status IN ('not_started', 'in_progress', 'done', 'missing')),
  notes       text,
  updated_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (class_id, subject, unit, topic)
);

COMMENT ON TABLE class_topic_progress IS 'Her sınıf için müfredat konularının işlenme durumu';
COMMENT ON COLUMN class_topic_progress.status IS 'not_started: İşlenmedi, in_progress: İşleniyor, done: Bitti, missing: Eksik (programdışı kaldı)';

-- Güncelleme zamanı tetikleyicisi
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_set_updated_at ON class_topic_progress;
CREATE TRIGGER trg_set_updated_at
  BEFORE UPDATE ON class_topic_progress
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 3) RLS etkinleştir
ALTER TABLE class_topic_progress ENABLE ROW LEVEL SECURITY;

-- Öğretmen kendi sınıfının konu durumlarını okuyup yazabilir
CREATE POLICY "Öğretmen kendi sınıfının konu durumlarını okur"
  ON class_topic_progress FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM classes c
      WHERE c.id = class_topic_progress.class_id
        AND c.teacher_id = auth.uid()
    )
  );

CREATE POLICY "Öğretmen kendi sınıfına konu durumu ekler"
  ON class_topic_progress FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM classes c
      WHERE c.id = class_topic_progress.class_id
        AND c.teacher_id = auth.uid()
    )
  );

CREATE POLICY "Öğretmen kendi sınıfının konu durumlarını günceller"
  ON class_topic_progress FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM classes c
      WHERE c.id = class_topic_progress.class_id
        AND c.teacher_id = auth.uid()
    )
  );

CREATE POLICY "Öğretmen kendi sınıfının konu durumlarını siler"
  ON class_topic_progress FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM classes c
      WHERE c.id = class_topic_progress.class_id
        AND c.teacher_id = auth.uid()
    )
  );

-- 4) Mevcut sınıflar için örnek grade ataması (opsiyonel, istediğin sınıfa göre güncelle)
-- UPDATE classes SET grade = 11 WHERE name ILIKE '%11%';
-- UPDATE classes SET grade = 12 WHERE name ILIKE '%12%';
