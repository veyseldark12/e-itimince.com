// src/views/StudyProgramView.jsx
// PDR / rehber öğretmen aracı: Seçilen başlangıç tarihi ve sınıf düzeyine göre
// MEB müfredatındaki konuları sırayla günlere dağıtan otomatik ders çalışma
// programı üretir ve yazdırılabilir (PDF) biçimde sunar.

import React, { useMemo, useState } from 'react';
import { CURRICULUM, SUBJECTS_BY_GRADE } from '../data/curriculum';
import { PageHeader } from '../components/PageHeader';
import { FaCalendarAlt, FaPrint, FaBan } from 'react-icons/fa';

const GRADES = [9, 10, 11, 12];

// Bir güne kaç ders ve her derse kaç konu düşeceği.
const SUBJECTS_PER_DAY = 3;
const TOPICS_PER_SUBJECT = 2;

// Bugünün tarihini <input type="date"> için yerel saat diliminde ISO biçimine çevirir.
const toDateInputValue = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

// "YYYY-MM-DD" metnini UTC kayması olmadan yerel Date nesnesine çevirir.
const parseDateInput = (value) => {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};

const addDays = (date, count) => {
  const next = new Date(date);
  next.setDate(next.getDate() + count);
  return next;
};

const formatTr = (date) =>
  date.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' });

const weekdayTr = (date) => date.toLocaleDateString('tr-TR', { weekday: 'long' });

// Seçilen sınıfın müfredat konularını sırayla günlere dağıtır.
// Her ders için bir "kuyruk" (cursor) tutulur; böylece konular kademe kademe,
// baştan sona ilerler ve hiçbir konu atlanmaz.
function buildProgram(grade, startDate, weeks) {
  const subjects = SUBJECTS_BY_GRADE[grade] || [];
  if (subjects.length === 0) return [];

  const queues = subjects.map((subject) => {
    const topics = [];
    (CURRICULUM[grade]?.[subject] || []).forEach((unit) => {
      unit.topics.forEach((topic) => topics.push({ topic }));
    });
    return { subject, list: topics, cursor: 0 };
  });

  const totalDays = weeks * 7;
  const days = [];
  let startIndex = 0;

  for (let i = 0; i < totalDays; i += 1) {
    const date = addDays(startDate, i);

    // Pazar günü: serbest tekrar ve deneme çözümü.
    if (date.getDay() === 0) {
      days.push({
        date,
        weekday: weekdayTr(date),
        isRest: true,
        items: [
          {
            subject: 'Genel Tekrar & Deneme',
            topics: ['Haftanın konularının tekrarı', 'Deneme sınavı ve soru çözümü'],
          },
        ],
      });
      continue;
    }

    const items = [];
    for (let k = 0; k < SUBJECTS_PER_DAY; k += 1) {
      const queue = queues[(startIndex + k) % queues.length];
      const picked = [];
      for (let t = 0; t < TOPICS_PER_SUBJECT && queue.cursor < queue.list.length; t += 1) {
        picked.push(queue.list[queue.cursor]);
        queue.cursor += 1;
      }
      items.push({
        subject: queue.subject,
        // Müfredat tükendiyse pekiştirme yönlendirmesi göster.
        topics: picked.length > 0 ? picked : [{ topic: 'Konu tekrarı ve soru çözümü' }],
      });
    }
    startIndex = (startIndex + SUBJECTS_PER_DAY) % queues.length;

    days.push({ date, weekday: weekdayTr(date), isRest: false, items });
  }

  const weekGroups = [];
  for (let w = 0; w < weeks; w += 1) {
    weekGroups.push({ index: w + 1, days: days.slice(w * 7, w * 7 + 7) });
  }
  return weekGroups;
}

