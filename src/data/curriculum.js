// src/data/curriculum.js
// MEB Türkiye Yüzyılı Maarif Modeli müfredatına göre 9-12. sınıf ders konuları.
// Kaynak: bilgenc.com (MEB 2025-2026 müfredatı), tymm.meb.gov.tr
// Yapı: grade -> subject -> [{ unit, topics: [] }]

export const CURRICULUM = {
  9: {
    'Matematik': [
      {
        unit: 'Sayılar',
        topics: [
          'Gerçek Sayıların Üslü ve Köklü Gösterimleri ile Yapılan İşlemler',
          'Gerçek Sayı Aralıkları ile Yapılan İşlemler',
          'Sayı Kümeleri ve İşlem Özellikleri',
          'İki Kare Farkı ve Tamkare Özdeşlikleri',
        ],
      },
      {
        unit: 'Nicelikler ve Değişimler',
        topics: [
          'Gerçek Sayılarda Tanımlı Doğrusal Fonksiyonlar ve Mutlak Değer Fonksiyonlarının Nitel Özellikleri',
          'Doğrusal Fonksiyonlarla İfade Edilen Denklem ve Eşitsizlikler',
        ],
      },
      {
        unit: 'Algoritma ve Bilişim',
        topics: [
          'Algoritma Temelli Problemler',
          'Mantık Bağlaçları ve Niceleyiciler',
        ],
      },
      {
        unit: 'Geometrik Şekiller',
        topics: [
          'Üçgende Açı ve Kenarla İlgili Özellikler',
          'Üçgende Açı Özellikleri Arasındaki İlişkiler',
          'Üçgende Kenar Özellikleri Arasındaki İlişkiler',
        ],
      },
      {
        unit: 'Eşlik ve Benzerlik',
        topics: [
          'Geometrik Dönüşümler',
          'Geometrik Şekillerin Yansıma',
          'Öteleme ve Dönme Dönüşümleri',
          'Üçgenlerde Eşlik ve Benzerlik Koşulları',
        ],
      },
      {
        unit: 'İstatistiksel ve Araştırma Süreci',
        topics: [
          'Tek Nicel Değişken İçeren İstatistiksel Problemi Oluşturma',
          'Verileri Toplama ve Analize Hazır Hâle Getirme',
          'Bulgulara Ulaşma ve Bulguları Yorumlama',
          'İstatistiksel Görsel, Özet, Sonuç, Yorum, Çıkarım veya Tahminleri Değerlendirme',
        ],
      },
      {
        unit: 'Veriden Olasılığa',
        topics: [
          'Olayların Olasılığını Deneysel ve Teorik Olarak İnceleme',
          'Olayların Deneysel ve Teorik Olasılığını İlişkilendirme',
        ],
      },
    ],
    'Fizik': [
      {
        unit: 'Fizik Bilimi ve Kariyer Keşfi',
        topics: [
          'Fizik Bilimi',
          'Fizik Biliminin Alt Dalları',
          'Fizik Bilimine Yön Verenler',
          'Fizik Bilimi İle İlgili Kariyer Keşfi',
        ],
      },
      {
        unit: 'Kuvvet ve Hareket',
        topics: [
          'Temel ve Türetilmiş Nicelikler',
          'Skaler ve Vektörel Nicelikler',
          'Vektörler',
          'Doğadaki Temel Kuvvetler',
          'Hareket ve Hareket Türleri',
        ],
      },
      {
        unit: 'Akışkanlar',
        topics: [
          'Basınç',
          'Sıvılarda Basınç',
          'Açık Hava Basıncı',
          'Kaldırma Kuvveti',
          'Bernoulli İlkesi',
        ],
      },
      {
        unit: 'Enerji',
        topics: [
          'İç Enerji, Isı ve Sıcaklık Arasındaki İlişki',
          'Isı, Öz Isı, Isı Sığası ve Sıcaklık Farkı Arasındaki İlişki',
          'Hâl Değişimi',
          'Isıl Denge',
          'Isı Aktarım Yolları',
          'Isı İletim Hızı',
        ],
      },
    ],
    'Kimya': [
      {
        unit: 'Etkileşim',
        topics: [
          'Günlük Hayatta Kimya',
          'Kimyasal Maddelerin Kullanımı ve Güvenlik',
          'Kimyanın Alt Disiplinleri',
          'Kimya Alanında Kariyer Olanakları',
          'Atom Teorileri ve Atomun Yapısı',
          'Atom Orbitalleri ve Elektron Dizilimi',
          'Periyodik Tabloda Yer Bulma',
          'Periyodik Özellikler',
        ],
      },
      {
        unit: 'Çeşitlilik',
        topics: [
          'Metalik Bağ',
          'İyonik Bağ',
          'Kovalent Bağ',
          'Lewis Nokta Yapısı',
          'Molekül Polarlığı ve Apolarlığı',
          'Bileşiklerin Adlandırılması',
          'Moleküller Arası Etkileşimler',
          'Katılar ve Özellikleri',
          'Sıvılar ve Özellikleri',
        ],
      },
      {
        unit: 'Sürdürülebilirlik',
        topics: [
          'Nanoparçacıklar ve Ekolojik Sürdürülebilirlik',
          'Metal Nanoparçacıklar',
          'Metal, Alaşım ve Metal Nanoparçacıkların Çevresel Etkileri',
          'Yeşil Kimyanın Atık Önleme İlkesi',
        ],
      },
    ],
    'Biyoloji': [
      {
        unit: 'Yaşam',
        topics: [
          'Biyolojinin Önemi',
          'Biyoloji Biliminin Gelişimindeki Dönüm Noktaları',
          'Bilimin Doğası, Bilimsel Araştırma Süreçleri, Bilim Etiği',
          'Canlıların Ortak Özellikleri',
          'Sınıflandırmada Temel Yaklaşımlar ve Modern Sınıflandırma',
          'Üç Üst Âlem (Domain) Sisteminde Yer Alan Canlılar ve Genel Özellikleri',
          'Biyoçeşitlilik',
        ],
      },
      {
        unit: 'Organizasyon',
        topics: [
          'Su',
          'Mineraller',
          'Karbonhidratlar',
          'Yağlar',
          'Proteinler',
          'Nükleik Asitler',
          'Vitaminler',
          'Prokaryot ve Ökaryot Hücre',
          'Hücre Zarı',
          'Sitoplazma ve Sitoplazmik Yapılar',
          'Organeller ve Çekirdek',
          'Hücre Zarından Madde Geçişleri',
          'Hücreden Doku, Organ ve Sistemlerin Organizasyonu',
        ],
      },
    ],
    'Türk Dili ve Edebiyatı': [
      {
        unit: 'Giriş',
        topics: [
          'Edebiyat Nedir?',
          'Edebiyatın Güzel Sanatlarla İlişkisi',
          'Edebiyatın Diğer Bilimlerle İlişkisi',
          'Metinlerin Sınıflandırılması',
          'İletişim Nedir?',
          'İletişim Öğeleri',
          'Gösterge Çeşitleri',
          'Düşünceyi Geliştirme Yolları',
          'Dil Nedir?',
          'Dilin İşlevleri',
          'Dil-Kültür İlişkisi',
          'Dilin Kullanımından Doğan Türler',
        ],
      },
      {
        unit: 'Hikaye (Öykü)',
        topics: [
          'Hikaye Nedir?',
          'Hikaye Türleri',
          'Hikayenin Tarihsel Gelişimi',
          'Yazım Kuralları',
          'Noktalama İşaretleri',
          'İsimler',
        ],
      },
      {
        unit: 'Şiir',
        topics: [
          'Şiir Nedir?',
          'Şiir Bilgisi',
          'Şiir Türleri',
          'Sıfatlar',
        ],
      },
      {
        unit: 'Masal / Fabl',
        topics: [
          'Masal Nedir?',
          'Fabl Nedir?',
          'Dinleme Türleri ve Etkili Dinlemenin İlkeleri',
          'Edatlar',
          'Bağlaçlar',
          'Ünlemler',
        ],
      },
      {
        unit: 'Roman',
        topics: [
          'Roman Nedir?',
          'Roman Türleri',
          'Romanda Bakış Açıları',
          'Romanın Yapı Unsurları',
          'Zamirler',
        ],
      },
      {
        unit: 'Tiyatro',
        topics: [
          'Tiyatro Nedir?',
          'Tiyatronun Yapı Unsurları',
          'Tiyatro Terimleri',
          'Geleneksel Türk Tiyatrosu',
          'Zarflar',
        ],
      },
      {
        unit: 'Biyografi / Otobiyografi',
        topics: [
          'Biyografi',
          'Otobiyografi',
          'CV / Öz Geçmiş',
          'Dilekçe Nedir?',
          'Tutanak Nedir?',
          'Fiil',
        ],
      },
      {
        unit: 'Mektup / E-Posta',
        topics: [
          'Mektup Nedir?',
          'Mektup Türleri',
          'E-Posta Nedir?',
        ],
      },
      {
        unit: 'Günlük / Blog',
        topics: [
          'Günlük Nedir?',
          'Blog Nedir?',
        ],
      },
    ],
    'Tarih': [
      {
        unit: 'Geçmişin İnşa Sürecinde Tarih',
        topics: [
          'Tarih Öğrenmenin Faydaları',
          'Tarihin Doğası',
          'Tarihsel Bilginin Üretim Süreci',
          'Tarih Araştırma ve Yazımında Dijitalleşme',
        ],
      },
      {
        unit: 'Eski Çağ Medeniyetleri',
        topics: [
          'Tarım Devriminin Eski Çağ Medeniyetlerindeki Yerleşmeye ve Ekonomiye Etkisi',
          'Eski Çağ Medeniyetlerinde Yönetim ve Ordu',
          'Eski Çağ Medeniyetlerinde Hukuk',
          'Eski Çağda İnançlar ile Bilim ve Sanat Anlayışları',
          'Türklerde Konargöçer Yaşam',
        ],
      },
      {
        unit: 'Orta Çağ Medeniyetleri',
        topics: [
          'Orta Çağda Yaşanan Kitlesel Göçler',
          'Orta Çağdaki Başlıca Devletlerin Yönetim ve Ordu Yapıları',
          'Orta Çağdaki Ticaret Yolları',
          'Orta Çağdaki Başlıca Medeniyet Havzalarında Bilim, Kültür ve Sanat',
        ],
      },
    ],
    'Coğrafya': [
      {
        unit: 'Coğrafyanın Doğası',
        topics: [
          'Coğrafya Biliminin Konusu ve Bölümleri',
          'Niçin Coğrafya Öğrenmeliyiz?',
          'Coğrafya Biliminin Gelişimi',
        ],
      },
      {
        unit: 'Mekansal Bilgi Teknolojileri',
        topics: [
          'Mekanın Aynası Haritalar',
          'Türkiyenin Coğrafi Konumu',
          'Mekânsal Bilgi Teknolojilerinin Bileşenleri',
        ],
      },
      {
        unit: 'Doğal Sistemler ve Süreçler',
        topics: [
          'Hava Olayları ve Günlük Hayata Etkileri',
          'İklim Sisteminin Bileşen ve Değişkenleri',
          'İklim Türleri',
          'İklim Sisteminde Yaşanan Değişiklikler',
        ],
      },
      {
        unit: 'Beşeri Sistemler ve Süreçler',
        topics: [
          'Nüfusun Tarihsel Değişimi ve Geleceği',
          'Nüfusun Dağılışı ve Hareketleri',
          'Demografik Dönüşüm ve Nüfus Piramitleri',
          'Nüfusla İlgili Fırsat, Sorun ve Politikalar',
        ],
      },
      {
        unit: 'Ekonomik Faaliyetler ve Etkileri',
        topics: [
          'Ekonomik Faaliyetleri Etkileyen Coğrafi Faktörler',
        ],
      },
      {
        unit: 'Afetler ve Sürdürülebilir Çevre',
        topics: [
          'Tehlike, Risk ve Afet',
          'Afet Türleri',
          'Bütüncül Afet Yönetimi',
        ],
      },
      {
        unit: 'Bölgeler, Ülkeler ve Küresel Bağlantılar',
        topics: [
          'Bölge ve Bölge Sınırı',
        ],
      },
    ],
    'İngilizce': [
      {
        unit: '1. Dönem',
        topics: [
          'Studying Abroad',
          'My Environment',
          'Movies',
          'Human in Nature',
          'Inspirational People',
        ],
      },
      {
        unit: '2. Dönem',
        topics: [
          'Bridging Cultures',
          'World Heritage',
          'Emergency and Health Problems',
          'Invitations and Celebrations',
          'Television and Social Media',
        ],
      },
    ],
    'Din Kültürü': [
      {
        unit: 'Allah-İnsan İlişkisi',
        topics: [
          'İnsan ve İnsanın Yaratılışı',
          'Doğruyu Arayan Bir Varlık Olarak İnsan',
          'İbadet ve Dua Eden Bir Varlık Olarak İnsan',
          'Kurandan Mesajlar',
        ],
      },
      {
        unit: 'İslamda İnanç Esasları',
        topics: [
          'İman ve İmanın mahiyeti',
          'İslamda İman Esasları',
          'İmanın Bireye ve Topluma Kazandırdıkları',
          'Kurandan Mesajlar',
        ],
      },
      {
        unit: 'İslamda İbadetler',
        topics: [
          'İslamda İbadetin Kapsamı',
          'İslamda Temel İbadetler',
          'İnsan ve İbadet',
          'Kurandan Mesajlar',
        ],
      },
      {
        unit: 'İslamda Ahlak İlkeleri',
        topics: [
          'İslamda Ahlakın Mahiyeti',
          'Ahlakın Temel Unsurları',
          'Ahlaki Tutum ve Davranışlar',
          'Kurandan Mesajlar',
        ],
      },
      {
        unit: 'Kurana Göre Hz. Muhammed (S.A.V)',
        topics: [
          'Hz. Muhammedin Beşerî ve Peygamberlik Yönü',
          'Hz. Muhammedin Örnekliği',
          'Kültürümüzde Hz. Muhammed ve Ehlibeyt Sevgisi',
          'Kurandan Mesajlar',
        ],
      },
    ],
  },

  10: {
    'Matematik': [
      {
        unit: 'Sayılar ve Olasılık',
        topics: [
          'Sayma ve Olasılık',
        ],
      },
      {
        unit: 'Cebir',
        topics: [
          'Fonksiyonlar',
          'Polinomlar',
          'İkinci Dereceden Denklemler',
        ],
      },
      {
        unit: 'Geometri',
        topics: [
          'Dörtgenler ve Çokgenler',
          'Katı Cisimler',
        ],
      },
    ],
    'Fizik': [
      {
        unit: 'Elektrik ve Manyetizma',
        topics: [
          'Elektrik Akımı',
          'Potansiyel Fark',
          'Direnç',
          'Ohm Yasası',
          'Eşdeğer Direnç',
          'İç Direnç',
          'Elektromotor Kuvvet',
          'Elektrik Enerjisi',
          'Elektriksel Güç',
          'Manyetizma',
        ],
      },
      {
        unit: 'Basınç ve Kaldırma Kuvveti',
        topics: [
          'Katı Basıncı',
          'Akışkan Basıncı',
          'Basınç Kuvveti',
          'Pascal Prensibi',
          'Bernoulli İlkesi',
          'Archimedes İlkesi',
          'Kaldırma Kuvveti',
        ],
      },
      {
        unit: 'Dalgalar',
        topics: [
          'Dalga ve Titreşim',
          'Dalga Hareketi',
          'Dalga Boyu, Periyot, Frekans',
          'Hız, Genlik',
          'Rezonans',
          'Ses Yüksekliği, Ses Şiddeti, Tını',
          'Yankı, Uğultu, Gürültü, Ses Kirliliği',
          'Deprem Dalgası',
        ],
      },
      {
        unit: 'Optik',
        topics: [
          'Aydınlanma Şiddeti, Işık Şiddeti, Işık Akısı',
          'Gölge ve Yarı Gölge',
          'Yansıma',
          'Kırılma ve Kırıcılık İndisi',
          'Snell Yasası',
          'Tam Yansıma ve Sınır Açısı',
          'Görünür Uzaklık',
        ],
      },
    ],
    'Kimya': [
      {
        unit: 'Kimyanın Temelleri',
        topics: [
          'Kimyanın Temel Kanunları',
          'Mol Kavramı',
          'Kimyasal Tepkimeler ve Denklemler',
          'Kimyasal Tepkimelerde Hesaplamalar',
        ],
      },
      {
        unit: 'Karışımlar',
        topics: [
          'Homojen ve Heterojen Karışımlar',
          'Ayrıştırma ve Saflaştırma Teknikleri',
        ],
      },
      {
        unit: 'Asitler ve Bazlar',
        topics: [
          'Asitler',
          'Asitler ve Bazların Tepkimeleri',
          'Hayatımızda Asitler ve Bazlar',
          'Tuzlar',
          'Yaygın Günlük Hayat Kimyasalları',
          'Gıdalar',
        ],
      },
    ],
    'Biyoloji': [
      {
        unit: 'Kalıtım',
        topics: [
          'Mitoz ve Eşeysiz Üreme',
          'Mayoz ve Eşeyli Üreme',
          'Kalıtım ve Biyolojik Çeşitlilik',
        ],
      },
      {
        unit: 'Ekoloji',
        topics: [
          'Ekosistem Ekolojisi',
          'Güncel Çevre Sorunları ve İnsan',
          'Doğal Kaynaklar',
          'Biyolojik Çeşitliliğin Korunması',
        ],
      },
    ],
    'Türk Dili ve Edebiyatı': [
      {
        unit: 'Giriş',
        topics: [
          'Edebiyat-Tarih İlişkisi',
          'Edebiyat-Din İlişkisi',
          'Türklerin Kullandığı Alfabeler',
          'Yazım Kuralları',
          'Noktalama İşaretleri',
        ],
      },
      {
        unit: 'Hikaye',
        topics: [
          'Halk Hikayesi',
          'Dede Korkut Hikayeleri',
          'Mesnevi',
          'Hikaye Nedir?',
          'Hikaye Türleri',
          'Fiilimsiler',
        ],
      },
      {
        unit: 'Şiir',
        topics: [
          'İslamiyetin Kabulünden Önceki Türk Edebiyatı',
          'Koşuk, Sagu, Sav',
          'Geçiş Dönemi Eserleri',
          'İlahi, Nefes, Koşma, Mani, Türkü',
          'Gazel, Kaside, Şarkı',
        ],
      },
      {
        unit: 'Destan / Efsane',
        topics: [
          'Destan Nedir?',
          'Destan Türleri ve Örnekleri',
          'Efsane Nedir?',
          'Efsane Örnekleri',
          'Dünya Destanları',
          'İslamiyet Öncesi ve Sonrası Türk Destanları',
          'Cumhuriyet Dönemi Yapma Destanları',
          'Sıfat Tamlamaları',
        ],
      },
      {
        unit: 'Roman',
        topics: [
          'Roman Nedir?',
          'Dünya Edebiyatında Roman',
          'Tanzimat Dönemi Türk Romanı',
          'Serveti Fünun Döneminde Roman',
          'Milli Edebiyat Döneminde Roman',
          'Cümle Çeşitleri',
        ],
      },
      {
        unit: 'Tiyatro',
        topics: [
          'Tiyatro Nedir?',
          'Geleneksel Türk Tiyatrosu',
          'Modern Türk Tiyatrosu',
        ],
      },
      {
        unit: 'Anı',
        topics: [
          'Anı Nedir?',
          'Serveti Fünun Dönemi Türk Edebiyatında Anı',
          'Cumhuriyet Dönemi Türk Edebiyatında Anı',
        ],
      },
      {
        unit: 'Haber Metni',
        topics: [
          'Haber Yazısı Nedir?',
          'Güncel Gazete ve Dergi Haberleri',
          'Genel Ağ Haberleri',
        ],
      },
      {
        unit: 'Gezi Yazısı',
        topics: [
          'Gezi Yazısı Nedir?',
          'Divan Edebiyatında Gezi Yazısı',
          'Cumhuriyet Edebiyatında Gezi Yazısı',
        ],
      },
    ],
    'Tarih': [
      {
        unit: 'Türkistan dan Türkiyeye',
        topics: [
          'Yerleşme ve Devletleşme Sürecinde Selçuklu Devleti',
          'Beylikten Devlete Osmanlı Siyaseti (1302-1453)',
          'Devletleşme Sürecinde Savaşçılar ve Askerler',
          'Beylikten Devlete Osmanlı Medeniyeti',
        ],
      },
      {
        unit: 'Cihan Devleti Osmanlı',
        topics: [
          'Dünya Gücü Osmanlı Devleti (1453-1595)',
          'Sultan ve Osmanlı Merkez Teşkilatı',
          'Klasik Çağda Osmanlı Toplum Düzeni',
        ],
      },
    ],
    'Coğrafya': [
      {
        unit: 'Yeryüzü Şekilleri',
        topics: [
          'Dünyanın Tektonik Oluşumu',
          'Jeolojik Zamanlar',
          'Türkiyenin Tektonizması',
          'İç Kuvvetler',
          'Kayaçlar ve Yeryüzü Şekilleri',
          'Dış Kuvvetler ve Yer Şekilleri',
          'Türkiyenin Dağları, Ovaları ve Platoları',
        ],
      },
      {
        unit: 'Su ve Toprak Kaynakları',
        topics: [
          'Yeryüzündeki Su Kaynakları (Okyanuslar, Denizler, Göller, Akarsular, Yeraltı Suları)',
          'Türkiyenin Su Kaynakları',
          'Yeryüzündeki Toprak Çeşitliliği',
          'Toprağın Oluşum Süreci',
          'Türkiyedeki Toprakların Dağılışı ve Kullanımı',
        ],
      },
      {
        unit: 'Nüfus ve Ekonomi',
        topics: [
          'Bitki Topluluklarının Sınıflandırılması ve Dağılışı',
          'Türkiyedeki Bitki Toplulukları',
          'Nüfus Özellikleri',
          'Dünya Nüfusunun Tarihsel Değişimi',
          'Nüfus Artış Hızı ile Kalkınma Arasındaki İlişki',
          'Nüfusun Dağılışı, Yoğunluğu ve Nüfus Piramitleri',
          'Türkiye Nüfusunun Dağılışı ve Yapısal Özellikleri',
          'Dünyada ve Türkiyede Göçler',
          'Ekonomik Faaliyetler',
          'Uluslararası Ulaşım Hatlarının Etkileri',
          'Afetlerin Oluşum Nedenleri, Dağılışı ve Etkileri',
        ],
      },
    ],
    'İngilizce': [
      {
        unit: '1. Dönem',
        topics: [
          'School Life',
          'Plans',
          'Legendary Figure',
          'Traditions',
          'Travel',
          'Helpful Tips',
          'Food and Festivals',
        ],
      },
      {
        unit: '2. Dönem',
        topics: [
          'Digital Era',
          'Modern Heroes and Heroines',
          'Shopping',
        ],
      },
    ],
    'Felsefe': [
      {
        unit: 'Felsefeyi Tanıma',
        topics: [
          'Felsefe Nedir?',
          'Felsefe Tanımları',
          'Düşünmenin Önemi ve Gerekliliği',
          'Felsefi Düşünce',
          'Felsefenin İnsan ve Toplum Hayatındaki Rolü',
        ],
      },
      {
        unit: 'Felsefe ile Düşünme',
        topics: [
          'Akıl Yürütme ve Argümantasyon',
          'Dili Doğru Kullanmanın Önemi',
          'Felsefi Soruların Nitelikleri',
          'Felsefi Soru Oluşturma',
          'Görüş ve Argümanların Analizi',
        ],
      },
      {
        unit: 'Varlık ve Bilgi Felsefesi',
        topics: [
          'Varlık Felsefesinin Konusu ve Problemleri',
          'Varlığın Hakikati ve Mahiyeti',
          'Bilgi Felsefesinin Konusu ve Problemleri',
          'Doğru Bilginin İmkanı ve Kaynağı',
          'Bilginin Sınırları ve Güvenirliliği',
        ],
      },
      {
        unit: 'Bilim ve Ahlak Felsefesi',
        topics: [
          'Bilim Felsefesi: Bilim ve Bilimsel Yöntem',
          'Bilimin Değeri ve Bilim-Felsefe İlişkisi',
          'Ahlak Felsefesi: İyi ve Kötü',
          'Özgürlük ve Sorumluluk',
          'Evrensel Ahlak Yasası',
        ],
      },
      {
        unit: 'Din, Siyaset ve Sanat Felsefesi',
        topics: [
          'Din Felsefesi: Tanrının Varlığı ile İlgili Görüşler',
          'Siyaset Felsefesi: Hak, Adalet, Özgürlük',
          'İktidarın Kaynağı ve İdeal Devlet Düzeni',
          'Sanat Felsefesi: Güzellik, Sanat, Sanat Eserinin Özellikleri',
        ],
      },
    ],
    'Din Kültürü': [
      {
        unit: 'Allah İnancı ve İnsan',
        topics: [
          'Allahın Varlığı ve Birliği',
          'Allahın İsim ve Sıfatları',
          'Kuranda İnsan ve Özellikleri',
          'İnsanın Allah ile İrtibatı',
          'Kuranda Gençler',
          'Genç Sahabiler',
        ],
      },
      {
        unit: 'Din ve Yaşam',
        topics: [
          'Din ve Aile',
          'Din, Kültür ve Sanat',
          'Din ve Çevre',
          'Din ve Sosyal Değişim',
          'Din ve Ekonomi',
          'Din ve Sosyal Adalet',
        ],
      },
      {
        unit: 'İslam Ahlakı',
        topics: [
          'İslam Ahlakının Konusu ve Gayesi',
          'İslam Ahlakının Kaynakları',
          'Dini Yorum Farklılıklarının Sebepleri',
          'İslam Düşüncesinde İtikadi ve Siyasi Yorumlar',
          'İslam Düşüncesinde Fıkhi Yorumlar (Hanefilik, Malikilik, Şafiilik, Hanbelilik, Caferilik)',
        ],
      },
    ],
  },

  11: {
    'Matematik': [
      {
        unit: 'Trigonometri',
        topics: [
          'Yönlü Açılar',
          'Trigonometrik Fonksiyonlar',
        ],
      },
      {
        unit: 'Analitik Geometri',
        topics: [
          'Doğrunun Analitik İncelemesi',
          'Modüler Aritmetik ve İşlemler',
        ],
      },
      {
        unit: 'Fonksiyonlarda Uygulamalar',
        topics: [
          'Fonksiyonlarla İlgili Uygulamalar',
          'İkinci Dereceden Fonksiyonlar ve Grafikleri',
          'Fonksiyonların Dönüşümleri',
        ],
      },
      {
        unit: 'Denklem ve Eşitsizlik Sistemleri',
        topics: [
          'İkinci Dereceden İki Bilinmeyenli Denklem Sistemleri',
          'İkinci Dereceden Bir Bilinmeyenli Eşitsizlikler ve Sistemleri',
        ],
      },
      {
        unit: 'Çember ve Daire',
        topics: [
          'Çemberin Temel Elemanları',
          'Çemberde Açılar',
          'Çemberde Teğet',
          'Dairenin Çevresi ve Alanı',
        ],
      },
      {
        unit: 'Uzay Geometrisi ve Olasılık',
        topics: [
          'Katı Cisimler',
          'Olasılık',
        ],
      },
    ],
    'Fizik': [
      {
        unit: 'Kuvvet ve Hareket',
        topics: [
          'Vektörler',
          'Bağıl Hareket',
          'Newtonun Hareket Yasaları',
          'Bir Boyutta Sabit İvmeli Hareket (Serbest Düşme, Limit Hız, Düşey Atış, Yatay Atış)',
          'İki Boyutta Sabit İvmeli Hareket (Eğik Atış)',
        ],
      },
      {
        unit: 'Enerji ve Momentum',
        topics: [
          'Hooke Yasası',
          'İtme ve Çizgisel Momentum',
          'Çizgisel Momentumun Korunumu',
          'Tork ve Denge',
          'Kütle Merkezi, Ağırlık Merkezi',
        ],
      },
      {
        unit: 'Elektrik ve Manyetizma',
        topics: [
          'Elektriksel Kuvvet ve Elektrik Alan',
          'Elektriksel Potansiyel Enerji ve Potansiyel',
          'Sığa (Kapasite)',
          'Manyetik Alan ve Manyetik Kuvvet',
          'Manyetik Akı ve Elektromotor Kuvveti',
          'Alternatif Akım, İndüktans, Kapasitans, Empedans, Rezonans',
          'İndüksiyon Akımı ve Özindüksiyon',
          'Transformatör',
        ],
      },
    ],
    'Kimya': [
      {
        unit: 'Modern Atom Teorisi',
        topics: [
          'Atomun Kuantum Modeli',
          'Periyodik Sistem ve Elektron Dizilimleri',
          'Periyodik Özellikler',
          'Yükseltgenme Basamakları',
        ],
      },
      {
        unit: 'Gazlar ve Çözeltiler',
        topics: [
          'Gazların Özellikleri ve Gaz Yasaları',
          'İdeal Gaz Yasası',
          'Gaz Karışımları ve Gerçek Gazlar',
          'Çözücü ve Çözünen Etkileşimleri',
          'Derisim Bilimleri',
          'Koligatif Özellikler',
          'Çözünürlük ve Çözünürlüğe Etki Eden Faktörler',
        ],
      },
      {
        unit: 'Kimyasal Tepkimeler ve Denge',
        topics: [
          'Tepkimelerde Isı Değişimi ve Oluşum Entalpisi',
          'Bağ Enerjileri',
          'Tepkime Hızları ve Hıza Etki Eden Faktörler',
          'Kimyasal Denge ve Dengeye Etki Eden Faktörler',
          'Sulu Çözelti Dengeleri',
        ],
      },
    ],
    'Biyoloji': [
      {
        unit: 'İnsan Fizyolojisi',
        topics: [
          'Denetleyici ve Düzenleyici Sistem',
          'Duyu Organları',
          'Destek ve Hareket Sistemi',
          'Sindirim Sistemi',
          'Dolaşım Sistemi',
          'Solunum Sistemi',
          'Üriner Sistem',
          'Üreme Sistemi ve Embriyonik Gelişim',
        ],
      },
      {
        unit: 'Ekoloji',
        topics: [
          'Komünite Ekolojisi',
          'Popülasyon Ekolojisi',
        ],
      },
    ],
    'Türk Dili ve Edebiyatı': [
      {
        unit: 'Giriş',
        topics: [
          'Edebiyat-Toplum İlişkisi',
          'Edebiyatın Sanat Akımları ile İlişkisi',
          'Yazım Kuralları',
          'Noktalama İşaretleri',
        ],
      },
      {
        unit: 'Hikaye',
        topics: [
          'Hikaye Nedir?',
          'Cumhuriyet Dönemi Hikaye (1923-1940)',
          'Cümlenin Öğeleri',
        ],
      },
      {
        unit: 'Şiir',
        topics: [
          'Şiir Nedir?',
          'Tanzimat Dönemi Şiir',
          'Servetifünun Şiir',
          'Saf Şiir Anlayışı',
          'Milli Edebiyat Döneminde Şiir',
          'Türk Dünyası Edebiyatında Şiir',
        ],
      },
      {
        unit: 'Makale',
        topics: [
          'Makale Nedir?',
          'Bilimsel Makale',
          'Edebi Makale',
        ],
      },
      {
        unit: 'Sohbet ve Fıkra',
        topics: [
          'Sohbet (Söyleşi) Nedir?',
          'Fıkra (Köşe Yazısı) Nedir?',
          'Cumhuriyet Öncesi ve Döneminde Sohbet ve Fıkra',
        ],
      },
      {
        unit: 'Roman',
        topics: [
          'Roman Nedir?',
          'Cumhuriyet Dönemi Romanı',
          'Dünya Edebiyatında Roman',
          'Anlatım Bozukluğu',
        ],
      },
      {
        unit: 'Tiyatro',
        topics: [
          'Tiyatro Nedir?',
          'Cumhuriyet Döneminde Tiyatro',
          'Dünya Edebiyatında Tiyatro',
        ],
      },
      {
        unit: 'Eleştiri',
        topics: [
          'Eleştiri Nedir?',
          'Cumhuriyet Döneminde Eleştiri',
          'Cumhuriyet Öncesi Dönemde Eleştiri',
        ],
      },
      {
        unit: 'Mülakat / Röportaj',
        topics: [
          'Mülakat Nedir?',
          'Röportaj Nedir?',
          'Cumhuriyet Öncesi ve Döneminde Mülakat ve Röportaj',
        ],
      },
    ],
    'Tarih': [
      {
        unit: 'Değişen Dünya Dengeleri',
        topics: [
          'Değişen Dünya Dengeleri Karşısında Osmanlı Siyaseti',
          'Değişim Çağında Avrupa ve Osmanlı',
          'Uluslararası İlişkilerde Denge Stratejisi',
        ],
      },
      {
        unit: 'Devrimler ve Değişim',
        topics: [
          'Devrimler Çağında Değişen Devlet-Toplum İlişkileri',
          'Sermaye ve Emek',
          '19. ve 20. Yüzyılda Değişen Gündelik Hayat',
        ],
      },
    ],
    'Coğrafya': [
      {
        unit: 'Doğal Kaynaklar ve Nüfus',
        topics: [
          'Biyoçeşitlilik',
          'Madde Döngüleri ve Enerji Akışı',
          'Su Ekosistemleri',
          'Nüfus Politikaları ve Türkiye',
          'Nüfus Projeksiyonları',
          'Şehirlerin Fonksiyonel Özellikleri ve Etki Alanları',
          'Türkiye Şehirleri ve Kır Yerleşme Tipleri',
        ],
      },
      {
        unit: 'Ekonomi ve Çevre',
        topics: [
          'Doğal ve Beşeri Unsurların Üretim, Dağıtım ve Tüketim Üzerindeki Etkisi',
          'Türkiyenin Doğal Kaynakları ve Ekonomi Politikaları',
          'Türkiye Ekonomisinin Sektörel Dağılımı',
          'Türkiyede Tarım, Hayvancılık, Ormancılık, Madenler, Enerji, Sanayi',
          'Küresel Ticaret ile Hammadde, Üretim ve Pazar İlişkisi',
          'Turizm Faaliyetlerinin Rolü',
          'Bölgesel ve Küresel Örgütler',
        ],
      },
      {
        unit: 'Kültür ve Sürdürülebilirlik',
        topics: [
          'İlk Kültür Merkezleri',
          'Medeniyetlerin Merkezi Türkiye',
          'Kültür Bölgeleri ve Türk Kültürü',
          'Çevre Sorunları ve Doğal Kaynak Kullanımı',
          'Arazi Kullanımının Çevre Üzerindeki Etkileri',
          'Atıklardan Korunma Yöntemleri ve Geri Dönüşüm',
          'Doğal Kaynakların Sürdürülebilir Kullanımı',
        ],
      },
    ],
    'İngilizce': [
      {
        unit: '1. Dönem',
        topics: [
          'Future Jobs',
          'Hobbies and Skills',
          'Hard Times',
          'What a Life',
          'Back to the Past',
        ],
      },
      {
        unit: '2. Dönem',
        topics: [
          'Open Your Heart',
          'Facts from Turkey',
          'Sports',
          'My Friends',
          'Values and Norms',
        ],
      },
    ],
    'Din Kültürü': [
      {
        unit: 'Dünya ve Ahiret',
        topics: [
          'Varoluşun ve Hayatın Anlamı',
          'Ahiret Alemi',
          'Ahirete Uğurlama (Vasiyet, Borç, Tekfin, Cenaze Namazı, Taziye, Dua, Hayır)',
        ],
      },
      {
        unit: 'Kurana Göre Hz. Muhammed',
        topics: [
          'Hz. Muhammedin Şahsiyeti',
          'Hz. Muhammedin Peygamberlik Yönü',
          'Hz. Muhammede Bağlılık ve İtaat',
        ],
      },
      {
        unit: 'Kuranda Bazı Kavramlar',
        topics: [
          'Hidayet, İhsan, İhlas, Takva, Sırat-ı Müstakim, Cihat, Salih Amel',
        ],
      },
      {
        unit: 'İnanç ve Dinler',
        topics: [
          'İnançla İlgili Felsefi Yaklaşımlar',
          'Yeni Dini Hareketler',
          'Yahudilik',
          'Hıristiyanlık',
        ],
      },
    ],
  },

  12: {
    'Matematik': [
      {
        unit: 'Fonksiyonlar ve Diziler',
        topics: [
          'Üstel Fonksiyon',
          'Logaritmik Fonksiyon',
          'Üstel ve Logaritmik Denklemler ile Eşitsizlikler',
          'Diziler',
          'Trigonometri',
          'Analitik Düzlemde Temel Dönüşümler',
        ],
      },
      {
        unit: 'Limit ve Türev',
        topics: [
          'Limit',
          'Süreklilik',
          'Türev',
          'Anlık Değişim Oranı ve Türev',
          'Türevin Uygulamaları',
          'Belirsiz İntegral',
        ],
      },
      {
        unit: 'Analitik Geometri',
        topics: [
          'Çemberin Analitik İncelemesi',
        ],
      },
    ],
    'Fizik': [
      {
        unit: 'Çembersel ve Harmonik Hareket',
        topics: [
          'Çizgisel Hız, Açısal Hız',
          'Merkezcil Kuvvet ve İvme',
          'Eylemsizlik Momenti ve Açısal Momentum',
          'Kütle Çekim Kuvveti',
          'Harmonik Hareket: Uzanım, Genlik, Geri Çağırıcı Kuvvet',
          'Yay Sarkacı ve Basit Sarkaç',
        ],
      },
      {
        unit: 'Dalga Mekaniği',
        topics: [
          'Girişim, Kırınım',
          'Doppler Olayı',
          'Elektromanyetik Dalga ve Spektrum',
        ],
      },
      {
        unit: 'Modern Fizik',
        topics: [
          'Atom Fiziğine Giriş ve Radyoaktivite',
          'Bohr Atom Teorisi, Enerji Seviyesi, Uyarılma, İyonlaşma',
          'Büyük Patlama, Alt Parçacık, Antimadde',
          'Fisyon ve Füzyon',
          'Özel Görelilik',
          'Fotoelektrik Olayı, Compton Olayı, de Broglie Dalga Boyu',
          'Modern Fiziğin Teknolojideki Uygulamaları (Görüntüleme, Yarı İletken, LED, Güneş Pili, Nanoteknoloji, LASER)',
        ],
      },
    ],
    'Kimya': [
      {
        unit: 'Kimya ve Elektrik',
        topics: [
          'İndirgenme Yükseltgenme Tepkimelerinde Elektrik Akımı',
          'Elektrotlar ve Elektrokimyasal Hücreler',
          'Elektrot Potansiyelleri',
          'Kimyasallardan Elektrik Üretimi',
          'Elektroliz',
          'Korozyon',
        ],
      },
      {
        unit: 'Karbon Kimyası',
        topics: [
          'Anorganik ve Organik Bileşikler',
          'Doğada Karbon',
          'Lewis Formülleri, Hibritleşme, Molekül Geometrisi',
          'Hidrokarbonlar',
          'Fonksiyonel Gruplar',
          'Alkoller, Eterler, Karbonil Bileşikleri',
          'Karboksilik Asitler, Esterler',
        ],
      },
      {
        unit: 'Enerji Kaynakları',
        topics: [
          'Fosil Yakıtlar',
          'Alternatif Enerji Kaynakları',
        ],
      },
    ],
    'Biyoloji': [
      {
        unit: 'Genetik ve Enerji',
        topics: [
          'Nükleik Asitler',
          'Protein Sentezi',
          'Genetik Uygulamaları',
          'Fotosentez ve Kemosentez',
          'Solunum',
          'Fotosentez ve Solunumun Karşılaştırılması',
        ],
      },
      {
        unit: 'Bitkiler ve Çevre',
        topics: [
          'Bitkisel Yapılar',
          'Bitkisel Hormonlar',
          'Bitkilerde Madde Taşınması',
          'Bitkilerde Üreme',
          'Canlılar ve Çevre',
        ],
      },
    ],
    'Türk Dili ve Edebiyatı': [
      {
        unit: 'Giriş',
        topics: [
          'Edebiyat-Felsefe İlişkisi',
          'Edebiyat-Psikoloji İlişkisi',
          'Dilin Tarihsel Değişim Sebepleri',
          'Türkçenin Önemli Sözlükleri',
          'Yazım Kuralları',
          'Noktalama İşaretleri',
        ],
      },
      {
        unit: 'Hikaye',
        topics: [
          '1960 Sonrası Cumhuriyet Dönemi Hikaye',
          'Küçürek (Minimal) Hikaye',
          'Kelimede Anlam',
        ],
      },
      {
        unit: 'Şiir',
        topics: [
          'Cumhuriyet Dönemi Saf Şiir Anlayışı',
          'Toplumcu Eğilimleri Yansıtan Şiir',
          'Milli Edebiyat Anlayışını Yansıtan Şiir',
          'Garip Akımı Şiiri',
          'İkinci Yeni Şiiri',
          'Dini ve Metafizik Anlayış Öne Çıkaran Şiir',
          '1960 Sonrası Toplumcu Şiir',
          '1980 Sonrası Türk Şiiri',
          'Cumhuriyet Sonrası Halk Şiiri',
        ],
      },
      {
        unit: 'Roman',
        topics: [
          'Cumhuriyet Dönemi Türk Romanı (1923-1950)',
          'Cumhuriyet Dönemi Türk Romanı (1950-1980)',
          '1980 Sonrası Türk Romanı',
          'Türk Dünyası ve Dünya Edebiyatında Roman',
          'Paragrafta Anlam',
        ],
      },
      {
        unit: 'Tiyatro',
        topics: [
          '1950 Sonrası Türk Tiyatrosu',
        ],
      },
      {
        unit: 'Deneme',
        topics: [
          'Deneme Nedir?',
          'Dünya Edebiyatında Deneme',
          'Cumhuriyet Dönemi Denemesi',
        ],
      },
      {
        unit: 'Söylev (Nutuk)',
        topics: [
          'Söylev (Nutuk) Nedir?',
          'Cumhuriyet Dönemi Söylevi',
          'İslamiyet Öncesi ve Sonrası Türk Söylevi',
        ],
      },
    ],
    'Coğrafya': [
      {
        unit: 'Doğal ve Beşeri Sistemler',
        topics: [
          'Ekstrem Doğa Olayları',
          'Doğal Sistemlerdeki Değişimlerin Geleceğe Etkisi',
          'Şehirleşme, Göç ve Sanayi İlişkisi',
          'Türkiyedeki Bölgesel Kalkınma Projeleri',
          'Ulaşım Sistemlerinin Gelişimi',
          'Dünya Ticaret Merkezleri ve Türkiye',
          'Türkiyenin Doğal ve Kültürel Değerleri',
        ],
      },
      {
        unit: 'Küresel İlişkiler',
        topics: [
          'Türkiyenin Turizm Potansiyeli ve Politikaları',
          'Kıtaların, Okyanusların ve Ülkelerin Konumunun Önemi',
          'Türkiyenin Jeopolitiği ve Türk Kültür Bölgeleri',
          'Gelişmişlik Seviyelerine Göre Ülkeler',
          'Ülkelerin Ekonomik ve Doğal Kaynak Özellikleri',
          'Enerji Taşımacılığı',
          'Sıcak Çatışma Bölgeleri',
          'Sürdürülebilirlik ve Doğal-Kültürel Mirasın Korunması',
        ],
      },
    ],
    'İngilizce': [
      {
        unit: '1. Dönem',
        topics: [
          'Music',
          'Friendship',
          'Human Rights',
          'Coming Soon',
          'Psychology',
        ],
      },
      {
        unit: '2. Dönem',
        topics: [
          'Favors',
          'News Stories',
          'Alternative Energy',
          'Technology',
          'Manners',
        ],
      },
    ],
    'Din Kültürü': [
      {
        unit: 'İslam ve Bilim',
        topics: [
          'Din-Bilim İlişkisi',
          'İslam Medeniyetinde Bilim ve Düşüncenin Gelişimi',
          'Müslümanların Bilim Alanındaki Öncü Çalışmaları',
        ],
      },
      {
        unit: 'Anadoluda İslam',
        topics: [
          'Türklerin Müslüman Olmaları',
          'İslam Anlayışının Oluşmasında Etkili Şahsiyetler',
          'Ebu Hanife, Maturidi, Şafii, Eşari, Ahmet Yesevi, Mevlana, Ahi Evran, Hacı Bektaş, Yunus Emre',
        ],
      },
      {
        unit: 'Tasavvuf ve Güncel Meseleler',
        topics: [
          'Tasavvufi Düşüncenin Oluşumu ve Ahlaki Boyutu',
          'Tasavvufi Yorumlar (Yesevilik, Kadirilik, Mevlevilik, Nakşibendilik, Alevilik-Bektaşilik)',
          'İktisadi Hayat, Gıda ve Bağımlılık, Sağlık ve Tıpla İlgili Meseleler',
          'Hint ve Çin Dinleri (Hinduizm, Budizm, Konfüçyanizm, Taoizm)',
        ],
      },
    ],
  },
};

