// src/views/TeacherPanelView.jsx

import React, { useState, useEffect, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { supabase } from '../lib/supabaseClient';
import { PROFESSIONS_DATABASE } from '../constants/professionsData';
import { PageHeader } from '../components/PageHeader';
import { StudyProgramView } from './StudyProgramView';
import {
  FaArrowDown,
  FaArrowUp,
  FaBan,
  FaBook,
  FaBullhorn,
  FaCalendarAlt,
  FaBullseye,
  FaChalkboardTeacher,
  FaChartBar,
  FaChartPie,
  FaClipboardList,
  FaFileExcel,
  FaLightbulb,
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

  // Ders programı oluşturucu state'leri
  const [programStudentId, setProgramStudentId] = useState('');

  // Yeni Sınıf Form State'leri
  const [newClassName, setNewClassName] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [capacity, setCapacity] = useState(30);
  const [description, setDescription] = useState('');
  const [newClassGrade, setNewClassGrade] = useState(9);

  // Öğrenci Ekleme ve Arama State'leri
  const [studentEmail, setStudentEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  // Sınıf geneli özet (Holland dağılımı, hedefler, uyum oranları)
  const classStats = useMemo(
    () => computeClassStats(students, classStudentData, allDepartments),
    [students, classStudentData, allDepartments]
  );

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
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('class_id', classId)
      .eq('role', 'student');

    if (error) {
      console.error('Öğrenciler çekilirken hata oluştu:', error.message);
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
    setProgramStudentId('');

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

    setLoading(false);
  };

  // Seçilen Öğrencinin Detaylı Verilerini, Test Sonuçlarını ve Notlarını Çekme
  const fetchStudentData = async (studentId) => {
    setLoading(true);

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
        grade: parseInt(newClassGrade, 10) || null,
      }]);

    if (!error) {
      setMessage('Sınıf başarıyla oluşturuldu!');
      setNewClassName('');
      setSchoolName('');
      setCapacity(30);
      setDescription('');
      setNewClassGrade(9);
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
          className="note flex-between mb-16"
          style={{ color: isSuccessMessage ? 'var(--success)' : 'var(--danger)' }}
        >
          <span>{message}</span>
          <button className="btn btn-ghost btn-sm" onClick={() => setMessage('')}><FaTimes /></button>
        </div>
      )}

      {/* Ana Grid Düzeni */}
      <div className="grid-auto grid-2">
        {/* SOL KOLON: Sınıf Oluşturma ve Sınıf Listesi */}
        <div className="grid-auto">
          {/* Yeni Sınıf Oluştur Kartı */}
          <div className="panel">
            <h4 className="panel-title"><FaBook /> Yeni Sınıf Oluştur</h4>
            <div className="grid-auto">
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
                <label className="field-label">Sınıf Düzeyi:</label>
                <select
                  value={newClassGrade}
                  onChange={(e) => setNewClassGrade(e.target.value)}
                >
                  <option value={9}>9. Sınıf</option>
                  <option value={10}>10. Sınıf</option>
                  <option value={11}>11. Sınıf</option>
                  <option value={12}>12. Sınıf</option>
                </select>
              </div>
              <div className="field">
                <label className="field-label">Kapasite:</label>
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

          {/* Sınıflarım Listesi Kartı */}
          <div className="panel">
            <h4 className="panel-title"><FaClipboardList /> Sınıflarım</h4>
            {classes.length === 0 ? (
              <p className="text-muted text-sm text-center">Henüz kayıtlı sınıfınız bulunmuyor.</p>
            ) : (
              <div className="grid-auto">
                {classes.map((c) => (
                  <div
                    key={c.id}
                    className="list-row flex-between"
                    onClick={() => fetchStudents(c.id)}
                    style={selectedClass === c.id ? { borderColor: 'var(--accent)', background: 'var(--accent-soft)' } : undefined}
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

        {/* SAĞ KOLON: Öğrenci Yönetimi ve Detaylı Koçluk Analizi */}
        <div>
          {selectedClass ? (
            <div className="grid-auto">
              {/* Sınıf Öğrencileri Başlık ve Ekleme Paneli */}
              <h4 className="block-title"><FaUserGraduate /> Sınıf Öğrencileri</h4>

              <div className="toolbar">
                <div className="field">
                  <input
                    type="text"
                    placeholder="Öğrenci ara..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <div className="field">
                  <input
                    type="email"
                    placeholder="Öğrenci e-postası..."
                    value={studentEmail}
                    onChange={(e) => setStudentEmail(e.target.value)}
                  />
                </div>
                <button className="btn btn-primary" onClick={addStudent} disabled={loading}>
                  <FaPlus /> Ekle
                </button>
              </div>

              {/* Öğrenci Listesi ve Seçilen Öğrenci Detay Paneli */}
              <div className={selectedStudent ? 'grid-auto grid-2' : 'grid-auto'}>
                {/* Öğrenci Listesi */}
                <div className="panel">
                  {filteredStudents.length === 0 ? (
                    <p className="text-muted text-sm text-center">
                      Bu sınıfta öğrenci bulunamadı veya arama sonucu eşleşmedi.
                    </p>
                  ) : (
                    <div className="grid-auto">
                      {filteredStudents.map((s) => (
                        <div
                          key={s.id}
                          className="list-row flex-between"
                          onClick={() => fetchStudentData(s.id)}
                          style={selectedStudent === s.id ? { borderColor: 'var(--violet)', background: 'var(--violet-soft)' } : undefined}
                        >
                          <div>
                            <div className="td-strong">{s.name || 'İsimsiz Öğrenci'}</div>
                            <div className="text-muted text-sm">{s.email}</div>
                          </div>
                          <button
                            onClick={(e) => { e.stopPropagation(); removeStudent(s.id); }}
                            title="Sınıftan Çıkar"
                            className="btn btn-ghost btn-sm"
                          >
                            <FaTimes />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Seçilen Öğrenci Detay, Hedef, Test ve Koçluk Notları Paneli */}
                {selectedStudent && (
                  <div className="grid-auto">
                    {/* Hedef Kartı */}
                    <div className="panel">
                      <h4 className="panel-title">
                        <FaBullseye /> {selectedStudentProfile?.name || 'Öğrenci'} - Hedef Kartı
                      </h4>
                      <div className="grid-auto grid-2">
                        <div className="stat-tile">
                          <div className="stat-label">Hedef Üniversite</div>
                          <div className="stat-value">
                            {selectedStudentProfile?.target_university || 'Belirtilmemiş'}
                          </div>
                        </div>
                        <div className="stat-tile">
                          <div className="stat-label">Hedef Meslek</div>
                          <div className="stat-value text-accent">
                            {selectedStudentProfile?.target_department || 'Belirtilmemiş'}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Test Sonuçları & Uyum Analizi */}
                    <div className="panel">
                      <h4 className="panel-title"><FaChartBar /> Test Sonuçları & Uyum Analizi</h4>

                      {studentData && Object.keys(studentData).length > 0 ? (
                        <div className="grid-auto">
                          <div className="stat-tile">
                            <div className="stat-label">Holland Baskın Tip</div>
                            <div className="stat-value">
                              {studentData.holland_result?.top1
                                ? `${hollandTypeName(studentData.holland_result.top1)} (${studentData.holland_result.top1})`
                                : 'Henüz test verisi bulunmuyor'}
                            </div>
                          </div>

                          {selectedStudentProfile?.target_department && studentData.holland_result ? (
                            (() => {
                              const analysis = analyzeCompatibility(studentData.holland_result.top1, selectedStudentProfile.target_department);
                              if (analysis) {
                                return (
                                  <div className="chip" style={{ borderColor: analysis.color }}>
                                    <div className="flex-between mb-16">
                                      <strong style={{ color: analysis.color, display: 'inline-flex', alignItems: 'center', gap: '5px' }}><FaLightbulb /> Sistem AI Analizi</strong>
                                      <span
                                        className="tag"
                                        style={{ background: analysis.color, color: 'var(--text-on-accent)', borderColor: 'transparent' }}
                                      >
                                        {analysis.status}
                                      </span>
                                    </div>
                                    <div>{analysis.message}</div>
                                  </div>
                                );
                              }
                              return null;
                            })()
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

                    {/* Tercih Listesi (Öğretmen Düzenleyebilir) */}
                    <div className="panel">
                      <h4 className="panel-title"><FaListOl /> Tercih Listesi ({favDraft.length})</h4>
                      <p className="text-muted text-sm">
                        Öğrencinin tercih sırasını düzenleyebilirsiniz. Üstteki bölümler daha yüksek önceliklidir.
                      </p>

                      {favDraft.length === 0 ? (
                        <p className="text-muted text-sm mt-8">Öğrencinin tercih listesi boş.</p>
                      ) : (
                        <div className="grid-auto mt-8">
                          {favDraft.map((id, index) => {
                            const dept = allDepartments.find((d) => d.id === id);
                            return (
                              <div key={id} className="list-row flex-between" style={{ padding: '10px 14px' }}>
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
                                    className="btn btn-ghost btn-sm"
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

                      {/* Tercih listesine bölüm ekleme */}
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
                        <div className="grid-auto">
                          {deptSearchResults.length === 0 ? (
                            <p className="text-muted text-sm">Eşleşen bölüm bulunamadı.</p>
                          ) : (
                            deptSearchResults.slice(0, 8).map((d) => (
                              <div key={d.id} className="list-row flex-between" style={{ padding: '10px 14px' }}>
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

                      <button className="btn btn-primary mt-16" onClick={saveFavorites} disabled={savingFav}>
                        <FaSave /> {savingFav ? 'Kaydediliyor...' : 'Tercih Listesini Kaydet'}
                      </button>
                    </div>

                    {/* Koçluk Notları Bölümü */}
                    <div className="panel">
                      <h4 className="panel-title"><FaStickyNote /> Koçluk Notları & Görüşmeler</h4>
                      <textarea
                        placeholder="Öğrenci hakkında özel koçluk notu yazın..."
                        value={newNoteText}
                        onChange={(e) => setNewNoteText(e.target.value)}
                      />
                      <button className="btn btn-primary btn-sm mt-8" onClick={addTeacherNote}>
                        Notu Kaydet
                      </button>

                      <div className="grid-auto mt-16">
                        {studentNotes.length === 0 ? (
                          <p className="text-muted text-sm text-center">Bu öğrenci için henüz not eklenmemiş.</p>
                        ) : (
                          studentNotes.map((n) => (
                            <div key={n.id} className="chip">
                              <div style={{ whiteSpace: 'pre-wrap' }}>{n.note}</div>
                              <div className="flex-between mt-8 text-faint text-sm">
                                <span>{new Date(n.created_at).toLocaleString('tr-TR')}</span>
                                <button className="btn btn-ghost btn-sm" onClick={() => deleteTeacherNote(n.id)}>
                                  <FaTrash /> Sil
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Sınıf Analitiği & Özet */}
              <div className="panel">
                <div className="flex-between mb-16">
                  <h4 className="panel-title" style={{ margin: 0 }}><FaChartPie /> Sınıf Analitiği & Özet</h4>
                  <button className="btn btn-outline btn-sm" onClick={exportClassToExcel}>
                    <FaFileExcel /> Excel'e Aktar
                  </button>
                </div>

                <div className="grid-auto grid-4">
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

              {/* Sınıfa Duyuru & Toplu Öneri */}
              <div className="panel">
                <h4 className="panel-title"><FaBullhorn /> Sınıfa Duyuru & Toplu Öneri</h4>
                <p className="text-muted text-sm">
                  Gönderdiğiniz mesajlar öğrencilerin "Sınıfım" sayfasındaki öğretmen notları alanında görünür.
                </p>
                <div className="field mt-8">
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
                  className="btn btn-primary btn-sm mt-8"
                  onClick={sendAnnouncement}
                  disabled={sendingAnnouncement}
                >
                  <FaBullhorn /> {sendingAnnouncement ? 'Gönderiliyor...' : 'Gönder'}
                </button>
              </div>

              {/* Ders Çalışma Programı Oluşturucu (PDR aracı) */}
              {(() => {
                const cls = classes.find((c) => c.id === selectedClass);
                const classGrade = cls?.grade || 9;
                const programStudent = students.find((s) => s.id === programStudentId) || null;
                const programHolland = classStudentData.find(
                  (r) => r.student_id === programStudentId
                )?.holland_result?.top1 || null;

                return (
                  <div className="panel">
                    <h4 className="panel-title"><FaCalendarAlt /> Ders Çalışma Programı Oluştur</h4>
                    <p className="text-muted text-sm">
                      Seçtiğiniz öğrencinin sınıf düzeyi ({classGrade}. sınıf) ve başlangıç
                      tarihine göre MEB müfredatından otomatik program üretilir. Öğrenci Holland
                      kariyer testini çözmüşse, programa kişiselleştirilmiş kariyer adımları da eklenir.
                    </p>

                    <div className="field mt-8">
                      <label className="field-label">Öğrenci Seçin (kariyer adımları için)</label>
                      <select
                        value={programStudentId}
                        onChange={(e) => setProgramStudentId(e.target.value)}
                      >
                        <option value="">-- Sınıf geneli (kariyer adımı yok) --</option>
                        {students.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name || s.email}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="mt-16">
                      <StudyProgramView
                        embedded
                        initialGrade={classGrade}
                        initialStudentName={programStudent?.name || ''}
                        hollandType={programHolland}
                      />
                    </div>
                  </div>
                );
              })()}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-icon"><FaClipboardList /></div>
              <h3 className="empty-title">Sınıf Seçilmedi</h3>
              <p className="text-muted">
                Öğrencileri, hedef analizlerini ve koçluk notlarını görüntülemek için sol taraftaki listeden bir sınıf seçin.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