export function StudyProgramView({ userRole }) {
  const [studentName, setStudentName] = useState('');
  const [grade, setGrade] = useState(9);
  const [startDate, setStartDate] = useState(() => toDateInputValue(new Date()));
  const [weeks, setWeeks] = useState(1);

  // Girdiler değiştiği anda program otomatik yeniden üretilir.
  const program = useMemo(
    () => buildProgram(grade, parseDateInput(startDate), weeks),
    [grade, startDate, weeks]
  );

  const startObj = parseDateInput(startDate);
  const lastWeek = program[program.length - 1];
  const endObj = lastWeek ? lastWeek.days[lastWeek.days.length - 1].date : startObj;

  if (userRole !== 'teacher') {
    return (
      <div className="empty-state">
        <div className="empty-icon"><FaBan /></div>
        <h3 className="empty-title">Erişim Engellendi</h3>
        <p className="text-muted">Bu aracı yalnızca rehber (PDR) / öğretmen hesapları kullanabilir.</p>
      </div>
    );
  }

  return (
    <div className="animate-up">
      <div className="no-print">
        <PageHeader
          icon={FaCalendarAlt}
          kicker="PDR Aracı"
          title="Ders Çalışma Programı Oluşturucu"
          desc="Öğrencinin sınıfını ve başlangıç tarihini seçin; MEB müfredatına göre otomatik ders çalışma programı oluşturup PDF olarak kaydedin."
        />

        <div className="panel mb-24">
          <div className="grid-auto grid-4">
            <div className="field">
              <label className="field-label">Öğrenci Adı (opsiyonel)</label>
              <input
                type="text"
                placeholder="örn: Ahmet Yılmaz"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
              />
            </div>
            <div className="field">
              <label className="field-label">Sınıf Düzeyi</label>
              <select value={grade} onChange={(e) => setGrade(Number(e.target.value))}>
                {GRADES.map((g) => (
                  <option key={g} value={g}>{g}. Sınıf</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label className="field-label">Başlangıç Tarihi</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value || toDateInputValue(new Date()))}
              />
            </div>
            <div className="field">
              <label className="field-label">Program Süresi</label>
              <select value={weeks} onChange={(e) => setWeeks(Number(e.target.value))}>
                <option value={1}>1 Hafta</option>
                <option value={2}>2 Hafta</option>
                <option value={4}>4 Hafta</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex-between mb-16" style={{ gap: 12, flexWrap: 'wrap' }}>
          <p className="text-muted text-sm" style={{ margin: 0 }}>
            Program {formatTr(startObj)} – {formatTr(endObj)} tarihleri arası için otomatik oluşturuldu.
          </p>
          <button className="btn btn-primary" onClick={() => window.print()}>
            <FaPrint /> PDF Olarak Kaydet / Yazdır
          </button>
        </div>
      </div>

      <div className="sp-print">
        <div className="sp-header">
          <div className="sp-brand">eğitimince<span>.com</span></div>
          <h1 className="sp-title">Ders Çalışma Programı</h1>
          <div className="sp-meta">
            <span><strong>Öğrenci:</strong> {studentName.trim() || '—'}</span>
            <span><strong>Sınıf:</strong> {grade}. Sınıf</span>
            <span><strong>Tarih:</strong> {formatTr(startObj)} – {formatTr(endObj)}</span>
          </div>
        </div>

        {program.map((week) => (
          <div key={week.index} className="sp-week">
            <h2 className="sp-week-title">{week.index}. Hafta</h2>
            <table className="sp-table">
              <thead>
                <tr>
                  <th style={{ width: '16%' }}>Gün</th>
                  <th style={{ width: '13%' }}>Tarih</th>
                  <th>Dersler ve Konular</th>
                </tr>
              </thead>
              <tbody>
                {week.days.map((day) => (
                  <tr key={day.date.toISOString()} className={day.isRest ? 'sp-rest' : undefined}>
                    <td className="sp-day">{day.weekday}</td>
                    <td className="sp-date">{formatTr(day.date)}</td>
                    <td>
                      {day.items.map((item) => (
                        <div key={item.subject} className="sp-item">
                          <span className="sp-subject">{item.subject}</span>
                          <ul className="sp-topics">
                            {item.topics.map((t) => (
                              <li key={t.topic}>{t.topic}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}

        <p className="sp-foot">
          Bu program eğitimince.com tarafından MEB Türkiye Yüzyılı Maarif Modeli müfredatına göre otomatik oluşturulmuştur.
        </p>
      </div>
    </div>
  );
}

export default StudyProgramView;