// Her sınıf seviyesi için mevcut ders listesi (sıralı)
export const SUBJECTS_BY_GRADE = {
  9: ['Matematik', 'Fizik', 'Kimya', 'Biyoloji', 'Türk Dili ve Edebiyatı', 'Tarih', 'Coğrafya', 'İngilizce', 'Din Kültürü'],
  10: ['Matematik', 'Fizik', 'Kimya', 'Biyoloji', 'Türk Dili ve Edebiyatı', 'Tarih', 'Coğrafya', 'İngilizce', 'Felsefe', 'Din Kültürü'],
  11: ['Matematik', 'Fizik', 'Kimya', 'Biyoloji', 'Türk Dili ve Edebiyatı', 'Tarih', 'Coğrafya', 'İngilizce', 'Din Kültürü'],
  12: ['Matematik', 'Fizik', 'Kimya', 'Biyoloji', 'Türk Dili ve Edebiyatı', 'Coğrafya', 'İngilizce', 'Din Kültürü'],
};

// Konu durumlarının etiket ve renk eşlemesi
export const TOPIC_STATUS = {
  not_started: { label: 'İşlenmedi', color: '#9ca3af' },
  in_progress: { label: 'İşleniyor', color: '#3b82f6' },
  done: { label: 'Bitti', color: '#10b981' },
  missing: { label: 'Eksik', color: '#ef4444' },
};
