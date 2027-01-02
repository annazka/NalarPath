export type T = (id: string, en: string) => string;
export function material(t: T) {
  return [
    {
      grade: t("SD", "Primary"),
      name: t("Pecahan", "Fractions"),
      desc: t("Membagi benda sama rata", "Sharing equally"),
      intro: t(
        "Ada 12 jeruk. Berapa banyak jeruk dalam ¾ dari jumlah itu?",
        "There are 12 oranges. How many is ¾ of them?",
      ),
      next: t(
        "Ada 15 kelereng. Berapa banyak kelereng dalam ⅔ dari jumlah itu?",
        "There are 15 marbles. How many is ⅔ of them?",
      ),
      key: 9,
      goal: 10,
      methods: ["12 ÷ 4 × 3", "12 ÷ 3 × 4", "12 ÷ 4"],
      reason: ["15 ÷ 2 × 3", "15 ÷ 3 × 2", "15 ÷ 3"],
      q: t(
        "Untuk mencari ¾, berapa kelompok sama besar yang kita buat?",
        "For ¾, how many equal groups do we make?",
      ),
      opts: ["3", "4", "12"],
      calc: t(
        "Jika 12 jeruk dibagi ke 4 kelompok, berapa isi satu kelompok?",
        "Divide 12 oranges into 4 equal groups. How many in one group?",
      ),
      right: 3,
      topics: [
        t(
          "Penyebut menunjukkan jumlah kelompok",
          "The denominator sets the group count",
        ),
        t("Hitung isi tiap kelompok", "Count each group"),
      ],
      check: t(
        "Berapa jeruk dalam dua kelompok tadi?",
        "How many oranges are in two of those groups?",
      ),
      test: 6,
      why: "2 × 3 = 6",
    },
    {
      grade: t("SMP", "Middle"),
      name: t("Diskon bertingkat", "Stacked discounts"),
      desc: t("Menghitung harga akhir", "Finding the final price"),
      intro: t(
        "Harga tas Rp200.000. Setelah diskon 20%, toko memberi diskon tambahan 10% dari harga baru. Berapa yang harus dibayar?",
        "A bag costs Rp200,000. After 20% off, the store takes another 10% off the new price. How much do you pay?",
      ),
      next: t(
        "Sepatu seharga Rp300.000 didiskon 30%, lalu 20% dari harga baru. Berapa harga akhirnya?",
        "Shoes cost Rp300,000. Take 30% off, then another 20% off the new price. What is the final price?",
      ),
      key: 144000,
      goal: 168000,
      methods: [
        t(
          "Hitung 10% dari harga setelah diskon pertama",
          "Take 10% off the reduced price",
        ),
        t("Jumlahkan 20% dan 10%", "Add 20% and 10%"),
        t("Hitung total potongannya saja", "Find only the total discount"),
      ],
      reason: ["300000 × 0.50", "300000 × 0.70 × 0.80", "300000 × 0.30 × 0.20"],
      q: t(
        "Harga mana yang menjadi dasar diskon kedua?",
        "Which price is the second discount based on?",
      ),
      opts: ["Rp200.000", "Rp160.000", "Rp40.000"],
      calc: t("Berapa 10% dari Rp160.000?", "What is 10% of Rp160,000?"),
      right: 16000,
      topics: [
        t("Dasar persentase berubah", "The base price changes"),
        t("Menghitung sepersepuluh", "Calculating one tenth"),
      ],
      check: t(
        "Jika harga setelah diskon pertama Rp120.000, berapa potongan 10% berikutnya?",
        "If the price after the first discount is Rp120,000, how much is the next 10% discount?",
      ),
      test: 12000,
      why: "120000 ÷ 10 = 12000",
    },
    {
      grade: t("SMA", "High"),
      name: t("Peluang", "Probability"),
      desc: t("Memahami kejadian independen", "Independent events"),
      intro: t(
        "Koin adil menunjukkan gambar 5 kali berturut-turut. Jika tiap lemparan independen, berapa peluang muncul angka berikutnya?",
        "A fair coin lands heads five times in a row. Each toss is independent. What is the probability of tails next?",
      ),
      next: t(
        "Dadu adil menunjukkan enam tiga kali berturut-turut. Berapa peluang muncul enam pada lemparan independen berikutnya?",
        "A fair die rolls six three times in a row. What is the probability of six on the next independent roll?",
      ),
      key: 0.5,
      goal: 1 / 6,
      methods: [
        t("Kedua sisi tetap sama mungkin", "Both sides remain equally likely"),
        t("Angka sekarang lebih mungkin", "Tails is now more likely"),
        t("Gambar sekarang lebih mungkin", "Heads is now more likely"),
      ],
      reason: [
        t("Enam pasti muncul", "A six is certain"),
        t(
          "Satu dari enam sisi, peluang tiap sisi tetap",
          "One of six equally likely faces, unchanged",
        ),
        t("Peluang enam berkurang", "Six becomes less likely"),
      ],
      q: t(
        "Apakah hasil sebelumnya mengubah peluang lemparan independen?",
        "Do previous outcomes change independent odds?",
      ),
      opts: [t("Ya", "Yes"), t("Tidak", "No")],
      calc: t(
        "Berapa banyak sisi koin yang sama mungkin?",
        "How many equally likely sides does the coin have?",
      ),
      right: 2,
      topics: [
        t("Setiap lemparan berdiri sendiri", "Each toss is independent"),
        t("Hitung semua kemungkinan", "Count possible outcomes"),
      ],
      check: t(
        "Berapa pembilang peluang satu sisi tertentu pada koin adil dalam pecahan paling sederhana?",
        "What is the numerator of the probability of one specific side of a fair coin in simplest form?",
      ),
      test: 1,
      why: "1 ÷ 2 = 1/2",
    },
  ];
}
export function parse(v: string, fraction = false) {
  const x = v.trim().replace(/^Rp\s*/i, "");
  if (fraction) {
    if (/^\d{1,5}\/\d{1,5}$/.test(x)) {
      const [a, b] = x.split("/").map(Number);
      return b && a <= b ? a / b : NaN;
    }
    return /^(0([.,]\d+)?|1)$/.test(x) ? Number(x.replace(",", ".")) : NaN;
  }
  return /^(\d+|\d{1,3}([.,])\d{3}(\2\d{3})*)$/.test(x) && x.length < 12
    ? Number(x.replace(/[.,]/g, ""))
    : NaN;
}
export type Answers = {
  first: string;
  method: number;
  base: number;
  calc: string;
};
// Simulated learners for the comparison demo and the landing page.
export const learners: Answers[] = [
  { first: "140000", method: 1, base: 0, calc: "16000" },
  { first: "140000", method: 0, base: 1, calc: "20000" },
  { first: "144000", method: 0, base: 1, calc: "16000" },
  { first: "140000", method: 3, base: 2, calc: "12000" },
];
// Status per reasoning stage: 0 untested, 1 review, 2 supported, 3 unclear.
export function stages(i: number, a: Answers, path: number) {
  const m = material((x) => x)[i];
  return [
    0,
    path === 3 ? 1 : 0,
    path === 4 ? 3 : a.base === 1 ? 2 : 1,
    !a.calc ? 0 : parse(a.calc) === m.right ? 2 : 1,
    path === 2 ? 2 : path === 3 ? 1 : 0,
  ];
}
export function diagnose(i: number, a: Answers) {
  const m = material((x) => x)[i],
    n = parse(a.first, i === 2),
    c = parse(a.calc);
  if (i === 1 && n === 56000 && a.method === 2 && a.base === 1 && c === m.right)
    return 3;
  if (a.method === 0 && a.base === 1 && c === m.right && n === m.key) return 2;
  if (n === m.key || !Number.isFinite(n)) return 4;
  if (
    a.base === 0 &&
    (a.method === 1 || (i === 2 && a.method === 2)) &&
    c === m.right
  )
    return 0;
  if (
    a.method === 0 &&
    a.base === 1 &&
    Number.isFinite(c) &&
    c !== m.right &&
    (i !== 1 || 160000 - c === n)
  )
    return 1;
  return 4;
}
