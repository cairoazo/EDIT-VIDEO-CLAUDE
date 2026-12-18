// Timeline lirik — tukar masa (bar) di sini bila dah ada lagu sebenar.
// 70 BPM, 4/4 → 1 bar = 3.4286s. Setiap baris lirik = 1 bar.
export const BPM = 70;
export const BAR = (60 / BPM) * 4;
export const FPS = 30;

// [bar, section, teks]
export const LINES = [
  [1, 'intro', 'Dalam hening malam yang panjang'],
  [2, 'intro', 'Kudengar suara dari kejauhan'],
  [3, 'intro', 'Memanggil namaku dalam kesamaran'],
  [4, 'intro', 'Menyentuh qalbu yang kehilangan'],
  [5, 'pre', 'Kini tersingkap segala rahsia'],
  [6, 'pre', 'Tiada tempat berteduh selain-Nya'],
  [7, 'pre', 'Dalam sujud penuh penyesalan'],
  [8, 'pre', 'Kuserahkan segala kekhilafan'],
  [9, 'chorus', 'Kepadamu Tuhan, kupulang semula'],
  [10, 'chorus', 'Membawa hati yang penuh noda'],
  [11, 'chorus', 'Biarpun langkahku sarat kehinaan'],
  [12, 'chorus', 'Jangan Kau palingkan pintu keampunan'],
  [13, 'chorus', 'Kepadamu Tuhan, kusandarkan harapan'],
  [14, 'chorus', 'Di saat rapuh seluruh kekuatan'],
  [15, 'chorus', 'Andai tiada lagi esok untukku'],
  [16, 'chorus', 'Biarlah nafas terakhir menyebut nama-Mu'],
  [17, 'outro', 'Telah jauh perjalanan ini'],
  [18, 'outro', 'Kini kutemui erti hakiki'],
  [19, 'outro', 'Di penghujung segala pencarian'],
  [20, 'outro', 'Hanya kepada-Mu...'],
  [21, 'outro', 'Tempatku berserah...'],
];

export const GOLD = ['qalbu', 'selain-nya', 'sujud', 'kepadamu', 'tuhan', 'keampunan', 'nama-mu', 'hakiki', 'kepada-mu', 'berserah'];

export const DURATION = 22 * BAR + 1.6; // ~77s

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
