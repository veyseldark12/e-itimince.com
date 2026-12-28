// src/views/TeacherPanelView.jsx

import React, { useState, useEffect, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { supabase } from '../lib/supabaseClient';
import { PROFESSIONS_DATABASE } from '../constants/professionsData';
import { getTopicsForGradeAndDate, getWeekByDate } from '../data/mebCurriculum';
import { PageHeader } from '../components/PageHeader';
import {
  FaArrowDown,
  FaArrowUp,
  FaBan,
  FaBook,
  FaBullhorn,
  FaBullseye,
  FaCalendar,
  FaChalkboardTeacher,
  FaChartBar,
  FaChartPie,
  FaClipboardList,
  FaFileExcel,
  FaLayerGroup,
  FaLightbulb,
  FaList,
  FaListOl,
  FaPlus,
  FaSave,
  FaStickyNote,
  FaTimes,
  FaTrash,
  FaUserGraduate,
} from 'react-icons/fa';

// Holland testi tipi harf olarak saklanır (R/I/A/S/E/C), meslek veritabanı ise
// Türkçe ad kullanır ("Gerçekçi" vb.). Aşağıdaki eşleme bu ikisini birleştirir.
const HOLLAND_TYPE_NAMES = {
  R: 'Gerçekçi',
  I: 'Araştırmacı',
  A: 'Sanatsal',
  S: 'Sosyal',
  E: 'Girişimci',
  C: 'Geleneksel',
};

// Hem harf ("R") hem de Türkçe ad ("Gerçekçi") girdisini Türkçe ada çevirir.
const hollandTypeName = (type) => {
  if (!type) return '';
  if (HOLLAND_TYPE_NAMES[type]) return HOLLAND_TYPE_NAMES[type];
  return Object.values(HOLLAND_TYPE_NAMES).find((name) => type.includes(name)) || '';
};

// Holland Tipleri ve Meslek Uyum Analizi (bileşen dışında: analitik hesabında da kullanılır)
const analyzeCompatibility = (studentHollandType, targetProfessionName) => {
  if (!studentHollandType || !targetProfessionName) return null;

  const foundProfession = PROFESSIONS_DATABASE.find((p) => p.name === targetProfessionName);
  const professionType = foundProfession ? foundProfession.type : 'Bilinmiyor';

  const cleanStudentType = hollandTypeName(studentHollandType);

  const isCompatible = cleanStudentType === professionType;

  const reasoning = `Öğrencinin baskın tipi (${cleanStudentType}), seçtiği "${targetProfessionName}" mesleğinin gereksinimi olan (${professionType}) özelliklerle `;

  return {
    status: isCompatible ? 'Uyumlu' : 'Dikkat Edilmeli',
    color: isCompatible ? '#10b981' : '#f59e0b',
    message: isCompatible
      ? reasoning + 'tamamen örtüşmektedir. Öğrencinin potansiyeli bu alanda başarılı olması için oldukça uygundur.'
      : reasoning + 'tam olarak uyuşmamaktadır. Öğrencinin kariyer yönelimi ile hedeflediği alan arasında farklılıklar bulunuyor, detaylı değerlendirilmelidir.',
  };
};

// Sayı sözlüğünü (ör. { R: 5, I: 3 }) azalan sırada en büyük N kayda indirger.
const topEntries = (counts, n = 3) =>
  Object.entries(counts || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, n);

// Sınıfın toplu istatistiklerini ve Excel satırlarını üretir.
const computeClassStats = (students, dataRows, allDepartments) => {
  const dataMap = new Map();
  (dataRows || []).forEach((row) => dataMap.set(row.student_id, row));

  const deptMap = new Map();
  (allDepartments || []).forEach((d) => deptMap.set(d.id, d));

  const hollandCounts = {};
  const uniCounts = {};
  const deptCounts = {};
  const favCounts = {};
  let completed = 0;
  let compatible = 0;
  let attention = 0;

  const rows = (students || []).map((s) => {
    const sd = dataMap.get(s.id) || {};
    const top1 = sd.holland_result?.top1 || null;
    const favIds = Array.isArray(sd.favorites) ? sd.favorites : [];
    const uni = s.target_university || '';
    const dept = s.target_department || '';

    if (top1) {
      completed += 1;
      hollandCounts[top1] = (hollandCounts[top1] || 0) + 1;
    }
    if (uni) uniCounts[uni] = (uniCounts[uni] || 0) + 1;
    if (dept) deptCounts[dept] = (deptCounts[dept] || 0) + 1;
    favIds.forEach((id) => {
      favCounts[id] = (favCounts[id] || 0) + 1;
    });

    const analysis = top1 && dept ? analyzeCompatibility(top1, dept) : null;
    if (analysis) {
      if (analysis.status === 'Uyumlu') compatible += 1;
      else attention += 1;
    }

    return {
      name: s.name || 'İsimsiz Öğrenci',
      email: s.email || '',
      uni,
      dept,
      holland: top1 ? `${hollandTypeName(top1)} (${top1})` : '',
      status: analysis ? analysis.status : '',
      favorites: favIds
        .map((id) => {
          const d = deptMap.get(id);
          return d ? `${d.uniName} - ${d.name}` : id;
        })
        .join(' | '),
    };
  });

  return {
    total: (students || []).length,
    completed,
    compatible,
    attention,
    hollandCounts,
    uniCounts,
    deptCounts,
    favCounts,
    rows,
  };
};

export function TeacherPanelView({ userRole, allDepartments = [] }) {
  // State Yönetimi
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState(null);
  const [students, setStudents] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);

  const [studentData, setStudentData] = useState(null);
  const [selectedStudentProfile, setSelectedStudentProfile] = useState(null);

  // Sınıftaki tüm öğrencilerin test verileri (sınıf analitiği için)
  const [classStudentData, setClassStudentData] = useState([]);

  const [studentNotes, setStudentNotes] = useState([]);
  const [newNoteText, setNewNoteText] = useState('');

  // Tercih listesi düzenleme state'leri
  const [favDraft, setFavDraft] = useState([]);
  const [favSearch, setFavSearch] = useState('');
  const [savingFav, setSavingFav] = useState(false);

  // Duyuru / toplu öneri state'leri
  const [announcementText, setAnnouncementText] = useState('');
  const [announcementTarget, setAnnouncementTarget] = useState('class');
  const [sendingAnnouncement, setSendingAnnouncement] = useState(false);

  // Yeni Sınıf Form State'leri
  const [newClassName, setNewClassName] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [capacity, setCapacity] = useState(30);
  const [description, setDescription] = useState('');

  // Öğrenci Ekleme ve Arama State'leri
  const [studentEmail, setStudentEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('class-management');

  // ---- Ders Programı Aracı State'leri ----
  const [scheduleLessons, setScheduleLessons] = useState([]);
  const [scheduleTempo, setScheduleTempo] = useState('orta');
  const [scheduleClassType, setScheduleClassType] = useState('eşit');
  const [scheduleGrade, setScheduleGrade] = useState('11');
  const [newLessonName, setNewLessonName] = useState('');
  const [newLessonRoom, setNewLessonRoom] = useState('');

  // ---- Ders Programı (MEB müfredatı) ----
  const [scheduleOwnerName, setScheduleOwnerName] = useState('');
  const [scheduleOwnerGrade, setScheduleOwnerGrade] = useState('9');
  const [scheduleOwnerDepartment, setScheduleOwnerDepartment] = useState('Sayısal');
  const [scheduleOwnerDate, setScheduleOwnerDate] = useState(new Date().toISOString().split('T')[0]);
  const [scheduleLessonLength, setScheduleLessonLength] = useState(6);
  const [generatedScheduleLessons, setGeneratedScheduleLessons] = useState([]);
  const [scheduleNotes, setScheduleNotes] = useState([]);
  const [customizeStudentId, setCustomizeStudentId] = useState('');
  const [customizeLoading, setCustomizeLoading] = useState(false);

  const WEEK_DAYS = [
    { key: 'Pazartesi', label: 'Pazartesi' },
    { key: 'Salı', label: 'Salı' },
    { key: 'Çarşamba', label: 'Çarşamba' },
    { key: 'Perşembe', label: 'Perşembe' },
    { key: 'Cuma', label: 'Cuma' },
    { key: 'Cumartesi', label: 'Cumartesi' },
  ];

  const BASE_TEMPO_LIMITS = {
    hafif: { perDay: 2, perWeek: 8, label: 'Hafif', color: 'var(--success)' },
    orta: { perDay: 4, perWeek: 18, label: 'Orta', color: 'var(--accent)' },
    yüksek: { perDay: 6, perWeek: 30, label: 'Yüksek', color: 'var(--danger)' },
  };

  // Sınıf türü ve sınıf seviyesine göre tempo katsayıları.
  // Sayısal/Sözel: yoğun dersi daha fazla; Eşit ağırlık: dengeli. 12. sınıf: daha fazla ders saati.
  const CLASS_TYPE_MODIFIERS = {
    sayısal: { perDayMult: 1.25, perWeekMult: 1.2 },
    sözel: { perDayMult: 1.15, perWeekMult: 1.1 },
    eşit: { perDayMult: 1.0, perWeekMult: 1.0 },
  };

  const GRADE_MODIFIERS = {
    '11': { perDayMult: 1.0, perWeekMult: 1.0 },
    '12': { perDayMult: 1.2, perWeekMult: 1.15 },
  };

  const typeMod = CLASS_TYPE_MODIFIERS[scheduleClassType];
  const gradeMod = GRADE_MODIFIERS[scheduleGrade];
  const base = BASE_TEMPO_LIMITS[scheduleTempo];

  const tempoConfig = {
    perDay: Math.floor(base.perDay * typeMod.perDayMult * gradeMod.perDayMult),
    perWeek: Math.floor(base.perWeek * typeMod.perWeekMult * gradeMod.perWeekMult),
    label: base.label,
    color: base.color,
  };

  // Öğrenci detay sekmesinde AI analizi için yardımcı fonksiyonlar
  const analysisResult = () => {
    if (!selectedStudentProfile?.target_department || !studentData?.holland_result) return null;
    return analyzeCompatibility(studentData.holland_result.top1, selectedStudentProfile.target_department);
  };

  const analysisColor = () => {
    const r = analysisResult();
    return r ? r.color : '#f59e0b';
  };

  const analysisStatus = () => {
    const r = analysisResult();
    return r ? r.status : '-';
  };

  const analysisMessage = () => {
    const r = analysisResult();
    return r ? r.message : '';
  };

  useEffect(() => {
    const handleError = (event) => {
      console.error('GLOBAL ERROR:', event.error?.message || event.message);
      setMessage('Bir hata oluştu: ' + (event.error?.message || event.message));
    };
    const handleUnhandledRejection = (event) => {
      console.error('UNHANDLED REJECTION:', event.reason?.message || event.reason);
      setMessage('Bir hata oluştu: ' + (event.reason?.message || String(event.reason)));
    };
    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    return () => {
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, []);

  // Sınıfları Veritabanından Çekme
  const fetchClasses = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('classes')
      .select('*')
      .eq('teacher_id', user.id);

    if (error) {
      console.error('Sınıflar çekilirken hata oluştu:', error.message);
    } else {
      setClasses(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (userRole !== 'teacher') return;
    fetchClasses();
  }, [userRole]);

  // Rol kontrolü: yalnızca öğretmen hesapları bu panele erişebilir.
  // (Tüm hook'lar yukarıda çağrıldığı için bu erken dönüş güvenlidir.)
  if (userRole !== 'teacher') {
    return (
      <div className="empty-state">
        <div className="empty-icon"><FaBan /></div>
        <h3 className="empty-title">Erişim Engellendi</h3>
        <p className="text-muted">
          Bu sayfayı yalnızca öğretmen hesapları görüntüleyebilir.
        </p>
      </div>
    );
  }

  // Seçilen Sınıfın Öğrencilerini Çekme
  const fetchStudents = async (classId) => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('class_id', classId)
        .eq('role', 'student');

      if (error) {
        console.error('Öğrenciler çekilirken hata:', error);
        setMessage('Öğrenciler çekilemedi: ' + error.message);
        setLoading(false);
        return;
      }

      const list = data || [];
      setStudents(list);
      setSelectedClass(classId);
      setSelectedStudent(null);
      setStudentData(null);
      setSelectedStudentProfile(null);
      setStudentNotes([]);
      setFavDraft([]);
      setFavSearch('');

      // Sınıftaki tüm öğrencilerin test verilerini (tercih listesi + Holland) çek
      const ids = list.map((s) => s.id);
      if (ids.length > 0) {
        const { data: sd, error: sdError } = await supabase
          .from('student_data')
          .select('student_id, favorites, holland_result')
          .in('student_id', ids);
        if (sdError) console.error('Sınıf test verileri çekilemedi:', sdError.message);
        setClassStudentData(sd || []);
      } else {
        setClassStudentData([]);
      }
    } catch (err) {
      console.error('fetchStudents hata:', err);
      setMessage('Beklenmeyen hata: ' + (err?.message || String(err)));
    }
    setLoading(false);
  };

  // Seçilen Öğrencinin Detaylı Verilerini, Test Sonuçlarını ve Notlarını Çekme
  const fetchStudentData = async (studentId) => {
    setLoading(true);
    try {
      // Öğrenci test verileri
      const { data: testData, error: testError } = await supabase
        .from('student_data')
        .select('*')
        .eq('student_id', studentId)
        .maybeSingle();

      if (testError) {
        console.error('Öğrenci test verileri çekilemedi:', testError.message);
      }

      // Profil bilgisi
      const profileData = students.find((s) => s.id === studentId);

      // Öğretmen koçluk notları
      const { data: notesData, error: notesError } = await supabase
        .from('teacher_notes')
        .select('*')
        .eq('student_id', studentId)
        .order('created_at', { ascending: false });

      if (notesError) {
        console.error('Koçluk notları çekilemedi:', notesError.message);
      }

      setStudentData(testData || {});
      setFavDraft(Array.isArray(testData?.favorites) ? [...testData.favorites] : []);
      setFavSearch('');
      setSelectedStudentProfile(profileData || null);
      setSelectedStudent(studentId);
      setStudentNotes(notesData || []);
    } catch (err) {
      console.error('fetchStudentData hata:', err);
      setMessage('Öğrenci verileri çekilemedi: ' + (err?.message || String(err)));
    }
    setLoading(false);
  };

  // Yeni Sınıf Oluşturma Fonksiyonu
  const createClass = async () => {
    if (!newClassName.trim()) {
      setMessage('Sınıf adı zorunludur.');
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    setLoading(true);
    const { error } = await supabase
      .from('classes')
      .insert([{
        name: newClassName.trim(),
        teacher_id: user.id,
        school_name: schoolName.trim(),
        capacity: parseInt(capacity, 10) || 30,
        description: description.trim(),
      }]);

    if (!error) {
      setMessage('Sınıf başarıyla oluşturuldu!');
      setNewClassName('');
      setSchoolName('');
      setCapacity(30);
      setDescription('');
      fetchClasses();
    } else {
      setMessage('Hata oluştu: ' + error.message);
    }
    setLoading(false);
  };

  // Sınıf Silme Fonksiyonu
  const deleteClass = async (classId) => {
    if (!window.confirm('Bu sınıfı silmek istediğinize emin misiniz? Sınıftaki öğrencilerin sınıf bağlantısı kaldırılacaktır.')) return;

    setLoading(true);
    await supabase.from('profiles').update({ class_id: null }).eq('class_id', classId);

    const { error } = await supabase.from('classes').delete().eq('id', classId);

    if (!error) {
      setMessage('Sınıf başarıyla silindi!');
      setSelectedClass(null);
      setStudents([]);
      setSelectedStudent(null);
      setClassStudentData([]);
      fetchClasses();
    } else {
      setMessage('Sınıf silinirken hata oluştu: ' + error.message);
    }
    setLoading(false);
  };

  // Sınıfa E-posta ile Öğrenci Ekleme
  const addStudent = async () => {
    if (!studentEmail.trim()) {
      setMessage('Lütfen bir öğrenci e-posta adresi girin.');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      const { data: userData, error: userError } = await supabase
        .from('profiles')
        .select('id, email, role, class_id')
        .eq('email', studentEmail.trim())
        .maybeSingle();

      if (userError || !userData) {
        setMessage('Bu e-posta adresi ile kayıtlı kullanıcı bulunamadı.');
        setLoading(false);
        return;
      }

      if (userData.role !== 'student') {
        setMessage('Bu kullanıcı bir öğrenci hesabı değil.');
        setLoading(false);
        return;
      }

      if (userData.class_id) {
        setMessage('Bu öğrenci halihazırda başka bir sınıfa kayıtlı.');
        setLoading(false);
        return;
      }

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ class_id: selectedClass })
        .eq('id', userData.id);

      if (!updateError) {
        setMessage('Öğrenci sınıfa başarıyla eklendi!');
        setStudentEmail('');
        await fetchStudents(selectedClass);
      } else {
        setMessage('Öğrenci eklenirken hata: ' + updateError.message);
      }
    } catch (err) {
      setMessage('Beklenmeyen bir hata oluştu: ' + err.message);
    }
    setLoading(false);
  };

  // Öğrenciyi Sınıftan Çıkarma
  const removeStudent = async (studentId) => {
    if (!window.confirm('Öğrenciyi bu sınıftan çıkarmak istediğinize emin misiniz?')) return;

    setLoading(true);
    const { error } = await supabase
      .from('profiles')
      .update({ class_id: null })
      .eq('id', studentId);

    if (!error) {
      setMessage('Öğrenci sınıftan çıkarıldı!');
      setStudents((prev) => prev.filter((s) => s.id !== studentId));
      setClassStudentData((prev) => prev.filter((r) => r.student_id !== studentId));
      if (selectedStudent === studentId) {
        setSelectedStudent(null);
        setStudentData(null);
        setSelectedStudentProfile(null);
        setStudentNotes([]);
        setFavDraft([]);
      }
    } else {
      setMessage('Hata oluştu: ' + error.message);
    }
    setLoading(false);
  };

  // Yeni Koçluk Notu Ekleme
  const addTeacherNote = async () => {
    if (!newNoteText.trim() || !selectedStudent) return;

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    setLoading(true);
    const { data, error } = await supabase
      .from('teacher_notes')
      .insert([{
        teacher_id: user.id,
        student_id: selectedStudent,
        note: newNoteText.trim(),
      }])
      .select()
      .single();

    if (!error && data) {
      setStudentNotes([data, ...studentNotes]);
      setNewNoteText('');
    } else {
      console.error('Not eklenirken hata:', error?.message);
    }
    setLoading(false);
  };

  // Koçluk Notunu Silme
  const deleteTeacherNote = async (noteId) => {
    const { error } = await supabase
      .from('teacher_notes')
      .delete()
      .eq('id', noteId);

    if (!error) {
      setStudentNotes((prevNotes) => prevNotes.filter((n) => n.id !== noteId));
    } else {
      console.error('Not silinemedi:', error.message);
    }
  };

  // ---- Tercih Listesi Düzenleme ----

  // Öğrencinin tercih listesine bölüm ekler (varsa yok sayar).
  const addFavorite = (deptId) => {
    setFavDraft((prev) => (prev.includes(deptId) ? prev : [...prev, deptId]));
  };

  // Tercih listesinden bölüm çıkarır.
  const removeFavorite = (deptId) => {
    setFavDraft((prev) => prev.filter((id) => id !== deptId));
  };

  // Tercih sırasını yukarı/aşağı taşır (sıra = öncelik).
  const moveFavorite = (index, direction) => {
    setFavDraft((prev) => {
      const next = [...prev];
      const target = index + direction;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  // Öğretmenin düzenlediği tercih listesini öğrenciye kaydeder.
  const saveFavorites = async () => {
    if (!selectedStudent) return;

    setSavingFav(true);
    setMessage('');
    const { error } = await supabase
      .from('student_data')
      .upsert(
        { student_id: selectedStudent, favorites: favDraft, updated_at: new Date().toISOString() },
        { onConflict: 'student_id' }
      );

    if (!error) {
      setStudentData((prev) => ({ ...(prev || {}), favorites: favDraft }));
      setClassStudentData((prev) => {
        const others = prev.filter((r) => r.student_id !== selectedStudent);
        return [...others, { student_id: selectedStudent, favorites: favDraft, holland_result: studentData?.holland_result || null }];
      });
      setMessage('Tercih listesi güncellendi.');
    } else {
      setMessage('Tercih listesi kaydedilemedi: ' + error.message);
    }
    setSavingFav(false);
  };

  // ---- Duyuru / Toplu Öneri ----

  const sendAnnouncement = async () => {
    if (!announcementText.trim()) {
      setMessage('Duyuru metni boş olamaz.');
      return;
    }

    const isBulk = announcementTarget === 'class';
    const targets = isBulk ? students.map((s) => s.id) : [announcementTarget];

    if (targets.length === 0) {
      setMessage('Gönderilecek öğrenci bulunamadı.');
      return;
    }

    setSendingAnnouncement(true);
    setMessage('');

    const payload = targets.map((id) => ({
      student_id: id,
      note: `${isBulk ? '[DUYURU]' : '[ÖNERİ]'} ${announcementText.trim()}`,
    }));

    const { error } = await supabase.from('student_notes').insert(payload);

    if (!error) {
      setMessage(`Mesaj ${targets.length} öğrenciye gönderildi.`);
      setAnnouncementText('');
    } else {
      setMessage('Mesaj gönderilemedi: ' + error.message);
    }
    setSendingAnnouncement(false);
  };

  // ---- Ders Programı Aracı ----

  const lessonsForDay = (dayKey) =>
    scheduleLessons.filter((l) => l.day === dayKey).sort((a, b) => a.order - b.order);

  const dayLessonCount = (dayKey) => lessonsForDay(dayKey).length;

  const totalLessons = () => scheduleLessons.length;

  const canAddToDay = (dayKey) => dayLessonCount(dayKey) < tempoConfig.perDay;

  const canAddWeekly = () => totalLessons() < tempoConfig.perWeek;

  const addLesson = () => {
    if (!newLessonName.trim()) {
      setMessage('Ders adı zorunludur.');
      return;
    }
    if (!canAddWeekly()) {
      setMessage(`${tempoConfig.label} tempoda haftalık maksimum ders sayısına ulaşıldı (${tempoConfig.perWeek}).`);
      return;
    }

    // En boş günü bul
    const targetDay = WEEK_DAYS.reduce((best, d) =>
      dayLessonCount(d.key) < dayLessonCount(best.key) ? d.key : best.key,
      WEEK_DAYS[0].key
    );

    if (!canAddToDay(targetDay)) {
      setMessage(`Tüm günler ${tempoConfig.label} tempoda dolu.`);
      return;
    }

    const newLesson = {
      id: Date.now().toString(),
      name: newLessonName.trim(),
      room: newLessonRoom.trim() || 'Sınıf',
      day: targetDay,
      order: dayLessonCount(targetDay),
    };

    setScheduleLessons([...scheduleLessons, newLesson]);
    setNewLessonName('');
    setNewLessonRoom('');
    setMessage(`Ders eklendi: ${targetDay}`);
  };

  const removeLesson = (lessonId) => {
    setScheduleLessons(scheduleLessons.filter((l) => l.id !== lessonId));
    setMessage('Ders programından çıkarıldı.');
  };

  const autoDistribute = () => {
    if (scheduleLessons.length === 0) {
      setMessage('Dağıtılacak ders yok.');
      return;
    }
    const sorted = [...scheduleLessons].sort((a, b) => a.name.localeCompare(b.name));
    const next = [];
    let dayIndex = 0;
    sorted.forEach((lesson, idx) => {
      const dayKey = WEEK_DAYS[dayIndex % WEEK_DAYS.length].key;
      const sameDay = next.filter((l) => l.day === dayKey).length;
      next.push({ ...lesson, id: lesson.id || Date.now().toString() + idx, day: dayKey, order: sameDay });
      if ((idx + 1) % tempoConfig.perDay === 0) dayIndex += 1;
    });
    setScheduleLessons(next);
    setMessage('Dersler otomatik dağıtıldı.');
  };

  const clearSchedule = () => {
    if (!window.confirm('Tüm ders programını temizlemek istediğinize emin misiniz?')) return;
    setScheduleLessons([]);
    setMessage('Ders programı temizlendi.');
  };

  // ---- Ders Programı (MEB müfredatı) ----

  const LEARNING_STYLE_NOTES = {
    Gorsel: {
      label: 'Görsel',
      general: 'Görsel öğrenen: şema, grafik, renkli not, zihin haritası ve kısa video ile çalışmalı.',
      bySubject: {
        'Matematik': 'Formülleri renkli kartlara yaz; soru çözüm adımlarını şema ile görselleştir.',
        'Fizik': 'Kuvvet/diyagram çiz; deney düzeneklerini şekille özetle.',
        'Kimya': 'Molekül/tepkime şemaları çiz; periyodik tabloyu renk kodla.',
        'Biyoloji': 'Şekil ve diyagram çiz; kavram haritası çıkar.',
        'Türk Dili ve Edebiyatı': 'Konu özetini tablo/zihin haritası yap; önemli yerleri renklendir.',
        'Tarih': 'Zaman çizelgesi ve kavram haritası kullan.',
        'Coğrafya': 'Harita üzerinde çalış; grafik ve görsel materyal kullan.',
        'İngilizce': 'Kelime kartı (flashcard) ve görsel eşleştirme kullan.',
        'T.C. İnkılap Tarihi ve Atatürkçülük': 'Kronoloji çizelgesi ve kavram haritası kullan.',
      },
    },
    Isitsel: {
      label: 'İşitsel',
      general: 'İşitsel öğrenen: konuyu sesli tekrar etmeli, anlatım dinlemeli ve tartışarak çalışmalı.',
      bySubject: {
        'Matematik': 'Çözüm adımlarını sesli anlat; konu anlatım videosu dinle.',
        'Fizik': 'Kavramları sesli açıkla; soru çözümünü anlatırken tekrar et.',
        'Kimya': 'Tepkimeleri ve kuralları sesli tekrar et; anlatım dinle.',
        'Biyoloji': 'Süreçleri sesli anlat; ses kaydı ile tekrar yap.',
        'Türk Dili ve Edebiyatı': 'Metni sesli oku; edebi terimleri sesli tekrar et.',
        'Tarih': 'Olayları hikâye gibi sesli anlat; tekrar dinlemesi yap.',
        'Coğrafya': 'Harita bilgisini sesli özetle; konu anlatımı dinle.',
        'İngilizce': 'Dinleme pratiği yap; kelimeleri sesli tekrar et.',
        'T.C. İnkılap Tarihi ve Atatürkçülük': 'Olayları kronolojik sırayla sesli anlat.',
      },
    },
    Kinestetik: {
      label: 'Kinestetik',
      general: 'Kinestetik öğrenen: yazarak, uygulayarak ve kısa molalı çalışmalı.',
      bySubject: {
        'Matematik': 'Bol soru çöz; formülü yazarak tekrar et.',
        'Fizik': 'Deney/simülasyon izle-uygula; problem çözerek öğren.',
        'Kimya': 'Tepkimeleri yazarak çalış; soru pratiği yap.',
        'Biyoloji': 'Şema çizerek ve yazarak tekrar et; modeli canlandır.',
        'Türk Dili ve Edebiyatı': 'Kendi cümlelerinle özet yaz; metin üzerinde not al.',
        'Tarih': 'Önemli olayları kartlara yaz; timeline oluştur.',
        'Coğrafya': 'Harita üzerinde işaretle; kısa notlar çıkar.',
        'İngilizce': 'Yazarak kelime çalış; kısa diyaloglar kur.',
        'T.C. İnkılap Tarihi ve Atatürkçülük': 'Olay-sonuç kartları yaz; tekrar et.',
      },
    },
    OkumaYazma: {
      label: 'Okuma/Yazma',
      general: 'Okuma/Yazma öğrenen: okuyarak, özet çıkararak ve liste yaparak çalışmalı.',
      bySubject: {
        'Matematik': 'Kural/örnek defteri tut; çözümleri adım adım yaz.',
        'Fizik': 'Tanım ve formül listesi çıkar; kısa özet yaz.',
        'Kimya': 'Tepkime ve kavram listesi tut; özet not çıkar.',
        'Biyoloji': 'Kavramları maddeler halinde yaz; tekrar notu çıkar.',
        'Türk Dili ve Edebiyatı': 'Okuma notları al; kendi özetini yaz.',
        'Tarih': 'Madde madde not tut; önemli kavramları yaz.',
        'Coğrafya': 'Tanım listesi ve kısa özet çıkar.',
        'İngilizce': 'Kelime listesi ve örnek cümle yaz.',
        'T.C. İnkılap Tarihi ve Atatürkçülük': 'Kronolojik not listesi çıkar.',
      },
    },
  };

  const buildLearningStyleNote = (styleKey, subject) => {
    const s = LEARNING_STYLE_NOTES[styleKey];
    if (!s) return '';
    const specific = s.bySubject?.[subject] || s.general;
    return `[${s.label}] ${specific}`;
  };

  const generateStandaloneSchedule = () => {
    if (!scheduleOwnerName.trim()) { setMessage('Lütfen isim girin.'); return; }
    if (!scheduleOwnerGrade) { setMessage('Lütfen sınıf kademesi seçin.'); return; }
    if (!scheduleOwnerDate) { setMessage('Lütfen tarih seçin.'); return; }

    const weekInfo = getWeekByDate(scheduleOwnerDate);
    const topics = getTopicsForGradeAndDate(scheduleOwnerGrade, scheduleOwnerDate);
    const days = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma'];
    const maxLessons = Math.max(1, Math.min(40, Number(scheduleLessonLength) || 6));

    const priorityMap = {
      'Sayısal': ['Matematik', 'Fizik', 'Kimya', 'Biyoloji', 'Türk Dili ve Edebiyatı', 'İngilizce', 'Tarih', 'Coğrafya', 'T.C. İnkılap Tarihi ve Atatürkçülük'],
      'Sözel': ['Türk Dili ve Edebiyatı', 'Tarih', 'Coğrafya', 'T.C. İnkılap Tarihi ve Atatürkçülük', 'İngilizce', 'Matematik', 'Fizik', 'Kimya', 'Biyoloji'],
      'Eşit Ağırlık': ['Matematik', 'Türk Dili ve Edebiyatı', 'Tarih', 'Coğrafya', 'T.C. İnkılap Tarihi ve Atatürkçülük', 'İngilizce', 'Fizik', 'Kimya', 'Biyoloji'],
      'Dil': ['İngilizce', 'Türk Dili ve Edebiyatı', 'Tarih', 'Coğrafya', 'T.C. İnkılap Tarihi ve Atatürkçülük', 'Matematik', 'Fizik', 'Kimya', 'Biyoloji'],
    };
    const priority = priorityMap[scheduleOwnerDepartment] || priorityMap['Eşit Ağırlık'];
    const sorted = [...topics].sort((a,b) => {
      const ai = priority.indexOf(a.subject); const bi = priority.indexOf(b.subject);
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
    });

    if (sorted.length === 0) {
      setMessage('Seçilen sınıf/tarih için müfredat verisi bulunamadı.');
      return;
    }

    const lessons = [];
    for (let i = 0; i < maxLessons; i++) {
      const t = sorted[i % sorted.length];
      const day = days[Math.floor(i / 2) % days.length];
      lessons.push({
        id: `meb-${Date.now()}-${i}`,
        subject: t.subject,
        topic: t.isHoliday ? `${t.topic} (Tatil haftası)` : t.topic,
        dateRange: t.dateRange || weekInfo?.range || '',
        day,
        order: i + 1,
        note: '',
        isHoliday: !!t.isHoliday,
      });
    }

    setGeneratedScheduleLessons(lessons);
    setScheduleNotes([]);
    setMessage(`${scheduleOwnerGrade}. sınıf için ${weekInfo?.label || 'seçilen tarih'} haftasına göre ${lessons.length} derslik MEB programı oluşturuldu.`);
  };

  const customizeScheduleForStudent = async () => {
    if (!customizeStudentId) { setMessage('Lütfen özelleştirilecek öğrenciyi seçin.'); return; }
    if (generatedScheduleLessons.length === 0) { setMessage('Önce ders programını oluşturun.'); return; }
    setCustomizeLoading(true);
    try {
      const { data, error } = await supabase
        .from('student_data')
        .select('student_id, learning_style_result, holland_result')
        .eq('student_id', customizeStudentId)
        .maybeSingle();
      if (error) throw error;

      const student = students.find((s) => s.id === customizeStudentId);
      const style = data?.learning_style_result?.primary || null;
      const styleName = style ? (LEARNING_STYLE_NOTES[style]?.label || style) : null;
      const holland = data?.holland_result?.top1 || null;
      const hollandName = holland ? `${hollandTypeName(holland)} (${holland})` : null;

      if (!style && !holland) {
        setMessage('Seçilen öğrencinin öğrenme stili/Holland testi sonucu bulunamadı. Önce öğrenci testleri tamamlamalı.');
        setCustomizeLoading(false);
        return;
      }

      const notes = [];
      if (styleName) notes.push(`Öğrenme stili: ${styleName}. ${LEARNING_STYLE_NOTES[style]?.general || ''}`);
      if (hollandName) notes.push(`Holland tipi: ${hollandName}. Ders çalışma önerileri bu profile göre kişiselleştirildi.`);

      const updated = generatedScheduleLessons.map((l) => ({
        ...l,
        note: buildLearningStyleNote(style, l.subject) || l.note || '',
      }));

      setGeneratedScheduleLessons(updated);
      setScheduleNotes(notes);
      if (student?.name) setScheduleOwnerName(student.name);
      if (student?.target_grade) setScheduleOwnerGrade(String(student.target_grade).replace(/[^0-9]/g, '') || scheduleOwnerGrade);
      if (student?.target_department) {
        const dept = student.target_department;
        const guess = /sayısal|mühendis|tıp|fen|matematik|bilgisayar/i.test(dept) ? 'Sayısal'
          : /hukuk|edebiyat|tarih|sosyal|psikoloji/i.test(dept) ? 'Sözel'
          : /dil|ingilizce|çeviri/i.test(dept) ? 'Dil' : 'Eşit Ağırlık';
        setScheduleOwnerDepartment(guess);
      }
      setMessage(`${student?.name || 'Öğrenci'} için program ${styleName || 'profil'} öğrenme stiline göre özelleştirildi.`);
    } catch (err) {
      console.error('Özelleştirme hatası:', err);
      setMessage('Öğrenci verisi alınamadı: ' + (err?.message || String(err)));
    }
    setCustomizeLoading(false);
  };

  const exportStandaloneScheduleToPDF = () => {
    if (generatedScheduleLessons.length === 0) {
      setMessage('Yazdıracağınız ders programı bulunamadı.');
      return;
    }
    const weekInfo = getWeekByDate(scheduleOwnerDate);
    const notesHtml = scheduleNotes.length > 0
      ? `<div class="notes"><h3>Öğrenciye Özel Notlar (Öğrenme Stili)</h3><ul>${scheduleNotes.map(n => `<li>${n}</li>`).join('')}</ul></div>`
      : '';
    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>${scheduleOwnerName} - Ders Programı</title>
        <style>
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 24px; color: #1e293b; }
          .header { text-align: center; border-bottom: 3px solid #f97316; padding-bottom: 14px; margin-bottom: 20px; }
          .header h1 { margin: 0 0 6px; font-size: 22px; }
          .header p { margin: 0; color: #64748b; font-size: 13px; }
          .info { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 24px; background: #f8fafc; padding: 14px 16px; border-radius: 8px; margin-bottom: 18px; font-size: 13px; }
          .info b { color: #334155; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 18px; font-size: 12.5px; }
          th, td { border: 1px solid #d2dae8; padding: 9px 10px; text-align: left; vertical-align: top; }
          th { background: #fff7ed; font-weight: 700; color: #9a3412; }
          .subject { font-weight: 700; color: #c2410c; white-space: nowrap; }
          .note { color: #475569; font-size: 12px; }
          .notes { background: #fffbeb; border: 1px solid #f59e0b; border-radius: 8px; padding: 14px 16px; margin-bottom: 18px; }
          .notes h3 { margin: 0 0 8px; font-size: 14px; color: #92400e; }
          .notes ul { margin: 0; padding-left: 18px; }
          .notes li { margin-bottom: 6px; font-size: 12.5px; }
          .footer { margin-top: 24px; border-top: 1px solid #d2dae8; padding-top: 10px; font-size: 11px; color: #64748b; text-align: center; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Ders Programı (MEB Müfredatı)</h1>
          <p>Eğitimince.com • Öğretmen Paneli • ${weekInfo?.label || scheduleOwnerDate}</p>
        </div>
        <div class="info">
          <div><b>İsim:</b> ${scheduleOwnerName || '-'}</div>
          <div><b>Tarih:</b> ${scheduleOwnerDate}</div>
          <div><b>Sınıf Kademesi:</b> ${scheduleOwnerGrade}. Sınıf</div>
          <div><b>Bölüm/Alan:</b> ${scheduleOwnerDepartment}</div>
          <div><b>MEB Haftası:</b> ${weekInfo?.label || '-'}</div>
          <div><b>Toplam Ders:</b> ${generatedScheduleLessons.length}</div>
        </div>
        ${notesHtml}
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Gün</th>
              <th>Ders</th>
              <th>MEB Konusu (Haftalık)</th>
              <th>Çalışma Notu</th>
            </tr>
          </thead>
          <tbody>
            ${generatedScheduleLessons.map((l, i) => `
              <tr>
                <td>${i + 1}</td>
                <td>${l.day}</td>
                <td class="subject">${l.subject}</td>
                <td>${l.topic}</td>
                <td class="note">${l.note || '-'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <div class="footer">
          Oluşturulma: ${new Date().toLocaleString('tr-TR')} • MEB 2025-2026 Türkiye Yüzyılı Maarif Modeli haftalık planına göre oluşturuldu (kaynak: derstakip.app / MEB).
        </div>
      </body>
      </html>
    `;

    const printWindow = window.open('', '_blank');
    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => { printWindow.print(); printWindow.close(); }, 500);
    setMessage('PDF yazdırma penceresi açıldı.');
  };

  const TABS = [
    { id: 'class-management', label: 'Sınıf Yönetimi', icon: FaClipboardList },
    { id: 'student-details', label: 'Öğrenci Detayları', icon: FaUserGraduate },
    { id: 'schedule', label: 'Ders Programı', icon: FaCalendar },
    { id: 'analytics', label: 'Sınıf Analitiği', icon: FaChartPie },
  ];

  const isStudentTab = activeTab === 'student-details' && !!selectedStudent;

  return (
    <div className="animate-up">
      <PageHeader
        icon={FaChalkboardTeacher}
        kicker="Öğretmen Paneli"
        title="Öğretmen Paneli & Kariyer Koçluğu"
        desc="Sınıflarınızı yönetin, öğrencilerin kariyer hedeflerini ve test sonuçlarını analiz edin."
        actions={
          <span className="tag">
            Toplam: {classes.length} Sınıf • {students.length} Öğrenci
          </span>
        }
      />

      {/* Mesaj Bildirim Alanı */}
      {message && (
        <div
          className="note flex-between mb-20"
          style={{ color: isSuccessMessage ? 'var(--success)' : 'var(--danger)' }}
        >
          <span>{message}</span>
          <button className="btn btn-ghost btn-sm" onClick={() => setMessage('')}><FaTimes /></button>
        </div>
      )}

      {/* Sekme Navigasyonu */}
      <div className="teacher-tabs">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            className={`teacher-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => {
              setActiveTab(tab.id);
              if (tab.id !== 'student-details') setSelectedStudent(null);
            }}
          >
            <tab.icon /> {tab.label}
          </button>
        ))}
      </div>

      {/* ============================================================
         SEKME İÇERİKLERİ
         ============================================================ */}

      {/* ---- 1. SINIF YÖNETİMİ ---- */}
      {activeTab === 'class-management' && (
        <div className="teacher-section">
          <div className="grid-auto grid-2 mt-16">
            <div className="grid-auto">
              <div className="panel panel-lg">
                <div className="panel-title"><FaBook /> Yeni Sınıf Oluştur</div>
                <div className="grid-auto gap-16">
                  <input
                    type="text"
                    placeholder="Sınıf Adı (örn: 11-A Fen)"
                    value={newClassName}
                    onChange={(e) => setNewClassName(e.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="Okul Adı"
                    value={schoolName}
                    onChange={(e) => setSchoolName(e.target.value)}
                  />
                  <div className="field">
                    <label className="field-label">Kapasite</label>
                    <input
                      type="number"
                      value={capacity}
                      onChange={(e) => setCapacity(e.target.value)}
                      min="1"
                    />
                  </div>
                  <textarea
                    placeholder="Sınıf açıklaması..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                  <button className="btn btn-primary" onClick={createClass} disabled={loading}>
                    {loading ? 'İşleniyor...' : 'Sınıfı Oluştur'}
                  </button>
                </div>
              </div>

              <div className="panel panel-lg mt-16">
                <div className="panel-title"><FaClipboardList /> Sınıflarım</div>
                {classes.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-icon"><FaClipboardList /></div>
                    <h3 className="empty-title">Henüz Sınıfınız Yok</h3>
                    <p className="text-muted">Yukarıdaki formdan ilk sınıfınızı oluşturun.</p>
                  </div>
                ) : (
                  <div className="grid-auto gap-12">
                    {classes.map((c) => (
                      <div
                        key={c.id}
                        className={`class-row flex-between ${selectedClass === c.id ? 'selected' : ''}`}
                        onClick={() => fetchStudents(c.id)}
                      >
                        <div>
                          <div className="td-strong">{c.name}</div>
                          <div className="text-muted text-sm">{c.school_name || 'Okul belirtilmemiş'}</div>
                        </div>
                        <button
                          onClick={(e) => { e.stopPropagation(); deleteClass(c.id); }}
                          title="Sınıfı Sil"
                          className="btn btn-ghost btn-sm"
                        >
                          <FaTrash />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="grid-auto">
              <div className="panel panel-lg">
                <div className="panel-title"><FaUserGraduate /> Sınıfa Öğrenci Ekle</div>
                <p className="tool-desc">
                  Öğrencinin sistemde kayıtlı e-posta adresiyle sınıfınıza ekleyebilirsiniz.
                  Öğrencinin önceden çözdüğü tüm testler ve tercih listesi otomatik olarak görünür.
                </p>
                <div className="add-student-form mt-16">
                  <div className="field">
                    <label className="field-label">Öğrenci E-posta Adresi</label>
                    <input
                      type="email"
                      placeholder="öğrenci@okul.k12.tr"
                      value={studentEmail}
                      onChange={(e) => setStudentEmail(e.target.value)}
                    />
                  </div>
                  <button className="btn btn-primary btn-full" onClick={addStudent} disabled={loading || !selectedClass}>
                    {loading ? 'İşleniyor...' : <><FaPlus /> Öğrenciyi Sınıfa Ekle</>}
                  </button>
                  {selectedClass ? (
                    <p className="text-muted text-sm mt-8">
                      Seçili sınıf: <strong>{classes.find((c) => c.id === selectedClass)?.name}</strong>
                    </p>
                  ) : (
                    <p className="text-faint text-sm mt-8">
                      Lütfen sol taraftan bir sınıf seçin.
                    </p>
                  )}
                </div>
              </div>

              {selectedClass && (
                <div className="panel panel-lg mt-16">
                  <div className="panel-title"><FaList /> Sınıf Öğrencileri</div>
                  <div className="field mt-12">
                    <input
                      type="text"
                      placeholder="Öğrenci ara..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                  <div className="student-list mt-12">
                    {filteredStudents.length === 0 ? (
                      <p className="text-muted text-sm text-center">
                        Bu sınıfta öğrenci bulunamadı veya arama sonucu eşleşmedi.
                      </p>
                    ) : (
                      <div className="grid-auto gap-10">
                        {filteredStudents.map((s) => (
                          <div
                            key={s.id}
                            className={`student-row flex-between ${selectedStudent === s.id ? 'selected' : ''}`}
                            onClick={() => {
                              setActiveTab('student-details');
                              fetchStudentData(s.id);
                            }}
                          >
                            <div>
                              <div className="td-strong">{s.name || 'İsimsiz Öğrenci'}</div>
                              <div className="text-muted text-sm">{s.email}</div>
                            </div>
                            <button
                              onClick={(e) => { e.stopPropagation(); removeStudent(s.id); }}
                              title="Sınıftan Çıkar"
                              className="btn btn-ghost btn-sm danger-ghost"
                            >
                              <FaTimes />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ---- 2. ÖĞRENCİ DETAYLARI ---- */}
      {activeTab === 'student-details' && (
        <div className="teacher-section">
          {!selectedStudent ? (
            <div className="empty-state mt-16">
              <div className="empty-icon"><FaUserGraduate /></div>
              <h3 className="empty-title">Öğrenci Seçilmedi</h3>
              <p className="text-muted">
                Sınıf Yönetimi sekmesinden bir öğrenciye tıklayarak detaylı bilgileri görüntüleyebilirsiniz.
              </p>
            </div>
          ) : (
            <>
              <div className="grid-auto grid-2 mt-16">
                <div className="grid-auto">
                  {/* Hedef Kartı */}
                  <div className="panel panel-lg">
                    <div className="panel-title"><FaBullseye /> Öğrenci Hedefleri</div>
                    <div className="grid-auto grid-2 gap-12">
                      <div className="stat-tile">
                        <div className="stat-label">Hedef Üniversite</div>
                        <div className="stat-value">
                          {selectedStudentProfile?.target_university || 'Belirtilmemiş'}
                        </div>
                      </div>
                      <div className="stat-tile">
                        <div className="stat-label">Hedef Meslek / Bölüm</div>
                        <div className="stat-value text-accent">
                          {selectedStudentProfile?.target_department || 'Belirtilmemiş'}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Test Sonuçları & Uyum Analizi */}
                  <div className="panel panel-lg mt-16">
                    <div className="panel-title"><FaChartBar /> Test Sonuçları & Uyum Analizi</div>
                    {studentData && Object.keys(studentData).length > 0 ? (
                      <div className="grid-auto gap-12">
                        <div className="stat-tile">
                          <div className="stat-label">Holland Baskın Tip</div>
                          <div className="stat-value">
                            {studentData.holland_result?.top1
                              ? `${hollandTypeName(studentData.holland_result.top1)} (${studentData.holland_result.top1})`
                              : 'Henüz test verisi bulunmuyor'}
                          </div>
                        </div>
                        {selectedStudentProfile?.target_department && studentData.holland_result ? (
                          <div className="chip analysis-chip">
                            <div className="flex-between mb-12">
                              <strong style={{ color: analysisColor(), display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                <FaLightbulb /> Sistem AI Analizi
                              </strong>
                              <span
                                className="tag"
                                style={{ background: analysisColor(), color: 'var(--text-on-accent)', borderColor: 'transparent' }}
                              >
                                {analysisStatus()}
                              </span>
                            </div>
                            <div>{analysisMessage()}</div>
                          </div>
                        ) : (
                          <div className="chip text-center">
                            Detaylı uyum analizi için öğrencinin hem hedef meslek seçmesi hem de Holland kariyer testini tamamlaması gerekmektedir.
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="empty-state">
                        <div className="empty-title">Öğrenci henüz platformda test çözmemiş.</div>
                      </div>
                    )}
                  </div>

                  {/* Tercih Listesi */}
                  <div className="panel panel-lg mt-16">
                    <div className="panel-title"><FaListOl /> Tercih Listesi ({favDraft.length})</div>
                    <p className="tool-desc">
                      Öğrencinin tercih sırasını düzenleyebilirsiniz. Üstteki bölümler daha yüksek önceliklidir.
                    </p>
                    {favDraft.length === 0 ? (
                      <p className="text-muted text-sm mt-12">Öğrencinin tercih listesi boş.</p>
                    ) : (
                      <div className="grid-auto gap-10 mt-12">
                        {favDraft.map((id, index) => {
                          const dept = allDepartments.find((d) => d.id === id);
                          return (
                            <div key={id} className="fav-row flex-between" style={{ padding: '12px 16px' }}>
                              <div style={{ minWidth: 0 }}>
                                <div className="td-strong">{index + 1}. {dept ? dept.name : id}</div>
                                <div className="text-muted text-sm">
                                  {dept ? `${dept.uniName} • ${dept.type} • Sıra: ${dept.rank2025}` : 'Bölüm bulunamadı'}
                                </div>
                              </div>
                              <div style={{ display: 'flex', gap: 6 }}>
                                <button
                                  className="btn btn-ghost btn-sm"
                                  disabled={index === 0}
                                  onClick={() => moveFavorite(index, -1)}
                                  title="Yukarı taşı"
                                >
                                  <FaArrowUp />
                                </button>
                                <button
                                  className="btn btn-ghost btn-sm"
                                  disabled={index === favDraft.length - 1}
                                  onClick={() => moveFavorite(index, 1)}
                                  title="Aşağı taşı"
                                >
                                  <FaArrowDown />
                                </button>
                                <button
                                  className="btn btn-ghost btn-sm danger-ghost"
                                  onClick={() => removeFavorite(id)}
                                  title="Listeden çıkar"
                                >
                                  <FaTimes />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                    <div className="toolbar mt-16">
                      <div className="field">
                        <input
                          type="text"
                          placeholder="Bölüm ekle: üniversite veya bölüm adı ara..."
                          value={favSearch}
                          onChange={(e) => setFavSearch(e.target.value)}
                        />
                      </div>
                    </div>
                    {favSearch.trim().length >= 2 && (
                      <div className="grid-auto gap-10 mt-12">
                        {deptSearchResults.length === 0 ? (
                          <p className="text-muted text-sm">Eşleşen bölüm bulunamadı.</p>
                        ) : (
                          deptSearchResults.slice(0, 8).map((d) => (
                            <div key={d.id} className="fav-row flex-between" style={{ padding: '12px 16px' }}>
                              <div style={{ minWidth: 0 }}>
                                <div className="td-strong">{d.name}</div>
                                <div className="text-muted text-sm">
                                  {d.uniName} • {d.type} • Sıra: {d.rank2025}
                                </div>
                              </div>
                              <button className="btn btn-outline btn-sm" onClick={() => addFavorite(d.id)}>
                                <FaPlus /> Ekle
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                    <button className="btn btn-primary btn-full mt-16" onClick={saveFavorites} disabled={savingFav}>
                      <FaSave /> {savingFav ? 'Kaydediliyor...' : 'Tercih Listesini Kaydet'}
                    </button>
                  </div>
                </div>

                <div className="grid-auto">
                  {/* Koçluk Notları */}
                  <div className="panel panel-lg">
                    <div className="panel-title"><FaStickyNote /> Koçluk Notları & Görüşmeler</div>
                    <textarea
                      placeholder="Öğrenci hakkında özel koçluk notu yazın..."
                      value={newNoteText}
                      onChange={(e) => setNewNoteText(e.target.value)}
                    />
                    <button className="btn btn-primary btn-sm mt-12" onClick={addTeacherNote}>
                      Notu Kaydet
                    </button>
                    <div className="notes-list mt-16">
                      {studentNotes.length === 0 ? (
                        <p className="text-muted text-sm text-center">Bu öğrenci için henüz not eklenmemiş.</p>
                      ) : (
                        studentNotes.map((n) => (
                          <div key={n.id} className="note-card">
                            <div style={{ whiteSpace: 'pre-wrap' }}>{n.note}</div>
                            <div className="flex-between mt-8 text-faint text-sm">
                              <span>{new Date(n.created_at).toLocaleString('tr-TR')}</span>
                              <button className="btn btn-ghost btn-sm danger-ghost" onClick={() => deleteTeacherNote(n.id)}>
                                <FaTrash /> Sil
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

            {/* ---- 3. DERS PROGRAMI (MEB) ---- */}
      {activeTab === 'schedule' && (
        <div className="teacher-section">
          <div className="panel panel-lg mt-16">
            <div className="panel-title"><FaCalendar /> Ders Programı Oluşturucu (MEB 2025-2026)</div>
            <p className="tool-desc">
              İsim, sınıf kademesi, bölüm, tarih ve ders sayısını girin. Seçilen tarihin MEB haftasına göre
              9-12. sınıf müfredat konuları otomatik yerleştirilir. PDF olarak yazdırabilirsiniz.
            </p>

            <div className="grid-auto grid-2 mt-16">
              <div className="field">
                <label className="field-label">İsim Soyisim</label>
                <input
                  type="text"
                  placeholder="Öğrenci / Öğretmen adı"
                  value={scheduleOwnerName}
                  onChange={(e) => setScheduleOwnerName(e.target.value)}
                />
              </div>
              <div className="field">
                <label className="field-label">Sınıf Kademesi</label>
                <select value={scheduleOwnerGrade} onChange={(e) => setScheduleOwnerGrade(e.target.value)}>
                  <option value="9">9. Sınıf</option>
                  <option value="10">10. Sınıf</option>
                  <option value="11">11. Sınıf</option>
                  <option value="12">12. Sınıf</option>
                </select>
              </div>
              <div className="field">
                <label className="field-label">Bölüm / Alan</label>
                <select value={scheduleOwnerDepartment} onChange={(e) => setScheduleOwnerDepartment(e.target.value)}>
                  <option value="Sayısal">Sayısal</option>
                  <option value="Eşit Ağırlık">Eşit Ağırlık</option>
                  <option value="Sözel">Sözel</option>
                  <option value="Dil">Dil</option>
                </select>
              </div>
              <div className="field">
                <label className="field-label">Tarih (MEB haftası bu tarihe göre seçilir)</label>
                <input
                  type="date"
                  value={scheduleOwnerDate}
                  onChange={(e) => setScheduleOwnerDate(e.target.value)}
                />
              </div>
              <div className="field">
                <label className="field-label">Ders Programı Uzunluğu (Toplam Ders)</label>
                <input
                  type="number"
                  min="1"
                  max="40"
                  value={scheduleLessonLength}
                  onChange={(e) => setScheduleLessonLength(Number(e.target.value) || 1)}
                />
              </div>
              <div className="field">
                <label className="field-label">Seçilen MEB Haftası</label>
                <div className="text-sm" style={{ padding: '10px 12px', background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                  {(getWeekByDate(scheduleOwnerDate)?.label) || 'Tarih seçin'}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
              <button className="btn btn-primary" onClick={generateStandaloneSchedule}>
                <FaLayerGroup /> MEB Programını Oluştur
              </button>
              <button
                className="btn btn-outline"
                onClick={exportStandaloneScheduleToPDF}
                disabled={generatedScheduleLessons.length === 0}
              >
                <FaFileExcel /> PDF Olarak Yazdır
              </button>
            </div>

            <div className="panel mt-16" style={{ background: '#f8fafc' }}>
              <div className="panel-title"><FaUserGraduate /> Bir Öğrenci İçin Özelleştir</div>
              <p className="tool-desc">
                Sınıf öğrencisi seçin; öğrenme stili (VARK) ve Holland sonucuna göre derslere çalışma notu eklenir.
              </p>
              <div className="add-student-form mt-12">
                <select value={customizeStudentId} onChange={(e) => setCustomizeStudentId(e.target.value)}>
                  <option value="">Öğrenci seçin...</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>{s.name || 'İsimsiz'} ({s.email})</option>
                  ))}
                </select>
                <button className="btn btn-primary btn-sm" onClick={customizeScheduleForStudent} disabled={customizeLoading || !customizeStudentId}>
                  <FaLightbulb /> {customizeLoading ? 'Uygulanıyor...' : 'Öğrenciye Göre Özelleştir'}
                </button>
              </div>
              {scheduleNotes.length > 0 && (
                <div className="note mt-12" style={{ background: '#fffbeb', borderColor: '#f59e0b', color: '#92400e' }}>
                  <ul style={{ margin: 0, paddingLeft: 18 }}>
                    {scheduleNotes.map((n, i) => <li key={i}>{n}</li>)}
                  </ul>
                </div>
              )}
              {students.length === 0 && (
                <p className="text-muted text-sm mt-8">Öğrenci listesi için önce bir sınıf seçin (Sınıf Yönetimi sekmesi).</p>
              )}
            </div>

            {generatedScheduleLessons.length > 0 && (
              <div className="panel mt-16">
                <div className="panel-title"><FaListOl /> Oluşturulan Ders Programı</div>
                <p className="text-muted text-sm mb-16">
                  {scheduleOwnerName || 'İsimsiz'} • {scheduleOwnerGrade}. Sınıf • {scheduleOwnerDepartment} • {scheduleOwnerDate} • {getWeekByDate(scheduleOwnerDate)?.label || ''}
                </p>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                    <thead>
                      <tr>
                        <th style={{ textAlign: 'left', padding: '10px', borderBottom: '2px solid #d2dae8' }}>#</th>
                        <th style={{ textAlign: 'left', padding: '10px', borderBottom: '2px solid #d2dae8' }}>Gün</th>
                        <th style={{ textAlign: 'left', padding: '10px', borderBottom: '2px solid #d2dae8' }}>Ders</th>
                        <th style={{ textAlign: 'left', padding: '10px', borderBottom: '2px solid #d2dae8' }}>MEB Konusu (Haftalık)</th>
                        <th style={{ textAlign: 'left', padding: '10px', borderBottom: '2px solid #d2dae8' }}>Çalışma Notu</th>
                      </tr>
                    </thead>
                    <tbody>
                      {generatedScheduleLessons.map((lesson, index) => (
                        <tr key={lesson.id} style={{ borderBottom: '1px solid #e4e9f2', background: lesson.isHoliday ? '#fff7ed' : 'transparent' }}>
                          <td style={{ padding: '10px', fontWeight: '700' }}>{index + 1}</td>
                          <td style={{ padding: '10px' }}>{lesson.day}</td>
                          <td style={{ padding: '10px', fontWeight: '700', color: '#f97316' }}>{lesson.subject}</td>
                          <td style={{ padding: '10px' }}>{lesson.topic}</td>
                          <td style={{ padding: '10px', color: '#475569', fontSize: 12 }}>{lesson.note || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-muted text-sm mt-12">
                  Kaynak: MEB 2025-2026 Türkiye Yüzyılı Maarif Modeli haftalık planları (derstakip.app).
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ---- 5. SINIF ANALİZİ ---- */}
      {activeTab === 'analytics' && selectedClass && (
        <div className="teacher-section">
          <div className="panel panel-lg mt-16">
            <div className="panel-title"><FaChartPie /> Sınıf Analitiği & Özet</div>
            <button className="btn btn-outline btn-sm mt-12" onClick={exportClassToExcel}>
              <FaFileExcel /> Excel'e Aktar
            </button>

            <div className="grid-auto grid-4 mt-16">
              <div className="stat-tile">
                <div className="stat-label">Toplam Öğrenci</div>
                <div className="stat-value">{classStats.total}</div>
              </div>
              <div className="stat-tile">
                <div className="stat-label">Test Tamamlayan</div>
                <div className="stat-value">{classStats.completed}</div>
                <div className="text-muted text-sm">%{completionRate} oran</div>
              </div>
              <div className="stat-tile">
                <div className="stat-label">Uyumlu Hedef</div>
                <div className="stat-value" style={{ color: 'var(--success)' }}>{classStats.compatible}</div>
              </div>
              <div className="stat-tile">
                <div className="stat-label">Dikkat Gereken</div>
                <div className="stat-value" style={{ color: 'var(--accent)' }}>{classStats.attention}</div>
              </div>
            </div>

            <div className="progress mt-16" title={`Test tamamlama oranı: %${completionRate}`}>
              <span style={{ width: `${completionRate}%` }} />
            </div>

            <div className="grid-auto grid-3 mt-16">
              <div className="stat-tile">
                <div className="stat-label">Holland Tipi Dağılımı</div>
                {renderRanking(
                  topEntries(classStats.hollandCounts, 3).map(([k, v]) => [`${hollandTypeName(k)} (${k})`, v])
                )}
              </div>
              <div className="stat-tile">
                <div className="stat-label">En Çok Hedeflenen Üniversite</div>
                {renderRanking(topEntries(classStats.uniCounts, 3))}
              </div>
              <div className="stat-tile">
                <div className="stat-label">En Çok Hedeflenen Bölüm</div>
                {renderRanking(topEntries(classStats.deptCounts, 3))}
              </div>
              <div className="stat-tile">
                <div className="stat-label">En Çok Favorilenen Bölüm</div>
                {renderRanking(favTopEntries)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---- Duyurular (her sekmede erişilebilir) ---- */}
      {students.length > 0 && (
        <div className="teacher-section">
          <div className="panel panel-lg mt-16">
            <div className="panel-title"><FaBullhorn /> Sınıfa Duyuru & Toplu Öneri</div>
            <p className="tool-desc">
              Gönderdiğiniz mesajlar öğrencilerin "Sınıfım" sayfasındaki öğretmen notları alanında görünür.
            </p>
            <div className="field mt-12">
              <label className="field-label">Alıcı</label>
              <select value={announcementTarget} onChange={(e) => setAnnouncementTarget(e.target.value)}>
                <option value="class">Tüm Sınıf ({students.length} öğrenci)</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>{s.name || s.email}</option>
                ))}
              </select>
            </div>
            <textarea
              placeholder="Duyuru veya toplu öneri metnini yazın..."
              value={announcementText}
              onChange={(e) => setAnnouncementText(e.target.value)}
            />
            <button
              className="btn btn-primary btn-sm mt-12"
              onClick={sendAnnouncement}
              disabled={sendingAnnouncement}
            >
              <FaBullhorn /> {sendingAnnouncement ? 'Gönderiliyor...' : 'Gönder'}
            </button>
          </div>
        </div>
      )}

      {/* Sınıf seçilmeden analytics uyarısı */}
      {activeTab === 'analytics' && !selectedClass && (
        <div className="empty-state mt-16">
          <div className="empty-icon"><FaClipboardList /></div>
          <h3 className="empty-title">Sınıf Seçilmedi</h3>
          <p className="text-muted">
            Sınıf Yönetimi sekmesinden bir sınıf seçerek analitiği görüntüleyebilirsiniz.
          </p>
        </div>
      )}
    </div>
  );
}
