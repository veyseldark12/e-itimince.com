// src/views/StudyProgramView.jsx
// PDR / rehber öğretmen aracı: Seçilen başlangıç tarihi ve sınıf düzeyine göre
// MEB müfredatındaki konuları sırayla günlere dağıtan otomatik ders çalışma
// programı üretir. Müfredat, yılın hangi döneminde olunduğuna göre ofsetlenir
// (yani aralık ayında program başlangıç konularından değil, o dönemin konularından başlar).
// Öğrenci Holland kariyer testini çözmüşse, programa kişiselleştirilmiş kariyer adımları
// da eklenir. Yazdırılabilir (PDF) biçimde sunulur.

import React, { useMemo, useState } from 'react';
import { CURRICULUM, SUBJECTS_BY_GRADE } from '../data/curriculum';
import { FaCalendarAlt, FaPrint, FaBan, FaBullseye, FaPlus, FaTimes, FaStickyNote } from 'react-icons/fa';

const GRADES = [9, 10, 11, 12];

// Bir güne kaç ders ve her derse kaç konu düşeceği.
const SUBJECTS_PER_DAY = 3;
const TOPICS_PER_SUBJECT = 2;

// MEB eğitim-öğretim yılı kabaca 15 Eylül'de başlar, 20 Haziran'da biter.
// Bu referans tarihine göre yılın ne kadarının geçtiği hesaplanır.
const SCHOOL_YEAR_START_MONTH = 8; // 0-indexed: Eylül
const SCHOOL_YEAR_START_DAY = 15;
const SCHOOL_YEAR_LENGTH_DAYS = 280; // Eylül ortası -> Haziran ortası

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

// Verilen tarihin ait olduğu eğitim-öğretim yılının başlangıç tarihini döndürür.
const getSchoolYearStart = (date) => {
  const year = date.getFullYear();
  // Eğer tarih Eylül ortasından önceyse, eğitim yılı önceki yılın Eylül'ünde başlamıştır.
  const startYear =
    date.getMonth() < SCHOOL_YEAR_START_MONTH ||
    (date.getMonth() === SCHOOL_YEAR_START_MONTH && date.getDate() < SCHOOL_YEAR_START_DAY)
      ? year - 1
      : year;
  return new Date(startYear, SCHOOL_YEAR_START_MONTH, SCHOOL_YEAR_START_DAY);
};

// Verilen tarihe göre eğitim yılının ne kadarının geçtiğini (0-1 arası) döndürür.
// Bu oran, müfredatın hangi konudan başlayacağını belirlemek için kullanılır.
const getSchoolYearFraction = (date) => {
  const start = getSchoolYearStart(date);
  const diffDays = Math.floor((date - start) / (1000 * 60 * 60 * 24));
  const fraction = diffDays / SCHOOL_YEAR_LENGTH_DAYS;
  // Negatif (yeni eğitim yılı başlamadıysa) veya çok büyük olursa sınırla.
  return Math.min(Math.max(fraction, 0), 0.92);
};

