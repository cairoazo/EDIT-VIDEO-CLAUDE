// Timeline lirik — tukar masa (bar) di sini bila dah ada lagu sebenar.
// 70 BPM, 4/4 → 1 bar = 3.4286s. Setiap baris lirik = 1 bar.
export const BPM = 70;
export const BAR = (60 / BPM) * 4;
export const FPS = 30;

// [bar, section, teks]
export const LINES = [
  [1, 'intro', 'Di hujung malam aku bertanya,'],
  [2, 'intro', 'Pada siapa harus kuluahkan luka?'],
  [3, 'intro', 'Langit membisu, bumi menjadi saksi,'],
  [4, 'intro', 'Betapa jauhnya aku daripada Ilahi.'],
  [5, 'pre', 'Berapa lama harus kuberlari,'],
  [6, 'pre', 'Mengejar sesuatu yang pasti pergi?'],
  [7, 'pre', 'Jika dunia akhirnya kutinggalkan,'],
  [8, 'pre', 'Apa yang tinggal sebagai bekalan?'],
  [9, 'chorus', 'Ya Rabb, dengarkah rintihan ini?'],
  [10, 'chorus', 'Jiwa yang karam mencari kembali.'],
  [11, 'chorus', 'Aku tersesat dalam ciptaan-Mu,'],
  [12, 'chorus', 'Hingga terlupa jalan menuju-Mu.'],
  [13, 'chorus', 'Jika taubat masih punya ruang,'],
  [14, 'chorus', 'Jangan biarkan hatiku menghilang.'],
  [15, 'chorus', 'Biar gugur segala kemegahan,'],
  [16, 'chorus', 'Asalkan Kau terima kepulangan.'],
  [17, 'outro', 'Dan jika malam ini menjadi malam terakhirku...'],
  [18, 'outro', 'Biarlah nama-Mu menjadi lafaz terakhir'],
  [19, 'outro', 'yang kupeluk dalam kalbu.'],
];

export const GOLD = ['ilahi', 'ya', 'rabb', 'taubat', 'kembali', 'menuju-mu', 'kepulangan', 'nama-mu', 'kalbu', 'ciptaan-mu'];

export const DURATION = 20 * BAR + 1.6; // ~70s

// Pecahkan setiap baris kepada perkataan bermasa
export function buildWords() {
  return LINES.map(([bar, section, text], i) => {
    const start = bar * BAR + 0.08;
    const nextBar = i + 1 < LINES.length ? LINES[i + 1][0] : bar + 1;
    const end = nextBar * BAR - 0.12;
    const words = text.split(' ');
    const weights = words.map((w) => w.length + 2);
    const total = weights.reduce((a, b) => a + b, 0);
    const span = BAR * 0.8;
    let acc = start;
    const timed = words.map((w, k) => {
      const d = (weights[k] / total) * span;
      const o = { w, s: acc, d, gold: GOLD.includes(w.toLowerCase().replace(/[^a-z\-]/g, '')) };
      acc += d;
      return o;
    });
    return { start, end, section, words: timed };
  });
}
