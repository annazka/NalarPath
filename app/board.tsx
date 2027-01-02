import { Handwriting } from "./handwriting";
import { useState } from "react";
import { topics, solve } from "./course";
import type { T } from "./content";
import dynamic from "next/dynamic";
import type { Silhouette } from "./silhouette";
const Solid = dynamic(() => import("./solid"), { ssr: false });
export function Catalog({ t, pick }: { t: T; pick: (i: number) => void }) {
  return (
    <section className="catalog">
      <h2>{t("16 materi dengan benda nyata", "16 real-world topics")}</h2>
      <div>
        {topics(t).map((m, i) => (
          <button key={i} onClick={() => pick(i)}>
            <span>{String(i + 1).padStart(2, "0")}</span>
            <div>
              {m.name}
              <small>{m.example}</small>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
export function Board({
  t,
  i,
  detected,
  profile,
  image,
  mask,
  share,
}: {
  t: T;
  i: number;
  detected: string;
  profile: import("./profile").Profile | null;
  image: HTMLCanvasElement | null;
  mask: Silhouette | null;
  share: (q: { prompt: string; answer: string; source: string }) => void;
}) {
  const m = topics(t)[i];
  const [values, set] = useState(() => {
      const init = m.values.slice();
      if (image && [0, 1, 3, 5, 6].includes(i)) {
        init[i === 3 ? 2 : 1] = Math.min(
          500,
          Math.max(
            1,
            Math.round(
              ((init[0] * (i < 2 ? 2 : 1) * image.height) / image.width) * 10,
            ) / 10,
          ),
        );
      }
      return init;
    }),
    [opt, option] = useState(0),
    [step, go] = useState(0),
    [raw, write] = useState(""),
    [result, grade] = useState<boolean | null>(null),
    [attempt, attempted] = useState(0),
    [practice, quiz] = useState(false),
    [original, toggle] = useState(!!mask || (!!profile && (i === 0 || i >= 8))),
    [object, name] = useState("");
  const title =
    object.trim() ||
    detected ||
    (image ? t("Benda saya", "My object") : m.example);
  const changed = i === 13 && opt ? 1 : i === 15 ? 1 : 0;
  const data = values.map((v, k) =>
    practice && k === changed
      ? v + attempt * (i === 12 || i === 13 ? 100 : 1)
      : v,
  );
  const calc = solve(i, opt, data, t);
  const valid =
    values.every(
      (v, k) =>
        Number.isFinite(v) &&
        v >=
          ((i === 10 && k > 0) ||
          (i === 11 && k === 1) ||
          i === 14 ||
          (i === 15 && !k)
            ? 0
            : 1) &&
        v <= (i === 10 && k > 0 ? 100 : i < 8 ? 500 : 10000000) &&
        Number.isInteger(v * (i < 8 ? 10 : 1)),
    ) &&
    !(
      (i === 11 && values[1] > values[0]) ||
      (i === 15 && values[0] > values[1])
    );
  const description = m.fields.map((f, k) => f + " = " + data[k]).join(" · ");
  const prompt =
    title +
    " · " +
    m.name +
    " · " +
    m.options[opt] +
    " (" +
    calc.unit +
    ")? " +
    description;
  const final =
    calc.expression +
    (calc.value === calc.answer ? " = " : " ≈ ") +
    calc.answer +
    " " +
    calc.unit;
  const [u, v, w] = data;
  const f = (n: number) => Number(n.toFixed(6));
  const square = u + "² = " + u + " × " + u + " = " + f(u * u);
  const cube = u + "³ = " + u + " × " + u + " × " + u + " = " + f(u ** 3);
  const product = u + " × " + v + " = " + f(u * v);
  const working = [
    opt === 0
      ? square + "\n" + f(u * u) + " × " + v + " = " + f(u * u * v)
      : opt === 1
        ? "2 × " + u + " = " + f(2 * u)
        : u + " + " + v + " = " + f(u + v),
    opt ? "s = √" + f(u * u + v * v) + " ≈ " + f(Math.hypot(u, v)) : square,
    opt ? square : cube,
    opt
      ? [f(u * v), f(u * w), f(v * w)].join(" + ") +
        " = " +
        f(u * v + u * w + v * w)
      : product,
    opt ? square : cube,
    "½ × " + u + " × " + v + " = " + f((u * v) / 2),
    opt ? u + " + " + v + " = " + f(u + v) : product + " cm²",
    opt ? "2 × " + u + " = " + f(2 * u) : square,
    "1 → Rp " + u + " · " + v + " → Rp " + f(u * v),
    product + " cm",
    u +
      " × " +
      v +
      " ÷ 100 = " +
      f((u * v) / 100) +
      "\n" +
      u +
      " − " +
      f((u * v) / 100) +
      " = " +
      f(u * (1 - v / 100)),
    t("Neto", "Net") + " + " + v + " = " + u,
    opt ? u + " mL = " + u + " cm³" : u + " mL = " + f(u / 1000) + " L",
    opt ? v + " mm = " + f(v / 10) + " cm" : u + " g = " + f(u / 1000) + " kg",
    data.join(" + ") + " = " + (u + v + w),
    u + " ÷ " + v + " ≈ " + f(u / v),
  ][i];
  const lines = [
    [t("Catat data", "Record the data"), description.split(" · ").join("\n")],
    [t("Pilih rumus", "Choose a formula"), calc.formula],
    [calc.why, calc.expression + (working ? "\n" + working : "")],
    [t("Hasil akhir", "Final result"), final],
  ];
  function restart(active = false) {
    if (active) attempted((n) => n + 1);
    quiz(active);
    write("");
    grade(null);
    go(0);
  }
  const geometry = i < 8,
    [a, b, c] = geometry
      ? data
      : [4, image ? (8 * image.height) / image.width : 10, 3];
  const reference =
    i < 8
      ? [3, 4, 5].includes(i)
        ? [
            "Math is Fun · Prisms",
            "https://www.mathsisfun.com/geometry/prisms.html",
          ]
        : [
            "OpenStax · Geometry",
            "https://assets.openstax.org/oscms-prodcms/media/documents/CalculusVolume1-OP.pdf#page=779",
          ]
      : i < 10
        ? [
            "Math is Fun · Proportions",
            "https://www.mathsisfun.com/algebra/directly-inversely-proportional.html",
          ]
        : i === 10
          ? [
              "Math is Fun · Percent",
              "https://www.mathsisfun.com/converting-percents-decimals.html",
            ]
          : i === 11
            ? [
                "Kompas · Bruto, neto, tara",
                "https://amp.kompas.com/skola/read/2023/03/08/113000669/cara-menghitung-bruto-netto-dan-tara-pada-soal-cerita-matematika",
              ]
            : i === 12
              ? [
                  "NIST · Volume",
                  "https://www.nist.gov/pml/owm/si-units-volume",
                ]
              : i === 13
                ? [
                    "NIST · Metric units",
                    "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=962244#page=15",
                  ]
                : i === 14
                  ? [
                      "Math is Fun · Mean",
                      "https://www.mathsisfun.com/definitions/mean.html",
                    ]
                  : [
                      "Math is Fun · Probability",
                      "https://www.mathsisfun.com/data/spinner.html",
                    ];
  const model = geometry ? m.shape : mask || profile ? 0 : m.shape;
  return (
    <div className="course">
      <div className="boardModel">
        <div className="stage">
          <Solid
            shape={model}
            a={valid ? a : 4}
            b={valid ? (model === 6 ? a : b || a) : 6}
            c={valid ? c : 3}
            image={image}
            silhouette={original ? mask : null}
            profile={original && model === 0 ? profile : null}
            depthPercent={100}
            step={Math.min(step, 2)}
            focus={step}
            hideMeasure={!geometry || !valid}
            t={t}
          />
          <span className="overlay modelLabel">
            {title} ·{" "}
            {geometry
              ? original
                ? t("Siluet foto", "Photo outline")
                : m.name
              : !valid || (practice && result === null)
                ? m.name
                : step === 0
                  ? m.fields[0] + " = " + data[0]
                  : step === 1
                    ? calc.formula
                    : step === 2
                      ? calc.expression
                      : calc.answer + " " + calc.unit}
          </span>
        </div>
        {(mask || (profile && model === 0)) && geometry && (
          <button className="sel" onClick={() => toggle(!original)}>
            {original
              ? t("Lihat bentuk geometri", "Show geometric solid")
              : t("Lihat siluet foto", "Show photo outline")}
          </button>
        )}
        <div className="chalk">
          <b>
            {t("Papan tulis", "Whiteboard")} · {m.name} / {m.options[opt]}
          </b>
          {!valid ? (
            <p role="alert">
              {t(
                "Periksa rentang angka. Tara ≤ bruto dan hasil yang diinginkan ≤ total.",
                "Check ranges. Tare ≤ gross and favourable outcomes ≤ total.",
              )}
            </p>
          ) : practice && result === null ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                grade(Number(raw.replace(",", ".")) === calc.answer);
                go(0);
              }}
            >
              <p>{prompt}</p>
              <label>
                {t(
                  "Jawaban angka · bulatkan hingga dua desimal",
                  "Numeric answer · round to two decimal places",
                )}
                <input
                  required
                  inputMode="decimal"
                  pattern="[0-9]+([.,][0-9]+)?"
                  value={raw}
                  onChange={(e) => write(e.target.value)}
                />
              </label>
              <button className="primary">{t("Periksa", "Check")}</button>
            </form>
          ) : (
            <>
              {result !== null && (
                <p role="status">
                  {result
                    ? t("Tepat!", "Correct!")
                    : t(
                        "Belum tepat. Telusuri langkahnya.",
                        "Not quite. Follow the steps.",
                      )}
                </p>
              )}
              <div aria-live="polite">
                {lines.slice(0, step + 1).map(([why, line], k) => (
                  <div key={k} className={step === k ? "ink" : "past"}>
                    <small>
                      {k + 1}. {why}
                    </small>
                    <Handwriting
                      text={line}
                      active={k === step}
                      final={k === 3}
                      t={t}
                    />
                  </div>
                ))}
              </div>
              {step === 2 &&
                i === 14 &&
                data.map((v, k) => (
                  <div className="chartRow" key={k}>
                    {m.fields[k]}{" "}
                    <i
                      style={{ width: (60 * v) / Math.max(1, ...data) + "%" }}
                    />
                    {v}
                  </div>
                ))}
              <div className="row">
                <button disabled={!step} onClick={() => go(step - 1)}>
                  ←
                </button>
                <span>{step + 1}/4</span>
                <button
                  className="primary"
                  onClick={() =>
                    step === 3 ? restart(!practice) : go(step + 1)
                  }
                >
                  {step < 3
                    ? t("Lanjut", "Next")
                    : practice
                      ? t("Kembali", "Back")
                      : t("Coba soal", "Try a question")}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
      <section className="panel">
        <h2>{m.name}</h2>
        <a href={reference[1]} target="_blank" rel="noreferrer">
          {t("Rujukan", "Reference")} · {reference[0]} ↗
        </a>
        <p>
          {t(
            "Sesuaikan data contoh dengan bendamu. Foto tidak menentukan ukuran, massa, atau harga.",
            "Adjust sample data to your object. A photo cannot determine size, mass or price.",
          )}{" "}
          {geometry &&
            t(
              "Rumus memakai bentuk ideal. Gunakan π pada kalkulator.",
              "Use the ideal shape and calculator π.",
            )}
        </p>
        <fieldset disabled={practice}>
          <label>
            {t("Nama benda", "Object name")}
            <input
              placeholder={title}
              maxLength={32}
              value={object}
              onChange={(e) => name(e.target.value)}
            />
          </label>
          <div className="row">
            {m.options.map((o, k) => (
              <button
                className={opt === k ? "sel" : ""}
                key={k}
                onClick={() => {
                  option(k);
                  go(0);
                }}
              >
                {o}
              </button>
            ))}
          </div>
          {m.fields.map((f, k) => (
            <label key={k}>
              {f}
              <input
                type="number"
                step={geometry ? 0.1 : 1}
                max={geometry ? 500 : 10000000}
                value={Number.isNaN(values[k]) ? "" : values[k]}
                onChange={(e) =>
                  set(
                    values.map((v, j) =>
                      k === j ? e.target.valueAsNumber : v,
                    ),
                  )
                }
              />
            </label>
          ))}
        </fieldset>
        {geometry && mask && [0, 1, 3, 5, 6].includes(i) && (
          <button
            disabled={practice || !valid}
            onClick={() =>
              set(
                values.map((v, k) =>
                  k === (i === 3 ? 2 : 1)
                    ? Math.min(
                        500,
                        Math.max(
                          1,
                          Math.round(
                            ((a * (i < 2 ? 2 : 1) * mask.image.height) /
                              mask.image.width) *
                              10,
                          ) / 10,
                        ),
                      )
                    : v,
                ),
              )
            }
          >
            {t("Gunakan proporsi foto", "Use photo proportions")}
          </button>
        )}
        <button
          className="primary"
          disabled={!valid}
          onClick={() => {
            restart(!practice);
            document.querySelector(".boardModel")?.scrollIntoView();
          }}
        >
          {practice
            ? t("Ubah data", "Edit data")
            : t("Latihan dengan angka baru", "Practice with new values")}
        </button>
        {practice && result !== null && (
          <button
            onClick={() =>
              share({
                prompt,
                answer: String(calc.answer),
                source: calc.formula + " · " + final,
              })
            }
          >
            {t("Simpan ke Materiku", "Save to my notes")}
          </button>
        )}
      </section>
    </div>
  );
}
