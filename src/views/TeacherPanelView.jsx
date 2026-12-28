// src/views/TeacherPanelView.jsx

import React, { useState, useEffect, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { supabase } from '../lib/supabaseClient';
import { PROFESSIONS_DATABASE } from '../constants/professionsData';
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

  // ---- Özerk Ders Programı Aracı State'leri (öğrenci bağımsız) ----
  const [scheduleOwnerName, setScheduleOwnerName] = useState('');
  const [scheduleOwnerClass, setScheduleOwnerClass] = useState('');
  const [scheduleOwnerDepartment, setScheduleOwnerDepartment] = useState('');
  const [scheduleOwnerDate, setScheduleOwnerDate] = useState(new Date().toISOString().split('T')[0]);
  const [scheduleLessonLength, setScheduleLessonLength] = useState(10);
  const [generatedScheduleLessons, setGeneratedScheduleLessons] = useState([]);

  // ---- Müfredat ve Ders Programı Planlama State'leri ----
  const [curriculumStudent, setCurriculumStudent] = useState(null);
  const [curriculumDate, setCurriculumDate] = useState(new Date().toISOString().split('T')[0]);
  const [curriculumLessons, setCurriculumLessons] = useState([]);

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

  // Maarif model müfredat veritabanı: sınıf → ders → hafta bazlı konular
  const MAARIF_CURRICULUM = {
    '9': {
      Matematik: [
        'Küümeler ve Açılımlar', 'Fonksiyonlar', 'Trigonometri', 'Polinomlar',
        'Limit ve Türev', 'Türev Uygulamaları', 'İntegral', 'Olasılık',
      ],
      Fizik: [
        'Kuvvet ve Hareket', 'İş ve Enerji', 'Elektrik', 'Manyetizma',
        'Dalga ve Optik', 'Modern Fizik', 'Termodinamik', 'Nükleer Fizik',
      ],
      Kimya: [
        'Atom Yapısı', 'Periyodik Sistem', 'Kimyasal Bağlar', 'Reaksiyon Hızı',
        'Kimyasal Denge', 'Asit ve Bazlar', 'Elektrokimya', 'Organik Kimya',
      ],
      Biyoloji: [
        'Hücre Biyolojisi', 'Genetik', 'Ekoloji', 'Evolasyon',
        'İnsan Biyolojisi', 'Bitki Fizyolojisi', 'Mikrobiyoloji', 'Biyoteknoloji',
      ],
      Türkçe: [
        'Eddebiyat Tarihi', 'Şiir Analizi', 'Roman İncelemesi', 'Kurgu Anlatımı',
        'Kompozisyon', 'Dil Bilgisi', 'Okuduğunu Anlama', 'İletişim Becerileri',
      ],
      Tarih: [
        'Ön Tarih', 'Osmanlı Tarihi', 'Cumhuriyet Tarihi', 'Türk Devrimleri',
        'Modern Türkiye Tarihi', 'Dünya Tarihi', 'Tarih Yöntemleri', 'Kültür Tarihi',
      ],
      Coğrafya: [
        'Fiziksel Coğrafya', 'İnsan Coğrafyası', 'Türkiye Coğrafyası', 'Dünya Coğrafyası',
        'Harita Bilgisi', 'İklim ve Bitki Örtüsü', 'Su Kaynakları', 'Tarım ve Endüstri',
      ],
      İngilizce: [
        'Günlük İletişim', 'Gramer ve Kelime', 'Okuma Anlayışı', 'Yazma Becerileri',
        'Dinleme ve Konuşma', 'Edebiyat', 'Akademik İngilizce', 'İş İngilizcesi',
      ],
    },
    '10': {
      Matematik: [
        'Sayılar ve Cebir', 'Trigonometri', 'Analitik Geometri', 'Limit',
        'Türev', 'Türev Uygulamaları', 'İntegral', 'Olasılık ve İstatistik',
      ],
      Fizik: [
        'Mekanik', 'Termodinamik', 'Elektrik ve Manyetizma', 'Dalga Optiği',
        'Modern Fizik', 'Nükleer Fizik', 'Radyoaktivite', 'Kuantum Fizik',
      ],
      Kimya: [
        'Atom ve Periyodik Sistem', 'Kimyasal Bağlar', 'Reaksiyon Kinetiği',
        'Kimyasal Denge', 'Asit Baz Denge', 'Elektrokimya', 'Organik Kimya Temelleri',
        'Biyokimya',
      ],
      Biyoloji: [
        'Hücre ve Dokular', 'Genetik ve Kalıtım', 'Ekoloji ve Çevre', 'Evolasyon Teorisi',
        'İnsan Sistemleri', 'Bitki Sistemleri', 'Mikrobiyoloji', 'Biyoteknoloji',
      ],
      Türkçe: [
        'Türk Edebiyatı', 'Divan Edebiyatı', 'Tanzimat Edebiyatı', 'Servet-i Fünun',
        'Millî Edebiyat', 'Cumhuriyet Dönemi Edebiyatı', 'Türk Dili', 'İşaret Dili',
      ],
      Tarih: [
        'Türk Tarihi Ön Tarih', 'Osmanlı Kuruluşu', 'Osmanlı Klasik Dönemi',
        'Osmanlı Modernleşme', 'Cumhuriyet Dönemi', 'Atatürk İlkeleri', 'Tarih Araştırma',
        'Kültür Mirası',
      ],
      Coğrafya: [
        'Dünya Coğrafyası', 'Türkiye Coğrafyası', 'İklim Coğrafyası', 'Jeomorfoloji',
        'Nüfus Coğrafyası', 'Ekonomik Coğrafya', 'Çevre Coğrafyası', 'Harita Bilimi',
      ],
      İngilizce: [
        'İleri Gramer', 'Akademik Okuma', 'Edebiyat ve Kültür', 'İletişim Becerileri',
        'Prezentasyon', 'Yazım ve Composizion', 'İş İngilizcesi', 'Sınav Hazırlığı',
      ],
    },
    '11': {
      Matematik: [
        'Fonksiyonlar ve Limitler', 'Türev ve Uygulamaları', 'İntegral',
        'Olasılık ve İstatistik', 'Analitik Geometri', 'Trigonometri', 'Karmaşık Sayılar',
        'Matrisler ve Determinantlar',
      ],
      Fizik: [
        'Klasik Mekanik', 'Akışkanlar', 'Sıcaklık ve Isı', 'Elektrostatik',
        'Akım Elektriği', 'Manyetizma ve İndüksiyon', 'Dalga Optiği', 'Modern Fizik',
      ],
      Kimya: [
        'Atom Yapısı ve Periyodik Sistem', 'Kimyasal Bağlar ve Moleküler Yapı',
        'Reaksiyon Kinetiği ve Denge', 'Asit Baz Teorileri', 'Çözünürlük Denkleri',
        'Elektrokimya', 'Organik Kimya Temelleri', 'Biyokimya ve Polimerler',
      ],
      Biyoloji: [
        'Hücre Fizyolojisi', 'Moleküler Genetik', 'Ekoloji Sistemleri',
        'Evolasyon ve Filogeni', 'İnsan Fizyolojisi', 'Bitki Fizyolojisi',
        'Mikrobiyoloji ve Odunç', 'Biyoteknoloji Uygulamaları',
      ],
      Türkçe: [
        'Türk Edebiyatı Tarihi', 'Divan Şiiri ve Şiir Türleri', 'Roman ve Hikâye',
        'Tiyatro ve Oyun Kurgu', 'Türk Dili ve Anlatım', 'Okuduğunu Anlama ve Yorumlama',
        'Kompozisyon ve İçeriç Üretim', 'Dil Bilgisi ve İmla Kuralları',
      ],
      Tarih: [
        'Osmanlı Tarihi', 'Tanzimat ve Meşrutiyet', 'I. Dünya Savaşı',
        'Millî Mücadele', 'Cumhuriyetin İlanı', 'Atatürk Devrimleri', 'Türk Devriminin Ulusal Boyutu',
        'Cumhuriyet Dönemi Türkiye Tarihi',
      ],
      Coğrafya: [
        'Fiziksel Coğrafya Temelleri', 'İnsan Coğrafyası', 'Türkiye Coğrafyası Detaylı',
        'Dünya Coğrafyası Bölgesel', 'Nüfus ve Şehirleşme', 'Tarım ve Gıda Güvenliği',
        'Endüstri ve Ulaşım', 'Çevre ve Sürdürülebilir Kalkınma',
      ],
      İngilizce: [
        'Akademik İngilizce', 'Edebiyat ve Analiz', 'İletişim ve Sunum',
        'Yazma Becerileri', 'Dinleme ve Konuşma', 'İş İngilizcesi', 'Sınav Stratejileri',
        'Kültürel Farklılıklar',
      ],
    },
    '12': {
      Matematik: [
        'Fonksiyonlar ve Limitler', 'Türev ve Uygulamaları', 'İntegral ve Uygulamaları',
        'Olasılık ve İstatistik', 'Analitik Geometri', 'Trigonometri ve Kompleks Sayılar',
        'Matrisler, Determinantlar ve Cebir', 'YKS Matematik Sınavı Hazırlığı',
      ],
      Fizik: [
        'Mekanik ve Hareket', 'Isı ve Termodinamik', 'Elektrik ve Manyetizma',
        'Dalga Optiği ve Modern Fizik', 'Nükleer Fizik ve Radyoaktivite',
        'Kuantum Fizik ve Parçacık Fizigi', 'Astrofizik ve Uzay', 'YKS Fizik Sınavı Hazırlığı',
      ],
      Kimya: [
        'Atom Yapısı ve Periyodik Sistem', 'Kimyasal Bağlar ve Reaksiyonlar',
        'Reaksiyon Hızı ve Denge', 'Asit, Baz ve Tuzlar', 'Elektrokimya',
        'Organik Kimya Temelleri', 'Biyokimya ve Polimerler', 'YKS Kimya Sınavı Hazırlığı',
      ],
      Biyoloji: [
        'Hücre Biyolojisi ve Dokular', 'Genetik ve Moleküler Biyoloji', 'Ekoloji ve Çevre',
        'Evolasyon ve Sınıflandırma', 'İnsan Biyolojisi ve Sistemleri',
        'Bitki Fizyolojisi ve Sistemleri', 'Mikrobiyoloji ve Hastalıklar', 'YKS Biyoloji Sınavı Hazırlığı',
      ],
      Türkçe: [
        'Türk Dili ve Anlatım', 'Eddebiyat Tarihi ve Akımlar', 'Roman ve Öykü Analizi',
        'Şiir ve Divan Edebiyatı', 'Tiyatro ve Oyun Kurgu', 'Kompozisyon ve İçerik Üretim',
        'Okuduğunu Anlama ve Yorumlama', 'YKS Türkçe Sınavı Hazırlığı',
      ],
      Tarih: [
        'Osmanlı Tarihi ve Modernleşme', 'Tanzimat ve Meşrutiyet Dönemi',
        'I. Dünya Savaşı ve Millî Mücadele', 'Cumhuriyetin Kuruluşu ve Devrimleri',
        'Atatürk İlkeleri ve İnkılapları', 'Türk Devriminin Ulusal ve Uluslararası Boyutu',
        'Cumhuriyet Dönemi Ekonomik ve Sosyal Tarih', 'YKS Tarih Sınavı Hazırlığı',
      ],
      Coğrafya: [
        'Fiziksel Coğrafya ve Jeomorfoloji', 'İklim ve Bitki Örtüsü Coğrafyası',
        'Nüfus Coğrafyası ve Şehirleşme', 'Türkiye Coğrafyası Bölgesel İnceleme',
        'Dünya Coğrafyası ve Bölgesel Coğrafya', 'Ekonomik Coğrafya ve Kaynak Yönetimi',
        'Çevre Coğrafyası ve Sürdürülebilirlik', 'YKS Coğrafya Sınavı Hazırlığı',
      ],
      İngilizce: [
        'Akademik İngilizce ve Okuma', 'Edebiyat ve Kültürel Analiz',
        'İletişim Becerileri ve Sunum', 'Gelişmiş Yazma Becerileri',
        'Dinleme ve Konuşma Pratiği', 'İş ve Akademik İngilizce',
        'Sınav Stratejileri ve Teknikler', 'YKS İngilizce Sınavı Hazırlığı',
      ],
    },
  };

  // Öğrenme tipi ve Holland türüne göre ders yüklenmesi katsayıları
  const LEARNING_TYPE_ADJUSTMENTS = {
    'Görsel': { multiplier: 1.1, note: 'Görsel öğrenenler için görsel destekli konular artırıldı.' },
    'İşitsel': { multiplier: 1.05, note: 'İşitsel öğrenenler için anlatım odaklı konular artırıldı.' },
    'Kinestetik': { multiplier: 1.15, note: 'Pratik ve uygulama odaklı konular artırıldı.' },
    'Okuma-Yazma': { multiplier: 1.0, note: 'Standart okuma-yazma tabanlı akış korundu.' },
  };

  // Sınıf geneli özet (Holland dağılımı, hedefler, uyum oranları)
  const classStats = useMemo(
    () => computeClassStats(students, classStudentData, allDepartments),
    [students, classStudentData, allDepartments]
  );

  // Global hata yakalayıcı: beyaz ekranı önlemek için konsola yazdırır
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

  // ---- Özerk Ders Programı Aracı ----

  const generateStandaloneSchedule = () => {
    if (!scheduleOwnerName.trim()) {
      setMessage('Lütfen isim girin.');
      return;
    }
    if (!scheduleOwnerClass.trim()) {
      setMessage('Lütfen sınıf girin.');
      return;
    }
    if (!scheduleOwnerDepartment.trim()) {
      setMessage('Lütfen bölüm girin.');
      return;
    }

    const days = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma'];
    const lessons = [];
    const lessonsPerDay = Math.ceil(scheduleLessonLength / days.length);
    let remaining = scheduleLessonLength;
    let dayIndex = 0;

    while (remaining > 0) {
      const day = days[dayIndex % days.length];
      const forToday = Math.min(remaining, lessonsPerDay);
      for (let i = 0; i < forToday; i++) {
        lessons.push({
          id: `standalone-${Date.now()}-${i}`,
          subject: `${scheduleOwnerDepartment} Ders ${lessons.length + 1}`,
          topic: `Konu ${lessons.length + 1}`,
          day,
          order: i,
        });
      }
      remaining -= forToday;
      dayIndex += 1;
    }

    setGeneratedScheduleLessons(lessons);
    setMessage(`${scheduleLessonLength} derslik program oluşturuldu.`);
  };

  const exportStandaloneScheduleToPDF = () => {
    if (generatedScheduleLessons.length === 0) {
      setMessage('Yazdıracağınız ders programı bulunamadı.');
      return;
    }

    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>${scheduleOwnerName} - Ders Programı</title>
        <style>
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 20px; }
          .header { text-align: center; border-bottom: 2px solid #f97316; padding-bottom: 15px; margin-bottom: 25px; }
          .student-info { display: flex; justify-content: space-between; background: #f8fafc; padding: 15px; border-radius: 8px; margin-bottom: 20px; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
          th, td { border: 1px solid #d2dae8; padding: 10px; text-align: left; }
          th { background: #f1f5f9; font-weight: bold; color: #0f172a; }
          .subject { font-weight: bold; color: #f97316; }
          .footer { margin-top: 30px; border-top: 1px solid #d2dae8; padding-top: 15px; font-size: 12px; color: #64748b; text-align: center; }
          @media print { body { margin: 0; } .no-print { display: none; } }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Özerk Ders Programı</h1>
          <p>Eğitimince.com • Öğretmen Paneli</p>
        </div>

        <div class="student-info">
          <div>
            <strong>İsim:</strong> ${scheduleOwnerName}<br>
            <strong>Sınıf:</strong> ${scheduleOwnerClass}<br>
            <strong>Bölüm:</strong> ${scheduleOwnerDepartment}
          </div>
          <div>
            <strong>Tarih:</strong> ${scheduleOwnerDate}<br>
            <strong>Toplam Ders:</strong> ${generatedScheduleLessons.length}
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>Ders</th>
              <th>Konu</th>
              <th>Gün</th>
              <th>Sıra</th>
            </tr>
          </thead>
          <tbody>
            ${generatedScheduleLessons.map((l) => `
              <tr>
                <td class="subject">${l.subject}</td>
                <td>${l.topic}</td>
                <td>${l.day}</td>
                <td>${l.order + 1}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div class="footer">
          Oluşturulma Tarihi: ${new Date().toLocaleDateString('tr-TR')} •
          Eğitimince.com Öğretmen Paneli
        </div>
      </body>
      </html>
    `;

    const printWindow = window.open('', '_blank');
    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 500);

    setMessage('Ders programı yazdırma penceresi açıldı.');
  };

  // ---- Müfredat ve Ders Programı Planlama ----

  const getWeekNumber = (dateStr) => {
    const d = new Date(dateStr);
    const start = new Date(d.getFullYear(), 0, 1);
    const diff = d - start + (start.getDay() || 7) * 86400000;
    const weekNo = Math.ceil((diff + ((d.getDay() + 6) % 7) * 86400000 - 1) / (7 * 86400000));
    return weekNo;
  };

  const getCurriculumForStudent = () => {
    if (!curriculumStudent) return null;

    const grade = curriculumStudent.target_grade || '11';
    const dept = curriculumStudent.target_department || '';
    const hollandType = curriculumStudent.holland_type || 'R';
    const learningType = curriculumStudent.learning_type || 'Okuma-Yazma';

    const gradeCurriculum = MAARIF_CURRICULUM[grade] || MAARIF_CURRICULUM['11'];
    const weekNum = getWeekNumber(curriculumDate);
    const subjectKeys = Object.keys(gradeCurriculum);

    const lessons = subjectKeys.map((subject) => {
      const topics = gradeCurriculum[subject];
      const topicIndex = (weekNum - 1) % topics.length;
      const topic = topics[topicIndex] || 'Konu bulunamadı';

      // Öğrenme tipi ve Holland'a göre ders saati ayarlaması
      const baseHours = 2;
      const ltAdj = LEARNING_TYPE_ADJUSTMENTS[learningType]?.multiplier || 1.0;
      const hollandAdj = hollandType === 'I' || hollandType === 'R' ? 1.1 : 1.0;
      const hours = Math.max(1, Math.round(baseHours * ltAdj * hollandAdj));

      return {
        id: `${subject}-${weekNum}`,
        subject,
        topic,
        week: weekNum,
        hours,
        day: null,
        customized: curriculumCustomized,
      };
    });

    return { grade, dept, hollandType, learningType, weekNum, lessons };
  };

  const generateCurriculum = () => {
    if (!curriculumStudent) {
      setMessage('Lütfen önce bir öğrenci seçin.');
      return;
    }

    const plan = getCurriculumForStudent();
    if (!plan) {
      setMessage('Müfredat verisi bulunamadı.');
      return;
    }

    // Dersleri haftanın günlerine dağıt (Pazartesi-Cuma)
    const days = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma'];
    const distributed = [];
    let dayIndex = 0;
    let dayHours = 0;
    const maxDayHours = 8;

    plan.lessons.forEach((lesson) => {
      let remaining = lesson.hours;
      while (remaining > 0) {
        if (dayHours >= maxDayHours) {
          dayIndex = (dayIndex + 1) % days.length;
          dayHours = 0;
        }
        const addHours = Math.min(remaining, maxDayHours - dayHours);
        distributed.push({ ...lesson, day: days[dayIndex], hours: addHours });
        remaining -= addHours;
        dayHours += addHours;
        if (dayHours >= maxDayHours) {
          dayIndex = (dayIndex + 1) % days.length;
          dayHours = 0;
        }
      }
    });

    setCurriculumLessons(distributed);
    setMessage(`${plan.grade}. sınıf ${plan.dept} müfredatı oluşturuldu (${plan.weekNum}. hafta).`);
  };

  const toggleLessonCustomize = (lessonId) => {
    setCurriculumLessons((prev) =>
      prev.map((l) => (l.id === lessonId ? { ...l, customized: !l.customized } : l))
    );
  };

  const exportCurriculumToPDF = () => {
    if (!curriculumStudent || curriculumLessons.length === 0) {
      setMessage('Yazdıracağınız ders programı bulunamadı.');
      return;
    }

    const plan = getCurriculumForStudent();
    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>${curriculumStudent.name} - Ders Programı</title>
        <style>
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 20px; }
          .header { text-align: center; border-bottom: 2px solid #f97316; padding-bottom: 15px; margin-bottom: 25px; }
          .student-info { display: flex; justify-content: space-between; background: #f8fafc; padding: 15px; border-radius: 8px; margin-bottom: 20px; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
          th, td { border: 1px solid #d2dae8; padding: 10px; text-align: left; }
          th { background: #f1f5f9; font-weight: bold; color: #0f172a; }
          .subject { font-weight: bold; color: #f97316; }
          .hours { text-align: center; font-weight: bold; }
          .customized { background: #fffbeb; }
          .footer { margin-top: 30px; border-top: 1px solid #d2dae8; padding-top: 15px; font-size: 12px; color: #64748b; text-align: center; }
          @media print { body { margin: 0; } .no-print { display: none; } }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Öğrenci Ders Programı ve Müfredat Planı</h1>
          <p>Eğitimince.com • Maarif Model Müfredatı</p>
        </div>

        <div class="student-info">
          <div>
            <strong>Öğrenci:</strong> ${curriculumStudent.name || 'İsimsiz'}<br>
            <strong>Sınıf:</strong> ${plan.grade}. Sınıf • ${plan.dept}<br>
            <strong>Holland Tipi:</strong> ${plan.hollandType}<br>
            <strong>Öğrenme Türü:</strong> ${plan.learningType}
          </div>
          <div>
            <strong>Plan Tarihi:</strong> ${curriculumDate}<br>
            <strong>Hafta:</strong> ${plan.weekNum}<br>
            <strong>Toplam Ders:</strong> ${curriculumLessons.length}<br>
            <strong>Toplam Saat:</strong> ${curriculumLessons.reduce((s, l) => s + l.hours, 0)}
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>Ders</th>
              <th>Konu</th>
              <th>Gün</th>
              <th>Saat</th>
              <th>Özel</th>
            </tr>
          </thead>
          <tbody>
            ${curriculumLessons.map((l) => `
              <tr class="${l.customized ? 'customized' : ''}">
                <td class="subject">${l.subject}</td>
                <td>${l.topic}</td>
                <td>${l.day || 'Planlanmadı'}</td>
                <td class="hours">${l.hours} sa</td>
                <td>${l.customized ? 'Özel' : '-'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div class="footer">
          Oluşturulma Tarihi: ${new Date().toLocaleDateString('tr-TR')} •
          Eğitimince.com Öğretmen Paneli
        </div>
      </body>
      </html>
    `;

    const printWindow = window.open('', '_blank');
    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 500);

    setMessage('Ders programı yazdırma penceresi açıldı.');
  };

  // ---- Excel Dışa Aktarma ----

  const exportClassToExcel = () => {
    if (!classStats || classStats.rows.length === 0) {
      setMessage('Dışa aktarılacak öğrenci bulunamadı.');
      return;
    }

    const sheetData = classStats.rows.map((r, i) => ({
      'No': i + 1,
      'Ad Soyad': r.name,
      'E-posta': r.email,
      'Hedef Üniversite': r.uni,
      'Hedef Meslek/Bölüm': r.dept,
      'Holland Tipi': r.holland,
      'Uyum Durumu': r.status,
      'Tercih Listesi': r.favorites,
    }));

    const ws = XLSX.utils.json_to_sheet(sheetData);
    ws['!cols'] = [
      { wch: 5 }, { wch: 22 }, { wch: 28 }, { wch: 22 },
      { wch: 26 }, { wch: 18 }, { wch: 14 }, { wch: 55 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sınıf Raporu');

    const cls = classes.find((c) => c.id === selectedClass);
    const safeName = (cls?.name || 'sinif').replace(/[^\w-]+/g, '_');
    XLSX.writeFile(wb, `${safeName}_kariyer_raporu.xlsx`);
  };

  // Öğrenci Arama Filtrelemesi
  const filteredStudents = students.filter(
    (s) =>
      (s.name && s.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (s.email && s.email.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  // Tercih listesine bölüm eklemek için arama sonuçları
  const deptSearchResults =
    favSearch.trim().length >= 2
      ? allDepartments.filter(
          (d) =>
            !favDraft.includes(d.id) &&
            (d.name.toLowerCase().includes(favSearch.toLowerCase()) ||
              d.uniName.toLowerCase().includes(favSearch.toLowerCase()))
        )
      : [];

  const completionRate = classStats.total
    ? Math.round((classStats.completed / classStats.total) * 100)
    : 0;

  const favTopEntries = topEntries(classStats.favCounts, 3).map(([id, count]) => {
    const d = allDepartments.find((x) => x.id === id);
    return [d ? d.name : id, count];
  });

  const isSuccessMessage =
    message.includes('başarıyla') ||
    message.includes('çıkarıldı') ||
    message.includes('güncellendi') ||
    message.includes('gönderildi');

  // Sıralı istatistik listesi (etiket + değer) çizimi
  const renderRanking = (entries) =>
    entries.length === 0 ? (
      <p className="text-muted text-sm mt-8">Veri yok</p>
    ) : (
      entries.map(([label, count]) => (
        <div key={label} className="flex-between text-sm mt-8" style={{ gap: 8 }}>
          <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {label}
          </span>
          <strong>{count}</strong>
        </div>
      ))
    );

  const TABS = [
    { id: 'class-management', label: 'Sınıf Yönetimi', icon: FaClipboardList },
    { id: 'student-details', label: 'Öğrenci Detayları', icon: FaUserGraduate },
    { id: 'schedule', label: 'Ders Programı', icon: FaCalendar },
    { id: 'curriculum', label: 'Müfredat Planı', icon: FaBook },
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

      {/* ---- 3. DERS PROGRAMI (Özerk) ---- */}
      {activeTab === 'schedule' && (
        <div className="teacher-section">
          <div className="panel panel-lg mt-16">
            <div className="panel-title"><FaCalendar /> Ders Programı Oluşturucu</div>
            <p className="tool-desc">
              İsim, sınıf, bölüm, tarih ve ders sayısı girin. Program otomatik oluşturulur ve PDF olarak yazdırılabilir.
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
                <label className="field-label">Sınıf</label>
                <input
                  type="text"
                  placeholder="Örn: 11-A Fen"
                  value={scheduleOwnerClass}
                  onChange={(e) => setScheduleOwnerClass(e.target.value)}
                />
              </div>
              <div className="field">
                <label className="field-label">Bölüm</label>
                <input
                  type="text"
                  placeholder="Örn: Sayısal / MF"
                  value={scheduleOwnerDepartment}
                  onChange={(e) => setScheduleOwnerDepartment(e.target.value)}
                />
              </div>
              <div className="field">
                <label className="field-label">Tarih</label>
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
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
              <button className="btn btn-primary" onClick={generateStandaloneSchedule}>
                <FaLayerGroup /> Programı Oluştur
              </button>
              <button
                className="btn btn-outline"
                onClick={exportStandaloneScheduleToPDF}
                disabled={generatedScheduleLessons.length === 0}
              >
                <FaFileExcel /> PDF Olarak Yazdır
              </button>
            </div>

            {generatedScheduleLessons.length > 0 && (
              <div className="panel mt-16">
                <div className="panel-title"><FaListOl /> Oluşturulan Ders Programı</div>
                <p className="text-muted text-sm mb-16">
                  {scheduleOwnerName} • {scheduleOwnerClass} • {scheduleOwnerDepartment} • {scheduleOwnerDate}
                </p>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                  <thead>
                    <tr>
                      <th style={{ textAlign: 'left', padding: '10px', borderBottom: '2px solid #d2dae8' }}>#</th>
                      <th style={{ textAlign: 'left', padding: '10px', borderBottom: '2px solid #d2dae8' }}>Ders</th>
                      <th style={{ textAlign: 'left', padding: '10px', borderBottom: '2px solid #d2dae8' }}>Konu</th>
                      <th style={{ textAlign: 'left', padding: '10px', borderBottom: '2px solid #d2dae8' }}>Gün</th>
                    </tr>
                  </thead>
                  <tbody>
                    {generatedScheduleLessons.map((lesson, index) => (
                      <tr key={lesson.id} style={{ borderBottom: '1px solid #e4e9f2' }}>
                        <td style={{ padding: '10px', fontWeight: '700' }}>{index + 1}</td>
                        <td style={{ padding: '10px', fontWeight: '700', color: '#f97316' }}>{lesson.subject}</td>
                        <td style={{ padding: '10px' }}>{lesson.topic}</td>
                        <td style={{ padding: '10px' }}>{lesson.day}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ---- 4. MÜFREDAT PLANI ---- */}
      {activeTab === 'curriculum' && (
        <div className="teacher-section">
          <div className="panel panel-lg mt-16">
            <div className="panel-title"><FaBook /> Müfredat ve Ders Programı Planlama</div>
            <p className="tool-desc">
              Öğrenciyi seçin, tarihi ayarlayın. O tarihte sınıf kademesinin Maarif müfredatındaki
              hangi konuların olduğu hesaplanır. Holland ve öğrenme tipine göre ders saatleri özelleştirilir.
            </p>

            <div className="add-student-form mt-16">
              <select
                value={curriculumStudent ? curriculumStudent.id : ''}
                onChange={(e) => {
                  const s = students.find((st) => st.id === e.target.value);
                  setCurriculumStudent(s || null);
                  setCurriculumLessons([]);
                }}
              >
                <option value="">Öğrenci seçin...</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name || 'İsimsiz'} ({s.email})
                  </option>
                ))}
              </select>
              <div className="field">
                <label className="field-label">Plan Tarihi</label>
                <input
                  type="date"
                  value={curriculumDate}
                  onChange={(e) => setCurriculumDate(e.target.value)}
                />
              </div>
              <button className="btn btn-primary btn-sm" onClick={generateCurriculum}>
                <FaLayerGroup /> Müfredatı Oluştur
              </button>
            </div>

            {curriculumStudent && (
              <div className="grid-auto grid-4 mt-16">
                <div className="stat-tile">
                  <div className="stat-label">Öğrenci</div>
                  <div className="stat-value">{curriculumStudent.name || 'İsimsiz'}</div>
                </div>
                <div className="stat-tile">
                  <div className="stat-label">Sınıf</div>
                  <div className="stat-value">{curriculumStudent.target_grade || '11'}. Sınıf</div>
                </div>
                <div className="stat-tile">
                  <div className="stat-label">Bölüm</div>
                  <div className="stat-value text-accent">{curriculumStudent.target_department || 'Belirtilmemiş'}</div>
                </div>
                <div className="stat-tile">
                  <div className="stat-label">Hafta</div>
                  <div className="stat-value">{getWeekNumber(curriculumDate)}</div>
                </div>
              </div>
            )}

            {curriculumLessons.length > 0 && (
              <div className="panel mt-16">
                <div className="flex-between mb-16">
                  <h4 className="panel-title" style={{ margin: 0 }}><FaBook /> Haftalık Ders Dağılımı</h4>
                  <button className="btn btn-outline btn-sm" onClick={exportCurriculumToPDF}>
                    <FaFileExcel /> PDF Olarak Yazdır
                  </button>
                </div>

                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                  <thead>
                    <tr>
                      <th style={{ textAlign: 'left', padding: '10px', borderBottom: '2px solid #d2dae8' }}>Ders</th>
                      <th style={{ textAlign: 'left', padding: '10px', borderBottom: '2px solid #d2dae8' }}>Konu</th>
                      <th style={{ textAlign: 'left', padding: '10px', borderBottom: '2px solid #d2dae8' }}>Gün</th>
                      <th style={{ textAlign: 'center', padding: '10px', borderBottom: '2px solid #d2dae8' }}>Saat</th>
                      <th style={{ textAlign: 'center', padding: '10px', borderBottom: '2px solid #d2dae8' }}>Özel</th>
                    </tr>
                  </thead>
                  <tbody>
                    {curriculumLessons.map((l) => (
                      <tr
                        key={l.id}
                        style={{
                          borderBottom: '1px solid #e4e9f2',
                          background: l.customized ? '#fffbeb' : 'transparent',
                        }}
                      >
                        <td style={{ padding: '10px', fontWeight: '700', color: '#f97316' }}>{l.subject}</td>
                        <td style={{ padding: '10px' }}>{l.topic}</td>
                        <td style={{ padding: '10px' }}>{l.day || 'Planlanmadı'}</td>
                        <td style={{ padding: '10px', textAlign: 'center', fontWeight: '700' }}>{l.hours} sa</td>
                        <td style={{ padding: '10px', textAlign: 'center' }}>
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => toggleLessonCustomize(l.id)}
                            style={{ padding: '4px 8px', fontSize: '11px' }}
                          >
                            {l.customized ? 'Geri Al' : 'Özelleştir'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="note mt-16" style={{ background: '#fffbeb', borderColor: '#f59e0b', color: '#92400e' }}>
                  <strong>Toplam:</strong> {curriculumLessons.length} ders •
                  <strong>Toplam Saat:</strong> {curriculumLessons.reduce((s, l) => s + l.hours, 0)} sa •
                  Öğrenme tipi ve Holland türüne göre ders saatleri otomatik ayarlandı.
                </div>
              </div>
            )}

            {curriculumStudent && curriculumLessons.length === 0 && (
              <div className="schedule-empty mt-16">
                <p className="text-muted text-sm">Müfredat oluşturmak için "Müfredatı Oluştur" düğmesine tıklayın.</p>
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