// Her Holland tipi için haftalık tekrarlanan kariyer geliştirme adımları.
const CAREER_STEPS = {
  R: [
    'İlgili mühendislik alanlarında güncel teknolojileri araştır (1 saat)',
    'Bir alet/cihazın çalışma prensibini incele ve not al',
    'Teknik çizim veya modelleme uygulaması yap',
    'Staj/iş yeri gözlemi için bir kurumla iletişime geç',
    'Alanında başarılı bir kişinin kariyer hikayesini oku',
  ],
  I: [
    'Bir bilim makalesi/raporu oku ve özetle (1 saat)',
    'Güncel bir bilimsel konuda mini araştırma yap',
    'Veri analizi veya programlama alıştırması çöz',
    'Üniversitelerin ilgili bölümlerinin müfredatını incele',
    'Bilimsel bir yarışma/topluluk başvurusunu araştır',
  ],
  A: [
    'Yaratıcı bir üretim yap: çizim, yazı, müzik veya tasarım (1 saat)',
    'Bir sanat eserini analiz et ve yorumla',
    'Portföyüne ekleyebileceğin yeni bir çalışma hazırla',
    'İlgili sanat alanındaki güncel gelişmeleri takip et',
    'Bir sanat/yaratıcılık etkinliğine katılımı araştır',
  ],
  S: [
    'Birine gönüllü olarak yardım et veya rehberlik yap (1 saat)',
    'İnsan ilişkileri/iletişim üzerine bir okuma yap',
    'Toplumsal bir sorun üzerine kısa bir araştırma hazırla',
    'Psikoloji/rehberlik gibi alanların üniversite müfredatını incele',
    'Bir sivil toplum kuruluşunun çalışmalarını takip et',
  ],
  E: [
    'Bir girişimcilik hikayesi okuyarak ders çıkar (1 saat)',
    'Küçük bir proje fikri geliştir ve SWOT analizi yap',
    'Liderlik veya ikna becerilerini geliştirecek bir alıştırma yap',
    'İş dünyasından güncel haberleri takip et ve yorumla',
    'Bir sektörün pazar analizini kısaça araştır',
  ],
  C: [
    'Bir veri setini düzenle/raporla veya Excel çalışması yap (1 saat)',
    'Günlük/haftalık planını gözden geçir ve iyileştir',
    'Finans veya muhasebe temel kavramlarından birini öğren',
    'Detay gerektiren bir görevi adım adım planla ve uygula',
    'Bir kurumun prosedür/raporlama sistemini incele',
  ],
};

const hollandTypeName = (type) => {
  const map = { R: 'Gerçekçi', I: 'Araştırmacı', A: 'Sanatsal', S: 'Sosyal', E: 'Girişimci', C: 'Geleneksel' };
  return map[type] || '';
};

