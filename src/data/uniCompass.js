// src/data/uniCompass.js
//
// Üniversitelerin "uyum pusulası" üzerindeki konumları.
// İki eksen (-10 ile +10 arası):
//   X (yatay) : Teknik/Mühendislik (-10)  <-->  Sosyal/Kültürel (+10)
//   Y (dikey) : Girişimci/Sektör (-10)    <-->  Akademik/Araştırma (+10)
//
// Konumlar, uyum testindeki soru temalarına göre elle belirlenmiştir:
// İTÜ -> saf mühendislik/sanayi, Boğaziçi -> sosyal/kültürel, Koç -> girişimci,
// Bilkent/ODTÜ -> akademik/araştırma vb.

export const COMPASS_LABELS = {
  top: 'AKADEMİK / ARAŞTIRMA ODAKLI',
  bottom: 'GİRİŞİMCİ / SEKTÖR ODAKLI',
  left: 'TEKNİK / MÜHENDİSLİK',
  right: 'SOSYAL / KÜLTÜREL',
};

// short: pusula üzerinde görünecek kısa etiket
export const UNI_COMPASS = {
  itu: { x: -9, y: -3, short: 'İTÜ' },
  ytu: { x: -7, y: -1, short: 'YTÜ' },
  odtu: { x: -5, y: 7, short: 'ODTÜ' },
  bilkent: { x: -2, y: 9, short: 'Bilkent' },
  hacettepe: { x: -3, y: 3, short: 'Hacettepe' },
  koc: { x: 0, y: -9, short: 'Koç' },
  sabanci: { x: 3, y: -6, short: 'Sabancı' },
  tobb: { x: -2, y: -6, short: 'TOBB ETÜ' },
  marmara: { x: 6, y: -1, short: 'Marmara' },
  bogazici: { x: 8, y: 3, short: 'Boğaziçi' },
};

// Uyum testi sonucunda en yüksek yüzdeye sahip (en uygun) üniversitenin anahtarını verir.
const getBestMatchKey = (percentageResults) => {
  if (!percentageResults || percentageResults.length === 0) return null;
  const best = percentageResults.reduce(
    (top, item) => (item.percent > (top?.percent ?? -1) ? item : top),
    null
  );
  return best?.key ?? null;
};

// "SEN" noktasının pusuladaki konumu.
//
// Nokta, test sonucunda birinci çıkan üniversiteye demirlenir; böylece pusulada
// "SEN" her zaman en uygun üniversiteye en yakın görünür.
//
// ESKİ DAVRANIŞ: Tüm üniversitelerin yüzdelere göre ağırlıklı ortalaması
// alınıyordu. Boğaziçi gibi sağda duran bir üniversite birinci olsa bile,
// soldaki üniversitelerin toplam ağırlığı merkezi sola çektiği için "SEN"
// noktası Hacettepe'nin yanına düşebiliyordu.
export const calculateUserPosition = (percentageResults) => {
  const bestKey = getBestMatchKey(percentageResults);
  const pos = bestKey ? UNI_COMPASS[bestKey] : null;
  return pos ? { x: pos.x, y: pos.y } : null;
};
