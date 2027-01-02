"use client";
import { Catalog } from "./board";
import { LensIntro, Scanner } from "./lens";
import School from "./school";
import { useEffect, useState, useRef } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ArrowLeft,
  Clock3,
  Globe,
  BookOpen,
  GitCompare,
  LogOut,
  Sparkles,
  RotateCcw,
  Lightbulb,
  Trash2,
  Layers,
  ScanLine,
} from "lucide-react";
import { material, diagnose, parse, T } from "./content";
import { Visual, Art } from "./visual";

const blank = {
  i: 1,
  step: 0,
  first: "",
  method: -1,
  base: -1,
  calc: "",
  practice: "",
  last: "",
  reason: -1,
  doubt: false,
  checked: false,
  confidence: -1,
  extra: "",
  extraReason: -1,
  extraDone: false,
};
type Session = typeof blank;
const cases = [
  { ...blank, first: "140000", method: 1, base: 0, calc: "16000" },
  { ...blank, first: "140000", method: 0, base: 1, calc: "20000" },
  { ...blank, first: "144000", method: 0, base: 1, calc: "16000" },
  { ...blank, first: "140000", method: 3, base: 2, calc: "12000" },
];
export default function Lab({
  lang,
  uid,
  name,
  expires,
}: {
  lang: string;
  uid: number;
  name: string;
  expires: number;
}) {
  const [en, E] = useState(lang === "en"),
    [view, V] = useState(""),
    [s, S] = useState<Session>(blank),
    [ready, R] = useState(false),
    [memory, M] = useState(false),
    [person, P] = useState(0),
    [err, H] = useState(false);
  const t: T = (a, b) => (en ? b : a),
    all = material(t),
    { i, step } = s,
    m = all[i],
    root = useRef<HTMLElement>(null);
  useEffect(() => {
    const check = async () => {
      if (Date.now() >= expires) {
        location.reload();
        return;
      }
      const body = new FormData();
      body.set("action", "session");
      try {
        const r = await fetch("/api/school/", { method: "POST", body });
        if (r.status === 401 || (r.ok && (await r.json()).id !== uid))
          location.reload();
      } catch {}
    };
    const timer = setTimeout(
      () => location.reload(),
      Math.max(0, expires - Date.now()),
    );
    window.addEventListener("focus", check);
    window.addEventListener("pageshow", check);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", check);
      window.removeEventListener("pageshow", check);
    };
  }, [uid, expires]);
  function load() {
    const [, lang, page] = location.pathname.split("/");
    E(lang === "en");
    V(page === "dashboard" ? "" : page || "");
  }
  useEffect(() => {
    try {
      const saved = JSON.parse(
        sessionStorage.getItem("nalar-v2:" + uid) || "null",
      );
      if (
        saved &&
        [0, 1, 2].includes(saved.i) &&
        Number.isInteger(saved.step) &&
        saved.step >= 0 &&
        saved.step <= 7 &&
        Object.keys(blank).every(
          (k) => typeof saved[k] === typeof blank[k as keyof Session],
        )
      )
        S(saved);
    } catch {
      M(true);
    }
    load();
    R(true);
    window.addEventListener("popstate", load);
    return () => window.removeEventListener("popstate", load);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        sessionStorage.setItem("nalar-v2:" + uid, JSON.stringify(s));
      } catch {
        M(true);
      }
  }, [s, ready]);
  useEffect(() => {
    document.documentElement.lang = en ? "en" : "id";
  }, [en]);
  useEffect(() => {
    H(false);
    window.scrollTo(0, 0);
    root.current?.focus({ preventScroll: true });
  }, [view, step]);
  function nav(v: string, eng = en) {
    history.pushState(
      null,
      "",
      "/" + (eng ? "en" : "id") + "/" + (v ? v + "/" : "dashboard/"),
    );
    V(v);
    E(eng);
  }
  function patch(p: Partial<Session>) {
    S((old) => ({ ...old, ...p }));
    H(false);
  }
  function clear() {
    return confirm(
      t("Hapus jawaban sesi ini?", "Clear this session’s answers?"),
    );
  }
  function start(j: number, fresh = false) {
    if ((s.i !== j || fresh) && (s.step || s.first) && !clear()) return;
    if (s.i !== j || fresh) S({ ...blank, i: j });
    nav("practice");
  }
  const unknown = t("Belum tahu", "Not sure"),
    other = t("Cara lain / belum tahu", "Other / not sure");
  const fmt = (v: string, j = i) =>
    v
      ? j === 1
        ? "Rp" + parse(v).toLocaleString(en ? "en-US" : "id-ID")
        : v
      : unknown;
  const path = s.doubt ? 4 : diagnose(i, s);
  const titles = (j: number) => [
    ...all[j].topics,
    t("Langkahmu sudah sesuai", "Your reasoning checks out"),
    t(
      "Bedakan potongan dan harga akhir",
      "Distinguish savings from final price",
    ),
    t("Perlu bukti tambahan", "We need more evidence"),
  ];
  const on = view === "practice",
    active = on || !view,
    attempt = !!(step || s.first);
  const answers = (a: Session) => (
    <div className="proof">
      <p>
        {t("Jawaban awal", "Initial answer")} <b>{fmt(a.first, a.i)}</b>
      </p>
      <p>
        {t("Cara", "Method")} · {all[a.i].methods[a.method] || other}
      </p>
      <p>
        {all[a.i].q} <b>{all[a.i].opts[a.base] || unknown}</b>
      </p>
      <p>
        {all[a.i].calc} <b>{fmt(a.calc, a.i === 1 ? 1 : 0)}</b>
      </p>
    </div>
  );
  const hints = [
    [
      t(
        "Penyebut 4 membagi 12 jeruk menjadi 4 kelompok. Pembilang 3 memilih tiga kelompok.",
        "The denominator 4 splits 12 oranges into four groups. The numerator 3 selects three groups.",
      ),
      t(
        "Bagikan 12 jeruk ke 4 kelompok. Setiap kelompok mendapat 12 ÷ 4 = 3 jeruk.",
        "Share 12 oranges among 4 groups. Each gets 12 ÷ 4 = 3 oranges.",
      ),
    ],
    [
      t(
        "Setelah potongan pertama, harga tas tinggal Rp160.000. Diskon kedua berlaku pada harga ini.",
        "The bag costs Rp160,000 after the first discount. Apply the second discount to this new price.",
      ),
      t(
        "Sepuluh persen berarti satu dari sepuluh bagian sama besar. Lihat bagian berwarna emas pada batang kedua.",
        "Ten percent is one of ten equal parts. Look at the gold section in the second bar.",
      ),
    ],
    [
      t(
        "Koin tidak mengingat hasil sebelumnya. Coba ubah jumlah gambar dan amati peluang berikutnya.",
        "The coin has no memory. Change the number of previous heads and watch the next probabilities.",
      ),
      t(
        "Ada dua kemungkinan setara. Satu sisi yang diinginkan dibagi dua kemungkinan memberi ½.",
        "There are two equally likely outcomes. One desired face divided by two possibilities gives ½.",
      ),
    ],
  ][i];
  const labels = [
    t("Soal awal", "First problem"),
    t("Cara berpikir", "Your method"),
    t("Pemahaman", "Understanding"),
    t("Perhitungan", "Calculation"),
    t("Peta langkah", "Reasoning map"),
    t("Latihan visual", "Visual practice"),
    t("Soal baru", "New problem"),
    t("Ringkasan", "Report"),
  ];
  function choices(
    k: "method" | "base" | "reason" | "confidence" | "extraReason",
    opts: string[],
  ) {
    return (
      <div className="options" role="radiogroup" aria-label={k}>
        {opts.map((v, j) => (
          <label key={j}>
            <input
              type="radio"
              name={k}
              checked={s[k] === j}
              onChange={() => patch({ [k]: j })}
            />
            {v}
          </label>
        ))}
      </div>
    );
  }
  const fract = (k: string) =>
    i === 2 && ["first", "last", "extra"].includes(k);
  function input(k: "first" | "last" | "calc" | "practice" | "extra") {
    const n = parse(s[k], fract(k));
    return (
      <>
        <label className="field">
          {i === 1 ? "Rp " : ""}
          <input
            aria-label={t("Jawaban", "Answer")}
            autoComplete="off"
            inputMode={fract(k) ? "text" : "numeric"}
            maxLength={16}
            placeholder={
              fract(k)
                ? t("Pecahan, mis. 1/3", "Fraction, e.g. 1/3")
                : t("Tulis angka", "Enter a number")
            }
            value={s[k]}
            onChange={(e) => patch({ [k]: e.target.value })}
          />
        </label>
        {i === 1 && isFinite(n) && <small>{fmt(s[k])}</small>}
      </>
    );
  }
  function submit(skip = false) {
    let k =
      step === 0
        ? "first"
        : step === 3
          ? "calc"
          : step === 5
            ? "practice"
            : "last";
    if (
      [0, 3, 5, 6].includes(step) &&
      !skip &&
      !isFinite(
        parse(
          s[k as keyof Pick<Session, "first" | "calc" | "practice" | "last">],
          fract(k),
        ),
      )
    )
      return H(true);
    if (
      (step === 1 && s.method < 0) ||
      (step === 2 && s.base < 0) ||
      (step === 6 && s.reason < 0)
    )
      return H(true);
    if (step === 5 && !s.checked) return patch({ checked: true });
    patch({
      step: step === 4 && path === 2 ? 6 : step + 1,
      ...(skip ? { [k]: "" } : {}),
    });
  }
  const extra = [
    {
      q: t(
        "Ada 20 stiker. Berapa banyak stiker dalam ⅗ dari jumlah itu?",
        "How many stickers are ⅗ of 20 stickers?",
      ),
      choices: ["20 ÷ 5 × 3", "20 ÷ 3 × 5", "20 ÷ 5"],
      index: 0,
      value: 12,
      why: "20 ÷ 5 × 3 = 12",
    },
    {
      q: t(
        "Kursi seharga Rp400.000 didiskon 25%, lalu 10% dari harga baru. Berapa harga akhirnya?",
        "A Rp400,000 chair is discounted by 25%, then 10% off the new price. What is the final price?",
      ),
      choices: [
        "400000 × 0.65",
        "400000 × 0.25 × 0.10",
        "400000 × 0.75 × 0.90",
      ],
      index: 2,
      value: 270000,
      why: "400000 × 0.75 × 0.90 = 270000",
    },
    {
      q: t(
        "Roda dengan 8 bagian sama besar memiliki 3 bagian hijau. Setelah dua putaran hijau, berapa peluang hijau pada putaran acak independen berikutnya?",
        "A fair spinner has 8 equal sectors, 3 green. After two greens, what is the chance of green on the next independent spin?",
      ),
      choices: [
        t(
          "Tiga dari delapan bagian tetap hijau",
          "Three of eight sectors remain green",
        ),
        t("Hijau kini lebih mungkin", "Green is now more likely"),
        t("Hijau tidak mungkin", "Green is impossible"),
      ],
      index: 0,
      value: 3 / 8,
      why: "3 ÷ 8 = 3/8",
    },
  ][i];
  const success = parse(s.last, i === 2) === m.goal && s.reason === 1;
  const ex = cases[person % 2];
  const ep = diagnose(1, ex);
  const [topic, pick] = useState(-1);
  const [draft, setDraft] = useState<{
    prompt: string;
    answer: string;
    source: string;
  }>();
  return (
    <>
      <header>
        <div className="wrap top">
          <button className="brand" onClick={() => nav("")}>
            <span>
              <ScanLine />
            </span>
            MathLens
          </button>
          <nav>
            {[
              [BookOpen, t("Latihan", "Practice"), ""],
              [ScanLine, t("Pindai", "Scan"), "scan"],
              [GitCompare, t("Bandingkan", "Compare"), "demo"],
              [Layers, t("Materiku", "My notes"), "school"],
            ].map(([Icon, label, v]: any) => (
              <button
                key={v}
                className={(!v ? active : view === v) ? "sel" : ""}
                onClick={() => {
                  P(0);
                  nav(v);
                }}
              >
                <Icon />
                {label}
              </button>
            ))}
          </nav>
          <button
            className="lang"
            aria-label={t("Switch to English", "Ganti ke Indonesia")}
            onClick={() => nav(view, !en)}
          >
            <Globe />
            {en ? "EN" : "ID"}
            <span>/</span>
            <span>{en ? "ID" : "EN"}</span>
          </button>
          <button
            aria-label={t("Keluar", "Sign out")}
            title={t("Keluar", "Sign out")}
            onClick={async () => {
              const body = new FormData();
              body.set("action", "logout");
              try {
                if (!(await fetch("/api/school/", { method: "POST", body })).ok)
                  throw Error();
                location.replace(en ? "/en/" : "/id/");
              } catch {
                alert(
                  t("Gagal keluar. Coba lagi.", "Sign out failed. Try again."),
                );
              }
            }}
          >
            <LogOut />
          </button>
        </div>
      </header>
      <main className="wrap" ref={root} tabIndex={-1}>
        {memory && (
          <p role="status">
            {t(
              "Sesi hanya tersedia selama halaman terbuka.",
              "Progress lasts only while this page stays open.",
            )}
          </p>
        )}
        {view === "school" ? (
          <School t={t} draft={draft} clearDraft={() => setDraft(undefined)} />
        ) : view === "scan" || view === "example" ? (
          <Scanner
            topic={topic}
            pick={pick}
            uid={uid}
            key={view}
            mode={view}
            t={t}
            share={(task) => {
              setDraft(task);
              nav("school");
            }}
          />
        ) : !view ? (
          <>
            <h2>
              {t("Halo, ", "Hi, ")}
              {name}!
            </h2>
            <LensIntro
              t={t}
              open={(v) => {
                pick(-1);
                nav(v);
              }}
            />
            <Catalog
              t={t}
              pick={(i) => {
                pick(i);
                nav("scan");
              }}
            />
            <div className="heading">
              <h2>{t("Jelajahi materi", "Explore topics")}</h2>
              <span>
                <Layers />3 {t("materi", "topics")}
              </span>
            </div>
            <div className="cards">
              {all.map((a, j) => (
                <button
                  key={j}
                  className={"card c" + j}
                  onClick={() => start(j)}
                >
                  <div className="art">
                    <Art i={j} />
                    <b>{a.grade}</b>
                  </div>
                  <div className="caption">
                    <div>
                      <strong>{a.name}</strong>
                      <small>
                        {attempt && i === j
                          ? t("Lanjutkan · ", "Resume · ") + labels[step]
                          : a.desc}
                      </small>
                    </div>
                    <span>
                      <ArrowUpRight />
                    </span>
                  </div>
                </button>
              ))}
            </div>
            <section className="invite">
              <div>
                <h2>
                  {t(
                    "Ubah catatanmu jadi latihan",
                    "Turn your notes into practice",
                  )}
                </h2>
                <p>
                  {t(
                    "Unggah PDF, DOCX, atau TXT. Buat soal isian dan pantau hasil latihanmu.",
                    "Upload a PDF, DOCX or TXT. Create personal quizzes and review your results.",
                  )}
                </p>
              </div>
              <button onClick={() => nav("school")}>
                {t("Buka materiku", "Open my notes")}
                <ArrowUpRight />
              </button>
            </section>
          </>
        ) : on ? (
          <section className="panel paper">
            <div className="between">
              <button onClick={() => nav("")}>
                <ArrowLeft />
                {m.name}
              </button>
              <button
                aria-label={t("Hapus sesi", "Clear session")}
                onClick={() => {
                  if (clear()) {
                    S(blank);
                    nav("");
                  }
                }}
              >
                <Trash2 />
              </button>
            </div>
            <div className="progress">
              <i style={{ width: (step + 1) * 12.5 + "%" }} />
            </div>
            <b className="kicker">
              {m.grade} · {labels[step]}
            </b>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (step < 7) submit();
                else if (!s.extraDone) {
                  if (
                    s.extraReason < 0 ||
                    !Number.isFinite(parse(s.extra, i === 2))
                  )
                    H(true);
                  else patch({ extraDone: true });
                }
              }}
            >
              {step === 0 && (
                <>
                  <h2>{m.intro}</h2>
                  {input("first")}
                  <p>
                    {t(
                      "Seberapa yakin kamu? (opsional)",
                      "How confident are you? (optional)",
                    )}
                  </p>
                  <div className="compact">
                    {choices("confidence", [
                      t("Ragu", "Unsure"),
                      t("Cukup", "Somewhat"),
                      t("Yakin", "Confident"),
                    ])}
                  </div>
                </>
              )}
              {step >= 1 && step <= 3 && (
                <>
                  <p>{m.intro}</p>
                  <small>
                    {t("Jawabanmu", "Your answer")} · {fmt(s.first)}
                  </small>
                  <h2>
                    {step === 1
                      ? t(
                          "Cara mana yang kamu gunakan?",
                          "Which method did you use?",
                        )
                      : step === 2
                        ? m.q
                        : m.calc}
                  </h2>
                  {step === 1
                    ? choices("method", [...m.methods, other])
                    : step === 2
                      ? choices("base", [...m.opts, unknown])
                      : input("calc")}
                </>
              )}
              {step === 4 && (
                <>
                  <h2>{titles(i)[path]}</h2>
                  <p>
                    {t(
                      "Berdasarkan satu soal ini saja.",
                      "Based on this problem only.",
                    )}
                  </p>
                  {[
                    t("Mengenali informasi", "Reading"),
                    t("Memahami tujuan", "Understanding"),
                    t("Membuat model", "Modeling"),
                    t("Menghitung", "Calculating"),
                    t("Jawaban akhir", "Conclusion"),
                  ].map((a, j) => {
                    const k = [
                      0,
                      path === 3 ? 1 : 0,
                      path === 4 ? 3 : s.base === 1 ? 2 : 1,
                      !s.calc ? 0 : parse(s.calc) === m.right ? 2 : 1,
                      path === 2 ? 2 : path === 3 ? 1 : 0,
                    ][j];
                    return (
                      <div key={a} className="between line">
                        {a}
                        <b className={"status s" + k}>
                          {
                            [
                              t("Belum diuji", "Untested"),
                              t("Periksa", "Review"),
                              t("Sesuai", "Supported"),
                              t("Belum jelas", "Unclear"),
                            ][k]
                          }
                        </b>
                      </div>
                    );
                  })}
                  <details>
                    <summary>
                      {t("Mengapa hasilnya begitu?", "Why this result?")}
                    </summary>
                    {answers(s)}
                  </details>
                  {!s.doubt && (
                    <button
                      type="button"
                      onClick={() => patch({ doubt: true })}
                    >
                      {t("Cara saya berbeda", "I used another method")}
                    </button>
                  )}
                </>
              )}
              {step === 5 && (
                <>
                  <h2>{titles(i)[path]}</h2>
                  <p>
                    {path === 3
                      ? t(
                          "Rp56.000 adalah jumlah yang dihemat. Kurangi dari harga awal untuk mencari harga yang dibayar.",
                          "Rp56,000 is the saving. Subtract it from the initial price to find the price paid.",
                        )
                      : hints[path === 1 ? 1 : 0]}
                  </p>
                  <Visual i={i} t={t} path={path} />
                  <h3>{m.check}</h3>
                  {!s.checked ? (
                    input("practice")
                  ) : (
                    <p className="notice">
                      {parse(s.practice) === m.test
                        ? t("Tepat! ", "Correct! ")
                        : t(
                            "Coba perhatikan langkah ini. ",
                            "Look at this step. ",
                          )}
                      {m.why}
                    </p>
                  )}
                </>
              )}
              {step === 6 && (
                <>
                  <h2>{m.next}</h2>
                  {input("last")}
                  <h3>{t("Pilih alasanmu", "Choose your reasoning")}</h3>
                  {choices("reason", [...m.reason, other])}
                </>
              )}
              {step === 7 && (
                <>
                  <h2>
                    {success
                      ? t(
                          "Jawaban dan alasanmu tepat!",
                          "Correct answer and reasoning!",
                        )
                      : t("Mari periksa lagi", "Take another look")}
                  </h2>
                  <p>
                    {titles(i)[path]} · {t("Soal awal", "First problem")}{" "}
                    {fmt(s.first)} → {i === 2 ? "1/2" : fmt(String(m.key))}
                  </p>
                  <details>
                    <summary>
                      {t("Lihat langkah awal", "Review first steps")}
                    </summary>
                    {answers(s)}
                    {s.confidence >= 0 && (
                      <p>
                        {t("Keyakinan awal", "Initial confidence")} ·{" "}
                        {s.confidence + 1}/3
                      </p>
                    )}
                  </details>
                  <h3>{m.next}</h3>
                  <p>
                    {t("Jawabanmu", "Your answer")} · {fmt(s.last)} ·{" "}
                    {m.reason[s.reason] || other}
                  </p>
                  <div className="notice">
                    {m.reason[1]} = {i === 2 ? "1/6" : fmt(String(m.goal))}
                  </div>
                  <p>
                    {success
                      ? t(
                          "Coba topik lain untuk latihan berikutnya.",
                          "Try another topic next.",
                        )
                      : t(
                          "Tinjau kembali alasan di atas lalu coba lagi.",
                          "Review the reasoning above and try again.",
                        )}
                  </p>
                  <details open={s.extraDone}>
                    <summary>
                      {t("Tantangan tambahan", "Bonus challenge")}
                    </summary>
                    <h3>{extra.q}</h3>
                    {s.extraDone ? (
                      <div className="notice">
                        {parse(s.extra, i === 2) === extra.value &&
                        s.extraReason === extra.index
                          ? t("Tepat!", "Correct!")
                          : t(
                              "Periksa kembali langkahmu.",
                              "Check your reasoning.",
                            )}
                        <p>
                          {t("Jawabanmu", "Your answer")} · {fmt(s.extra)} ·{" "}
                          {extra.choices[s.extraReason]}
                        </p>
                        <b>{extra.why}</b>
                      </div>
                    ) : (
                      <>
                        {input("extra")}
                        {choices("extraReason", extra.choices)}
                        <button type="submit" className="primary">
                          {t("Periksa tantangan", "Check challenge")}
                        </button>
                      </>
                    )}
                  </details>
                  <div className="row">
                    <button
                      type="button"
                      className="primary"
                      onClick={() => nav("")}
                    >
                      {t("Materi lain", "Other topics")}
                    </button>
                    <button type="button" onClick={() => start(i, true)}>
                      <RotateCcw />
                      {t("Ulangi", "Retry")}
                    </button>
                  </div>
                </>
              )}

              {err && (
                <p role="alert">
                  {t(
                    "Lengkapi jawaban dan pilihan dengan format yang sesuai.",
                    "Complete the answer and choices using the requested format.",
                  )}
                </p>
              )}
              {step < 7 && (
                <div className="row actions">
                  <button type="submit" className="primary">
                    {step === 4
                      ? path === 2
                        ? t("Coba soal baru", "Try new problem")
                        : t("Coba dengan gambar", "Explore visually")
                      : step === 5
                        ? s.checked
                          ? t("Coba soal baru", "Try new problem")
                          : t("Periksa", "Check")
                        : step === 6
                          ? t("Lihat hasil", "View report")
                          : t("Lanjut", "Next")}
                    <ArrowRight />
                  </button>
                  {[0, 3].includes(step) && (
                    <button type="button" onClick={() => submit(true)}>
                      {unknown}
                    </button>
                  )}
                </div>
              )}
            </form>
          </section>
        ) : (
          <>
            <div className="heading">
              <h2>
                {t("Dua cara, satu jawaban", "Two approaches, one answer")}
              </h2>
              <b className="badge">
                {t("Data simulasi", "Illustrative examples")}
              </b>
            </div>
            <p>{all[1].intro}</p>
            <div className="compare">
              {cases.slice(0, 2).map((a, j) => (
                <button
                  key={j}
                  className={"panel " + (person % 2 === j ? "chosen" : "")}
                  onClick={() => P(j)}
                >
                  <b>
                    {j ? "B" : "A"} · {fmt(a.first, 1)}
                  </b>
                  <span>
                    {a.method ? "20% + 10% = 30%" : "160000 − 20000 = 140000"}
                  </span>
                  <strong>{titles(1)[diagnose(1, a)]} →</strong>
                </button>
              ))}
            </div>
            <div className="compare">
              <section className="panel paper">
                <b className="kicker">
                  {person ? "B" : "A"} ·{" "}
                  {t("Bukti simulasi", "Simulated evidence")}
                </b>
                <h2>{titles(1)[ep]}</h2>
                {answers(ex)}
                <p>
                  <Lightbulb />{" "}
                  {ep === 1
                    ? t(
                        "Bagi harga baru menjadi sepuluh bagian.",
                        "Split the new price into ten equal parts.",
                      )
                    : t(
                        "Bandingkan harga awal dan harga setelah tiap diskon.",
                        "Compare the starting price with each reduced price.",
                      )}
                </p>
                <button className="primary" onClick={() => start(1, true)}>
                  {t("Coba sendiri", "Try it yourself")}
                  <ArrowRight />
                </button>
              </section>
              <Visual key={person} i={1} path={ep} t={t} />
            </div>
          </>
        )}
      </main>
      <footer className="wrap">
        <span>MathLens</span> ·{" "}
        {t(
          "Foto diproses di perangkat.",
          "Photos are processed on your device.",
        )}
      </footer>
    </>
  );
}