// Seçilen sınıfın müfredat konularını sırayla günlere dağıtır.
// - yearFraction: her dersin konu kuyruğu bu oranda ilerletilir, böylece program
//   yılın başından değil, ilgili dönemden başlar.
// - hollandType: boş değilse her hafta çarşamba gününe bir kariyer adımı eklenir.
function buildProgram(grade, startDate, weeks, yearFraction, hollandType) {
  const subjects = SUBJECTS_BY_GRADE[grade] || [];
  if (subjects.length === 0) return [];

  const queues = subjects.map((subject) => {
    const topics = [];
    (CURRICULUM[grade]?.[subject] || []).forEach((unit) => {
      unit.topics.forEach((topic) => topics.push({ topic }));
    });
    // Yılın ne kadar geçtiğine göre kuyruğu öne al.
    const offset = Math.min(Math.floor(yearFraction * topics.length), Math.max(topics.length - 1, 0));
    return { subject, list: topics, cursor: offset };
  });

  const careerSteps = hollandType ? CAREER_STEPS[hollandType] || [] : [];

  const totalDays = weeks * 7;
  const days = [];
  let startIndex = 0;
  let careerStepIndex = 0;

  for (let i = 0; i < totalDays; i += 1) {
    const date = addDays(startDate, i);
    const dow = date.getDay(); // 0 = Pazar

    // Pazar günü: serbest tekrar ve deneme çözümü.
    if (dow === 0) {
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

    // Her hafta çarşamba (dow === 3) gününe bir kariyer adımı ekle.
    if (hollandType && dow === 3 && careerSteps.length > 0) {
      const step = careerSteps[careerStepIndex % careerSteps.length];
      careerStepIndex += 1;
      items.push({
        subject: `Kariyer Adımı (${hollandTypeName(hollandType)})`,
        topics: [{ topic: step }],
        isCareer: true,
      });
    }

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

// Ders renk paleti (her ders için farklı bir vurgu rengi).
const SUBJECT_COLORS = {
  'Matematik': '#f97316',
  'Fizik': '#3b82f6',
  'Kimya': '#10b981',
  'Biyoloji': '#22c55e',
  'Türk Dili ve Edebiyatı': '#8b5cf6',
  'Tarih': '#a16207',
  'Coğrafya': '#0ea5e9',
  'İngilizce': '#ec4899',
  'Din Kültürü': '#14b8a6',
  'Felsefe': '#6366f1',
};

const subjectColor = (subject) => SUBJECT_COLORS[subject] || '#64748b';

// Program verilerini alıp bağımsız, güzel tasarlanmış bir HTML şablonuna
// dönüştürür ve yeni bir pencerede açarak yazdırma penceresini tetikler.
// Bu sayede PDF, sayfanın ekran görüntüsü değil; temiz, şık bir belgedir.
const openPrintTemplate = ({ studentName, grade, startObj, endObj, hollandType, program, extraNotes }) => {
  const notesByDate = extraNotes || {};
  const hollandLabel = hollandType ? `${hollandTypeName(hollandType)} (${hollandType})` : null;

  const weeksHtml = program.map((week) => {
    const daysHtml = week.days.map((day) => {
      const itemsHtml = day.items.map((item) => {
        const color = subjectColor(item.subject);
        const topicsHtml = item.topics.map((t) => `<li>${escapeHtml(t.topic)}</li>`).join('');
        return `
          <div class="day-item ${item.isCareer ? 'career' : ''}">
            <span class="subject-tag" style="background:${color}">${escapeHtml(item.subject)}</span>
            <ul>${topicsHtml}</ul>
          </div>
        `;
      }).join('');

      // O güne eklenmiş özel notlar (öğretmen notları)
      const dayNotes = notesByDate[toDateInputValue(day.date)] || [];
      const notesHtml = dayNotes
        .map(
          (n) => `
          <div class="day-note">
            <span class="note-icon">📌</span>${escapeHtml(n.text)}
          </div>
        `
        )
        .join('');

      return `
        <div class="day-card ${day.isRest ? 'rest' : ''}">
          <div class="day-head">
            <span class="day-name">${escapeHtml(day.weekday)}</span>
            <span class="day-date">${formatTr(day.date)}</span>
          </div>
          <div class="day-body">${itemsHtml}${notesHtml}</div>
        </div>
      `;
    }).join('');

    return `
      <section class="week">
        <h2 class="week-title"><span>${week.index}. Hafta</span></h2>
        <div class="days-grid">${daysHtml}</div>
      </section>
    `;
  }).join('');

  const html = `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="utf-8" />
<title>Ders Çalışma Programı - ${escapeHtml(studentName || 'Öğrenci')}</title>
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
    background: #f1f5f9;
    color: #0f172a;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .page {
    max-width: 880px;
    margin: 0 auto;
    background: #fff;
    box-shadow: 0 8px 30px rgba(0,0,0,0.08);
  }
  .header {
    background: linear-gradient(135deg, #f97316 0%, #ea580c 100%);
    color: #fff;
    padding: 36px 40px;
    border-radius: 0 0 28px 28px;
  }
  .brand { font-size: 13px; letter-spacing: 2px; opacity: 0.9; font-weight: 700; text-transform: uppercase; }
  .title { font-size: 30px; font-weight: 800; margin: 6px 0 16px; }
  .meta { display: flex; flex-wrap: wrap; gap: 8px 22px; font-size: 14px; }
  .meta span strong { opacity: 0.85; margin-right: 4px; font-weight: 600; }
  .meta .chip { background: rgba(255,255,255,0.18); padding: 3px 10px; border-radius: 999px; }
  .body { padding: 28px 40px 40px; }
  .week { margin-bottom: 32px; }
  .week-title { margin: 0 0 14px; font-size: 18px; font-weight: 800; color: #1e293b; display: flex; align-items: center; gap: 10px; }
  .week-title span { background: #f97316; color: #fff; padding: 4px 14px; border-radius: 999px; font-size: 14px; }
  .days-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
  .day-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 14px; padding: 14px; break-inside: avoid; }
  .day-card.rest { background: #fef3c7; border-color: #fcd34d; }
  .day-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0; }
  .day-name { font-weight: 800; font-size: 14px; color: #1e293b; text-transform: capitalize; }
  .day-date { font-size: 12px; color: #64748b; font-weight: 600; }
  .day-item { margin-bottom: 10px; }
  .day-item:last-child { margin-bottom: 0; }
  .subject-tag { display: inline-block; color: #fff; font-size: 11px; font-weight: 700; padding: 2px 10px; border-radius: 999px; margin-bottom: 4px; }
  .day-item.career .subject-tag { background: #8b5cf6 !important; }
  .day-item ul { margin: 0; padding-left: 18px; font-size: 12.5px; line-height: 1.5; color: #334155; }
  .day-item li { margin-bottom: 2px; }
  .day-note {
    margin-top: 8px;
    background: #fffbeb;
    border: 1px solid #fcd34d;
    border-left: 4px solid #f59e0b;
    border-radius: 8px;
    padding: 8px 12px;
    font-size: 12.5px;
    color: #92400e;
    line-height: 1.5;
    font-weight: 600;
  }
  .day-note .note-icon { margin-right: 6px; }
  .footer { text-align: center; font-size: 11px; color: #94a3b8; padding: 18px 40px 30px; border-top: 1px solid #e2e8f0; margin-top: 10px; }
  @media print {
    body { background: #fff; }
    .page { box-shadow: none; max-width: 100%; }
    .day-card { break-inside: avoid; }
    @page { margin: 10mm; size: A4; }
  }
  @media (max-width: 640px) {
    .days-grid { grid-template-columns: 1fr; }
  }
</style>
</head>
<body>
  <div class="page">
    <div class="header">
      <div class="brand">eğitimince.com</div>
      <h1 class="title">Ders Çalışma Programı</h1>
      <div class="meta">
        <span><strong>Öğrenci:</strong> ${escapeHtml(studentName || '—')}</span>
        <span class="chip"><strong>Sınıf:</strong> ${grade}. Sınıf</span>
        <span><strong>Dönem:</strong> ${formatTr(startObj)} – ${formatTr(endObj)}</span>
        ${hollandLabel ? `<span class="chip"><strong>Kariyer:</strong> ${hollandLabel}</span>` : ''}
      </div>
    </div>
    <div class="body">
      ${weeksHtml}
    </div>
    <div class="footer">
      Bu program eğitimince.com tarafından MEB Türkiye Yüzyılı Maarif Modeli müfredatına göre ve yılın ilgili döneminden başlayarak otomatik oluşturulmuştur.
      ${hollandType ? ' Kariyer adımları öğrencinin Holland kariyer testi sonucuna göre özelleştirilmiştir.' : ''}
    </div>
  </div>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=900,height=1000');
  if (!win) {
    alert('Yeni pencere açılamadı. Lütfen açılır pencerelere izin verin.');
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
  // Pencere yüklendikten sonra yazdırma penceresini aç.
  win.onload = () => {
    setTimeout(() => {
      win.focus();
      win.print();
    }, 400);
  };
};

const escapeHtml = (str) =>
  String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export function StudyProgramView({
  userRole,
  // Aşağıdaki prop'lar öğretmen panelinden kontrollü olarak verilebilir.
  initialGrade,
  initialStartDate,
  initialWeeks,
  initialStudentName,
  hollandType,
  embedded = false,
  title = 'Ders Çalışma Programı Oluşturucu',
}) {
  const [studentName, setStudentName] = useState(initialStudentName || '');
  const [grade, setGrade] = useState(initialGrade || 9);
  const [startDate, setStartDate] = useState(initialStartDate || toDateInputValue(new Date()));
  const [weeks, setWeeks] = useState(initialWeeks || 1);

  // Öğretmenin özel olarak eklediği notlar: { 'YYYY-MM-DD': [{ id, text }] }
  const [extraNotes, setExtraNotes] = useState({});
  const [selectedNoteDate, setSelectedNoteDate] = useState('');
  const [newNoteText, setNewNoteText] = useState('');

  const startObj = parseDateInput(startDate);
  const yearFraction = useMemo(() => getSchoolYearFraction(startObj), [startDate]);

  const program = useMemo(
    () => buildProgram(grade, startObj, weeks, yearFraction, hollandType || null),
    [grade, startDate, weeks, yearFraction, hollandType]
  );

  const lastWeek = program[program.length - 1];
  const endObj = lastWeek ? lastWeek.days[lastWeek.days.length - 1].date : startObj;

  // Programdaki tüm günleri tarih anahtarıyla listeler (özel not seçimi için).
  const allDays = useMemo(() => {
    const days = [];
    program.forEach((w) => w.days.forEach((d) => days.push(d)));
    return days;
  }, [program]);

  const dateKey = (date) => toDateInputValue(date);

  const addExtraNote = () => {
    if (!selectedNoteDate || !newNoteText.trim()) return;
    const key = selectedNoteDate;
    setExtraNotes((prev) => ({
      ...prev,
      [key]: [...(prev[key] || []), { id: Date.now(), text: newNoteText.trim() }],
    }));
    setNewNoteText('');
  };

  const removeExtraNote = (dateKeyToRemove, noteId) => {
    setExtraNotes((prev) => {
      const list = (prev[dateKeyToRemove] || []).filter((n) => n.id !== noteId);
      const next = { ...prev };
      if (list.length === 0) delete next[dateKeyToRemove];
      else next[dateKeyToRemove] = list;
      return next;
    });
  };

  const isUnauthorized = userRole !== undefined && userRole !== 'teacher';

  if (isUnauthorized) {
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
        {!embedded && (
          <header className="page-head">
            <div className="page-head-main">
              <span className="page-head-icon"><FaCalendarAlt /></span>
              <div>
                <span className="page-kicker">PDR Aracı</span>
                <h1 className="page-title">{title}</h1>
                <p className="page-desc">
                  Öğrencinin sınıfını ve başlangıç tarihini seçin; MEB müfredatına göre ve yılın
                  ilgili döneminden başlayarak otomatik ders çalışma programı oluşturun.
                </p>
              </div>
            </div>
          </header>
        )}

        {hollandType && (
          <div className="chip" style={{ marginBottom: 16, borderColor: 'var(--violet)' }}>
            <strong style={{ color: 'var(--violet)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <FaBullseye /> Kariyer adımları aktif
            </strong>
            <span className="text-muted text-sm" style={{ marginLeft: 8 }}>
              Öğrencinin Holland tipi: <strong>{hollandTypeName(hollandType)}</strong> ({hollandType}).
              Programa kişiselleştirilmiş kariyer adımları eklenecek.
            </span>
          </div>
        )}

        <div className="panel mb-24">
          <div className="grid-auto grid-4">
            <div className="field">
              <label className="field-label">Öğrenci Adı</label>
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

        {/* Öğretmenin istediği güne özel not/ek görev ekleyebildiği alan */}
        <div className="panel mb-16">
          <div className="flex-between" style={{ marginBottom: 10 }}>
            <h3 className="section-title" style={{ margin: 0 }}>
              <FaStickyNote style={{ color: 'var(--amber)', marginRight: 6 }} />
              Özel Not / Ek Görev Ekle
            </h3>
            <span className="text-muted text-sm">Otomatik programa ek olarak istediğiniz güne not bırakabilirsiniz</span>
          </div>

          {allDays.length === 0 ? (
            <p className="text-muted text-sm">Önce bir program oluşturun.</p>
          ) : (
            <div className="grid-auto grid-3" style={{ alignItems: 'end' }}>
              <div className="field" style={{ marginBottom: 0 }}>
                <label className="field-label">Gün Seçin</label>
                <select
                  value={selectedNoteDate}
                  onChange={(e) => setSelectedNoteDate(e.target.value)}
                >
                  <option value="">— Gün seçin —</option>
                  {allDays.map((day) => (
                    <option key={dateKey(day.date)} value={dateKey(day.date)}>
                      {day.weekday} {formatTr(day.date)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field" style={{ marginBottom: 0, gridColumn: 'span 2' }}>
                <label className="field-label">Not / Görev</label>
                <textarea
                  placeholder="örn: Bu gün matematikten 20 soru çöz"
                  value={newNoteText}
                  onChange={(e) => setNewNoteText(e.target.value)}
                  rows={2}
                  style={{ resize: 'vertical' }}
                />
              </div>
            </div>
          )}

          {allDays.length > 0 && (
            <button
              className="btn btn-primary"
              style={{ marginTop: 10 }}
              onClick={addExtraNote}
              disabled={!selectedNoteDate || !newNoteText.trim()}
            >
              <FaPlus /> Notu Ekle
            </button>
          )}

          {/* Eklenen notların listesi */}
          {Object.keys(extraNotes).length > 0 && (
            <div className="sp-notes-list" style={{ marginTop: 14 }}>
              {Object.entries(extraNotes).map(([key, notes]) => {
                const dayObj = allDays.find((d) => dateKey(d.date) === key);
                const label = dayObj ? `${dayObj.weekday} ${formatTr(dayObj.date)}` : key;
                return (
                  <div key={key} className="sp-note-group" style={{ marginBottom: 10 }}>
                    <div className="text-sm" style={{ fontWeight: 700, marginBottom: 4 }}>
                      {label}
                    </div>
                    {notes.map((n) => (
                      <div
                        key={n.id}
                        className="sp-note"
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          gap: 8,
                          background: '#fffbeb',
                          border: '1px solid #fcd34d',
                          borderRadius: 8,
                          padding: '6px 10px',
                          marginBottom: 4,
                        }}
                      >
                        <span style={{ fontSize: 13, color: '#92400e' }}>{n.text}</span>
                        <button
                          type="button"
                          onClick={() => removeExtraNote(key, n.id)}
                          style={{
                            border: 'none',
                            background: 'transparent',
                            cursor: 'pointer',
                            color: '#b91c1c',
                            padding: 2,
                          }}
                          title="Notu sil"
                        >
                          <FaTimes />
                        </button>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex-between mb-16" style={{ gap: 12, flexWrap: 'wrap' }}>
          <p className="text-muted text-sm" style={{ margin: 0 }}>
            Program {formatTr(startObj)} – {formatTr(endObj)} tarihleri arası için oluşturuldu.
            {' '}Müfredat yılın %{Math.round(yearFraction * 100)} oranından başlıyor.
          </p>
          <button className="btn btn-primary" onClick={() => openPrintTemplate({ studentName, grade, startObj, endObj, hollandType, program, extraNotes })}>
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
            {hollandType && (
              <span><strong>Kariyer Tipi:</strong> {hollandTypeName(hollandType)} ({hollandType})</span>
            )}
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
                      {day.items.map((item, idx) => (
                        <div key={`${item.subject}-${idx}`} className="sp-item">
                          <span className={`sp-subject ${item.isCareer ? 'sp-subject-career' : ''}`}>
                            {item.subject}
                          </span>
                          <ul className="sp-topics">
                            {item.topics.map((t) => (
                              <li key={t.topic}>{t.topic}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                      {extraNotes[dateKey(day.date)]?.map((n) => (
                        <div key={n.id} className="sp-note" style={{
                          marginTop: 6,
                          background: '#fffbeb',
                          border: '1px solid #fcd34d',
                          borderRadius: 6,
                          padding: '4px 8px',
                          fontSize: 12,
                          color: '#92400e',
                        }}>
                          <FaStickyNote style={{ marginRight: 4 }} />{n.text}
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
          Bu program eğitimince.com tarafından MEB Türkiye Yüzyılı Maarif Modeli müfredatına göre ve
          yılın ilgili döneminden başlayarak otomatik oluşturulmuştur.
          {hollandType ? ' Kariyer adımları öğrencinin Holland kariyer testi sonucuna göre özelleştirilmiştir.' : ''}
        </p>
      </div>
    </div>
  );
}

export default StudyProgramView;
