import type { T } from "./content";
export function topics(t: T) {
  const r = t("Jari-jari", "Radius") + " (cm)",
    h = t("Tinggi", "Height") + " (cm)",
    p = t("Panjang", "Length") + " (cm)",
    l = t("Lebar", "Width") + " (cm)";
  function topic(
    name: string,
    example: string,
    shape: number,
    fields: string[],
    values: number[],
    options: string[],
  ) {
    return { name, example, shape, fields, values, options };
  }
  const v = t("Volume", "Volume"),
    area = t("Luas", "Area"),
    skin = t("Luas permukaan", "Surface area"),
    around = t("Keliling", "Perimeter");
  return [
    topic(
      t("Tabung", "Cylinder"),
      t("Kaleng", "Can"),
      0,
      [r, h],
      [3, 12],
      [v, t("Luas label", "Label area"), skin],
    ),
    topic(
      t("Kerucut", "Cone"),
      t("Corong", "Funnel"),
      4,
      [r, h],
      [3, 4],
      [v, skin],
    ),
    topic(
      t("Bola", "Sphere"),
      t("Bola basket", "Basketball"),
      1,
      [r],
      [6],
      [v, skin],
    ),
    topic(
      t("Balok", "Cuboid"),
      t("Kotak sepatu", "Shoebox"),
      5,
      [p, l, h],
      [12, 8, 5],
      [v, skin],
    ),
    topic(
      t("Kubus", "Cube"),
      t("Dadu", "Die"),
      6,
      [t("Rusuk", "Edge") + " (cm)"],
      [5],
      [v, skin],
    ),
    topic(
      t("Prisma segitiga", "Triangular prism"),
      t("Tenda", "Tent"),
      7,
      [
        t("Alas segitiga", "Triangle base") + " (cm)",
        t("Tinggi segitiga", "Triangle height") + " (cm)",
        p,
      ],
      [6, 4, 12],
      [v],
    ),
    topic(
      t("Persegi panjang", "Rectangle"),
      t("Sampul buku", "Book cover"),
      3,
      [p, l],
      [12, 8],
      [area, around],
    ),
    topic(
      t("Lingkaran", "Circle"),
      t("Tutup botol", "Bottle cap"),
      2,
      [r],
      [4],
      [area, t("Keliling", "Circumference")],
    ),
    topic(
      t("Perbandingan senilai", "Direct proportion"),
      t("Buku tulis", "Notebook"),
      3,
      [t("Harga satuan", "Unit price") + " (Rp)", t("Jumlah", "Quantity")],
      [5000, 5],
      [t("Harga total", "Total price")],
    ),
    topic(
      t("Skala", "Scale"),
      t("Denah", "Plan"),
      3,
      [
        t("Jarak pada denah", "Plan distance") + " (cm)",
        t("Penyebut skala", "Scale denominator") + " 1 : n",
      ],
      [4, 250],
      [t("Jarak sebenarnya", "Actual distance")],
    ),
    topic(
      t("Diskon dan pajak", "Discount and tax"),
      t("Struk belanja", "Receipt"),
      3,
      [
        t("Harga", "Price") + " (Rp)",
        t("Diskon", "Discount") + " (%)",
        t("Pajak contoh", "Example tax") + " (%)",
      ],
      [100000, 20, 10],
      [t("Total setelah pajak", "After-tax total")],
    ),
    topic(
      t("Bruto, neto, dan tara", "Gross, net and tare"),
      t("Botol berisi air", "Full bottle"),
      0,
      [t("Bruto", "Gross") + " (g)", t("Tara", "Tare") + " (g)"],
      [550, 50],
      [t("Neto", "Net mass")],
    ),
    topic(
      t("Satuan volume", "Volume units"),
      t("Botol minum", "Water bottle"),
      0,
      [t("Isi", "Contents") + " (mL)"],
      [750],
      [t("Liter", "Litres"), "cm³"],
    ),
    topic(
      t("Berat dan panjang", "Mass and length"),
      t("Tumpukan buku", "Book stack"),
      5,
      [t("Massa", "Mass") + " (g)", t("Tebal", "Thickness") + " (mm)"],
      [1250, 35],
      ["kg", "cm"],
    ),
    topic(
      t("Data dan rata-rata", "Data and mean"),
      t("Halaman dibaca", "Pages read"),
      3,
      [1, 2, 3].map((i) => t("Hari ", "Day ") + i),
      [12, 18, 24],
      [t("Rata-rata", "Mean")],
    ),
    topic(
      t("Peluang", "Probability"),
      t("Koin atau dadu", "Coin or die"),
      2,
      [
        t("Hasil yang diinginkan", "Favourable outcomes"),
        t("Semua hasil setara", "Equally likely outcomes"),
      ],
      [1, 2],
      [t("Peluang", "Probability")],
    ),
  ];
}
export function solve(i: number, option: number, values: number[], t: T) {
  const [a, b, c] = values,
    pi = Math.PI;
  const fmt = (x: number) => Number(x.toFixed(6));
  function line(
    formula: string,
    why: string,
    expression: string,
    value: number,
    unit: string,
  ) {
    return {
      formula,
      why,
      expression,
      value,
      unit,
      answer: Number(value.toFixed(2)),
    };
  }
  const base = pi * a * a;
  switch (i) {
    case 0:
      return option === 1
        ? line(
            "2πrh",
            t(
              "Buka selimut menjadi persegi panjang. Kalikan keliling alas dengan tinggi.",
              "Unroll the label. Multiply circumference by height.",
            ),
            "2π × " + a + " × " + b,
            2 * pi * a * b,
            "cm²",
          )
        : option === 2
          ? line(
              "2πr(r + h)",
              t(
                "Jumlahkan dua alas dan selimut.",
                "Add both bases and the curved surface.",
              ),
              "2π × " + a + " × (" + a + " + " + b + ")",
              2 * pi * a * (a + b),
              "cm²",
            )
          : line(
              "πr²h",
              t(
                "Hitung luas alas lalu kalikan tinggi.",
                "Multiply the base area by height.",
              ),
              "π × " + a + "² × " + b,
              base * b,
              "cm³",
            );
    case 1:
      return option
        ? line(
            "πr(r + s)",
            t("Garis pelukis", "Slant height") +
              " s = √(" +
              a +
              "² + " +
              b +
              "²) ≈ " +
              fmt(Math.hypot(a, b)) +
              " cm",
            "π × " + a + " × (" + a + " + √(" + a + "² + " + b + "²))",
            pi * a * (a + Math.hypot(a, b)),
            "cm²",
          )
        : line(
            "πr²h / 3",
            t(
              "Sepertiga volume tabung dengan alas dan tinggi sama.",
              "Take one third of the matching cylinder volume.",
            ),
            "π × " + a + "² × " + b + " ÷ 3",
            (base * b) / 3,
            "cm³",
          );
    case 2:
      return option
        ? line(
            "4πr²",
            t(
              "Empat kali luas lingkaran terbesar.",
              "Four times the great circle area.",
            ),
            "4π × " + a + "²",
            4 * base,
            "cm²",
          )
        : line(
            "4πr³ / 3",
            t("Pangkatkan tiga jari-jari.", "Cube the radius.") +
              " " +
              a +
              "³ = " +
              fmt(a ** 3),
            "4π × " + a + "³ ÷ 3",
            (4 * pi * a ** 3) / 3,
            "cm³",
          );
    case 3:
      return option
        ? line(
            "2(pl + ph + lh)",
            t(
              "Ada tiga pasang sisi yang sama.",
              "There are three pairs of matching faces.",
            ),
            "2 × (" +
              a +
              " × " +
              b +
              " + " +
              a +
              " × " +
              c +
              " + " +
              b +
              " × " +
              c +
              ")",
            2 * (a * b + a * c + b * c),
            "cm²",
          )
        : line(
            "p × l × h",
            t(
              "Kalikan luas alas dengan tinggi.",
              "Multiply base area by height.",
            ),
            values.join(" × "),
            a * b * c,
            "cm³",
          );
    case 4:
      return option
        ? line(
            "6s²",
            t("Enam sisi persegi sama besar.", "Six identical square faces."),
            "6 × " + a + "²",
            6 * a * a,
            "cm²",
          )
        : line(
            "s³",
            t("Semua rusuk sama panjang.", "All edges have equal length."),
            a + " × " + a + " × " + a,
            a ** 3,
            "cm³",
          );
    case 5:
      return line(
        "½ × a × h × p",
        t("Luas segitiga", "Triangle area") + " = " + fmt((a * b) / 2) + " cm²",
        "½ × " + values.join(" × "),
        (a * b * c) / 2,
        "cm³",
      );
    case 6:
      return option
        ? line(
            "2(p + l)",
            t("Jumlahkan keempat sisi.", "Add all four sides."),
            "2 × (" + a + " + " + b + ")",
            2 * (a + b),
            "cm",
          )
        : line(
            "p × l",
            t(
              "Kalikan sisi yang tegak lurus.",
              "Multiply perpendicular sides.",
            ),
            a + " × " + b,
            a * b,
            "cm²",
          );
    case 7:
      return option
        ? line(
            "2πr",
            t(
              "Diameter sama dengan dua jari-jari.",
              "Diameter is twice the radius.",
            ),
            "2π × " + a,
            2 * pi * a,
            "cm",
          )
        : line(
            "πr²",
            t("Kuadratkan jari-jari.", "Square the radius."),
            "π × " + a + "²",
            base,
            "cm²",
          );
    case 8:
      return line(
        t("Harga satuan × jumlah", "Unit price × quantity"),
        t("Harga per benda tetap.", "Each item costs the same."),
        a + " × " + b,
        a * b,
        "Rp",
      );
    case 9:
      return line(
        t("Jarak denah × n ÷ 100", "Plan distance × n ÷ 100"),
        "1 cm → " + b + " cm · 100 cm = 1 m",
        a + " × " + b + " ÷ 100",
        (a * b) / 100,
        "m",
      );
    case 10:
      return line(
        "P × (1 − d/100) × (1 + t/100)",
        t(
          "Pajak contoh dihitung setelah diskon dari Rp ",
          "Apply example tax after discount to Rp ",
        ) + fmt(a * (1 - b / 100)),
        a + " × " + fmt(1 - b / 100) + " × " + fmt(1 + c / 100),
        (a * (100 - b) * (100 + c)) / 10000,
        "Rp",
      );
    case 11:
      return line(
        t("Bruto − tara", "Gross − tare"),
        t("Kurangi massa kemasan kosong.", "Subtract the empty packaging."),
        a + " − " + b,
        a - b,
        "g",
      );
    case 12:
      return option
        ? line(
            "1 mL = 1 cm³",
            t("Nilai tetap sama.", "The number stays the same."),
            a + " × 1",
            a,
            "cm³",
          )
        : line(
            "1 L = 1000 mL",
            t(
              "Bagi jumlah mililiter dengan seribu.",
              "Divide millilitres by one thousand.",
            ),
            a + " ÷ 1000",
            a / 1000,
            "L",
          );
    case 13:
      return option
        ? line(
            "1 cm = 10 mm",
            t("Bagi milimeter dengan sepuluh.", "Divide millimetres by ten."),
            b + " ÷ 10",
            b / 10,
            "cm",
          )
        : line(
            "1 kg = 1000 g",
            t("Bagi gram dengan seribu.", "Divide grams by one thousand."),
            a + " ÷ 1000",
            a / 1000,
            "kg",
          );
    case 14:
      return line(
        "Σx / n",
        t("Jumlah halaman", "Total pages") + " = " + (a + b + c) + " · n = 3",
        "(" + values.join(" + ") + ") ÷ 3",
        (a + b + c) / 3,
        t("halaman/hari", "pages/day"),
      );
    default:
      return line(
        "P(A) = n(A) / n(S)",
        t(
          "Setiap hasil harus sama mungkin. Kalikan dengan 100 untuk persen.",
          "Assume equally likely outcomes. Multiply by 100 for percent.",
        ),
        a + " ÷ " + b + " × 100",
        (100 * a) / b,
        "%",
      );
  }
}
