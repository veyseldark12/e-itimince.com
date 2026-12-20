// src/views/CurriculumView.jsx
// Öğretmen paneli: sınıfın müfredat konularını işaretleme ve takip etme ekranı.

import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../lib/supabaseClient';
import { CURRICULUM, SUBJECTS_BY_GRADE, TOPIC_STATUS } from '../data/curriculum';
import { PageHeader } from '../components/PageHeader';
import { FaBook, FaCheckCircle, FaBan, FaSpinner } from 'react-icons/fa';

const STATUS_ORDER = ['not_started', 'in_progress', 'done', 'missing'];

// Bir konu için durum değiştirme butonu
function TopicRow({ topic, status, onChange }) {
  const current = TOPIC_STATUS[status];
  return (
    <div className="topic-row" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0', borderBottom: '1px solid var(--border, #e5e7eb)' }}>
      <span style={{ flex: 1, fontSize: 14 }}>{topic}</span>
      <div style={{ display: 'flex', gap: 4 }}>
        {STATUS_ORDER.map((s) => {
          const info = TOPIC_STATUS[s];
          const active = s === status;
          return (
            <button
              key={s}
              title={info.label}
              onClick={() => onChange(s)}
              style={{
                padding: '4px 8px',
                borderRadius: 6,
                border: active ? `2px solid ${info.color}` : '1px solid var(--border, #d1d5db)',
                background: active ? info.color : 'transparent',
                color: active ? '#fff' : 'var(--text, #111)',
                fontSize: 12,
                cursor: 'pointer',
              }}
            >
              {info.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function CurriculumView({ userRole }) {
  const [classes, setClasses] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState(null);
  const [progress, setProgress] = useState({}); // key: subject|unit|topic -> status
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(null);
  const [message, setMessage] = useState('');

  // Öğretmenin sınıflarını çek
  useEffect(() => {
    if (userRole !== 'teacher') return;
    (async () => {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); return; }
      const { data, error } = await supabase
        .from('classes')
        .select('*')
        .eq('teacher_id', user.id);
      if (error) console.error('Sınıflar çekilemedi:', error.message);
      else setClasses(data || []);
      setLoading(false);
    })();
  }, [userRole]);

  // Sınıf seçilince kayıtlı konu durumlarını çek
  useEffect(() => {
    if (!selectedClassId) return;
    (async () => {
      const { data, error } = await supabase
        .from('class_topic_progress')
        .select('subject, unit, topic, status')
        .eq('class_id', selectedClassId);
      if (error) {
        console.error('Konu ilerlemesi çekilemedi:', error.message);
        return;
      }
      const map = {};
      (data || []).forEach((r) => {
        map[`${r.subject}|${r.unit}|${r.topic}`] = r.status;
      });
      setProgress(map);
    })();
  }, [selectedClassId]);

  const selectedClass = classes.find((c) => c.id === selectedClassId);
  const grade = selectedClass?.grade;
  const subjects = grade ? SUBJECTS_BY_GRADE[grade] : [];

  // Tek bir konunun durumunu güncelle (Supabase'e upsert)
  const handleStatusChange = async (subject, unit, topic, status) => {
    const key = `${subject}|${unit}|${topic}`;
    const prev = progress[key] || 'not_started';

    // Optimistik güncelleme
    setProgress((p) => ({ ...p, [key]: status }));
    setSaving(key);

    const { error } = await supabase
      .from('class_topic_progress')
      .upsert(
        { class_id: selectedClassId, subject, unit, topic, status },
        { onConflict: 'class_id,subject,unit,topic' }
      );

    if (error) {
      console.error('Konu durumu kaydedilemedi:', error.message);
      setProgress((p) => ({ ...p, [key]: prev })); // geri al
      setMessage('Kaydedilemedi: ' + error.message);
    }
    setSaving(null);
  };

  // İstatistik: seçilen sınıfın tamamlanma oranı
  const stats = useMemo(() => {
    if (!grade) return null;
    let total = 0, done = 0, missing = 0, inProgress = 0;
    subjects.forEach((subj) => {
      (CURRICULUM[grade][subj] || []).forEach((u) => {
        u.topics.forEach((t) => {
          total += 1;
          const st = progress[`${subj}|${u.unit}|${t}`] || 'not_started';
          if (st === 'done') done += 1;
          else if (st === 'missing') missing += 1;
          else if (st === 'in_progress') inProgress += 1;
        });
      });
    });
    const pct = total ? Math.round((done / total) * 100) : 0;
    return { total, done, missing, inProgress, pct };
  }, [grade, subjects, progress]);

  if (userRole !== 'teacher') {
    return (
      <div className="empty-state">
        <div className="empty-icon"><FaBan /></div>
        <h3 className="empty-title">Erişim Engellendi</h3>
        <p className="text-muted">Bu sayfayı yalnızca öğretmen hesapları görüntüleyebilir.</p>
      </div>
    );
  }

  return (
    <div className="animate-up">
      <PageHeader
        icon={FaBook}
        kicker="Müfredat"
        title="Müfredat Takibi"
        desc="Sınıfınızın MEB müfredatına göre konu işleme durumunu işaretleyin ve takip edin."
      />

      {message && (
        <div className="note" style={{ color: 'var(--danger)', marginBottom: 16 }}>
          {message}
        </div>
      )}

      {/* Sınıf seçici */}
      <div className="panel" style={{ marginBottom: 24 }}>
        <div className="field">
          <label className="field-label">Sınıf Seçin</label>
          <select
            value={selectedClassId || ''}
            onChange={(e) => setSelectedClassId(e.target.value || null)}
          >
            <option value="">-- Sınıf seçin --</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.grade ? `${c.grade}. sınıf` : 'sınıf belirsiz'})
              </option>
            ))}
          </select>
        </div>
        {loading && <p className="text-muted text-sm">Yükleniyor...</p>}
        {!selectedClass && classes.length === 0 && (
          <p className="text-muted text-sm">Henüz sınıf oluşturmadınız.</p>
        )}
        {selectedClass && !grade && (
          <p className="text-muted text-sm" style={{ color: 'var(--accent)' }}>
            Bu sınıfın sınıf düzeyi (grade) ayarlanmamış. Öğretmen panelinden sınıfı düzenleyip 9-12 arasında bir düzey belirleyin.
          </p>
        )}
      </div>

      {/* İstatistikler */}
      {stats && (
        <div className="panel" style={{ marginBottom: 24 }}>
          <div className="grid-auto grid-4">
            <div className="stat-tile">
              <div className="stat-label">Toplam Konu</div>
              <div className="stat-value">{stats.total}</div>
            </div>
            <div className="stat-tile">
              <div className="stat-label">Tamamlanan</div>
              <div className="stat-value" style={{ color: 'var(--success)' }}>{stats.done}</div>
            </div>
            <div className="stat-tile">
              <div className="stat-label">İşleniyor</div>
              <div className="stat-value" style={{ color: 'var(--accent)' }}>{stats.inProgress}</div>
            </div>
            <div className="stat-tile">
              <div className="stat-label">Eksik</div>
              <div className="stat-value" style={{ color: 'var(--danger)' }}>{stats.missing}</div>
            </div>
          </div>
          <div className="progress mt-16" title={`Tamamlama: %${stats.pct}`}>
            <span style={{ width: `${stats.pct}%`, background: 'var(--success)' }} />
          </div>
          <p className="text-muted text-sm mt-8">Tamamlama: %{stats.pct}</p>
        </div>
      )}

      {/* Ders listesi */}
      {grade && subjects.length > 0 && (
        <div className="grid-auto">
          {subjects.map((subject) => {
            const units = CURRICULUM[grade][subject] || [];
            return (
              <div key={subject} className="panel">
                <h4 className="panel-title"><FaBook /> {subject}</h4>
                {units.map((unit) => (
                  <div key={unit.unit} style={{ marginBottom: 16 }}>
                    <div style={{ fontWeight: 600, marginBottom: 8, color: 'var(--accent)' }}>
                      {unit.unit}
                    </div>
                    {unit.topics.map((topic) => {
                      const key = `${subject}|${unit.unit}|${topic}`;
                      return (
                        <TopicRow
                          key={key}
                          topic={topic}
                          status={progress[key] || 'not_started'}
                          onChange={(s) => handleStatusChange(subject, unit.unit, topic, s)}
                        />
                      );
                    })}
                  </div>
                ))}
                {saving && (
                  <p className="text-muted text-sm mt-8">
                    <FaSpinner style={{ animation: 'spin 1s linear infinite' }} /> Kaydediliyor...
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
