"use client";
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { ScanPreview } from "./lens";
import { Camera, ArrowDown, ArrowRight } from "lucide-react";
import { diagnose, learners, material, parse, type T } from "./content";
import { topics } from "./course";
import { Mark } from "./brand";
import { RouteMap } from "./route-map";
import { StageList, Stations } from "./stations";
import { Visual } from "./visual";
import { Handwriting } from "./handwriting";
import "./landing.css";
const Solid = dynamic(() => import("./solid"), { ssr: false });

// Runs `enter` once when the element comes close to the viewport.
function useOnceVisible(enter: () => void, options: IntersectionObserverInit) {
  const ref = useRef<any>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect();
        enter();
      }
    }, options);
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return ref;
}

function Reel({ lang, t }: { lang: string; t: T }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let auto = !reduced.matches;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio < 0.5) {
          video.pause();
        } else if (auto && !reduced.matches) {
          auto = false;
          video.play().catch(() => {});
        }
      },
      { threshold: [0, 0.5] },
    );
    const onMotion = () => {
      if (reduced.matches) {
        auto = false;
        video.pause();
      }
    };
    reduced.addEventListener("change", onMotion);
    observer.observe(video);
    return () => {
      observer.disconnect();
      reduced.removeEventListener("change", onMotion);
    };
  }, []);
  const file = "/video/nalarpath-" + lang;
  return (
    <video
      ref={ref}
      controls
      muted
      loop
      playsInline
      preload="none"
      poster={file + ".jpg"}
      width="1920"
      height="1080"
      aria-label={t(
        "Video fitur NalarPath, tanpa suara",
        "NalarPath feature video, no sound",
      )}
    >
      <source src={file + ".mp4"} type="video/mp4" />
      <source src={file + ".webm"} type="video/webm" />
    </video>
  );
}

function ModelDemo({ t }: { t: T }) {
  const [show, setShow] = useState(false),
    [step, setStep] = useState(0);
  const ref = useOnceVisible(() => setShow(true), { rootMargin: "240px" });
  const lesson = [
    [t("Jari-jari", "Radius"), "r = 6 ÷ 2 = 3 cm"],
    [t("Luas alas", "Base area"), "π × 3² ≈ 28.27 cm²"],
    [t("Volume", "Volume"), "π × 3² × 12 ≈ 339.29 cm³"],
  ];
  return (
    <div className="lp-model" ref={ref}>
      <div className="lp-model-view">
        {show && (
          <Solid
            shape={0}
            a={3}
            b={12}
            depthPercent={100}
            step={step}
            image={null}
            silhouette={null}
            profile={null}
            t={t}
          />
        )}
      </div>
      <div
        className="lp-steps"
        role="group"
        aria-label={t("Langkah volume tabung", "Cylinder volume steps")}
      >
        {lesson.map(([label], k) => (
          <button
            key={label}
            type="button"
            aria-pressed={step === k}
            onClick={() => setStep(k)}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="lp-formula" aria-live="polite">
        {lesson[step][1]}
      </p>
    </div>
  );
}

function Learners({ t }: { t: T }) {
  const [person, setPerson] = useState(0);
  const m = material(t)[1];
  const answers = learners[person];
  const money = (v: string) =>
    "Rp" + parse(v).toLocaleString(t("id-ID", "en-US"));
  return (
    <div className="lp-learners">
      <div
        className="lp-people"
        role="group"
        aria-label={t("Pilih siswa", "Choose a student")}
      >
        {["A", "B"].map((name, k) => (
          <button
            key={name}
            type="button"
            data-route={name.toLowerCase()}
            aria-pressed={person === k}
            onClick={() => setPerson(k)}
          >
            {t("Siswa ", "Student ") + name}
          </button>
        ))}
      </div>
      <div className="lp-evidence">
        <h3>{m.topics[diagnose(1, answers)]}</h3>
        <dl>
          <dt>{t("Jawaban awal", "First answer")}</dt>
          <dd>{money(answers.first)}</dd>
          <dt>{t("Cara", "Method")}</dt>
          <dd>{m.methods[answers.method]}</dd>
          <dt>{m.q}</dt>
          <dd>{m.opts[answers.base]}</dd>
          <dt>{m.calc}</dt>
          <dd>{money(answers.calc)}</dd>
        </dl>
        <p>
          <b>
            {t("Sesudah latihan, soal baru:", "After practice, a new problem:")}
          </b>{" "}
          {m.next}
        </p>
      </div>
      <Visual key={person} i={1} path={diagnose(1, answers)} t={t} />
    </div>
  );
}

export default function Landing({
  lang,
  signed = false,
}: {
  lang: string;
  signed?: boolean;
}) {
  const en = lang === "en",
    t: T = (a, b) => (en ? b : a),
    root = "/" + lang + "/";
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const start = root + (signed ? "scan/" : "login/?next=scan");
  const [preview, setPreview] = useState(false);
  const dashboard = t("Buka dashboard", "Open dashboard");
  const m = material(t);
  const scenes = [
    t(
      "Dua siswa menjawab Rp140.000 lewat rute yang berbeda.",
      "Two students reach Rp140,000 by different routes.",
    ),
    t(
      "Peta langkah menunjukkan bagian yang perlu diperiksa.",
      "The reasoning map shows what to revisit.",
    ),
    t(
      "Latihan visual menunjukkan harga setelah tiap diskon.",
      "Visual practice shows the price after each discount.",
    ),
    t(
      "Foto benda menjadi model 3D dengan rumusnya.",
      "A photo becomes a 3D model with its formula.",
    ),
    t(
      "Papan tulis menuliskan langkah, dan catatan menjadi kuis.",
      "The whiteboard writes each step, and notes become quizzes.",
    ),
  ];
  const faq = [
    [
      t("Apakah NalarPath menilai kemampuanku?", "Does NalarPath grade me?"),
      t(
        "Tidak. Peta langkah hanya indikasi dari satu soal, bukan asesmen terstandardisasi dan bukan nilai rapor.",
        "No. The reasoning map is a hint from a single problem, not a standardised assessment or a school grade.",
      ),
    ],
    [
      t("Apakah fotoku dikirim ke server?", "Are my photos uploaded?"),
      t(
        "Tidak. Foto dan kamera diproses di perangkatmu. Riwayat 15 latihan pindai terakhir juga tersimpan di perangkat.",
        "No. Photos and camera frames are processed on your device. Your last 15 scan exercises are stored there too.",
      ),
    ],
    [
      t("Materi apa saja yang tersedia?", "Which topics are included?"),
      t(
        "Tiga rute diagnosis (pecahan SD, diskon bertingkat SMP, peluang SMA) dan 16 materi benda nyata di papan tulis.",
        "Three diagnosis routes (primary fractions, middle-school stacked discounts, high-school probability) and 16 real-world whiteboard topics.",
      ),
    ],
    [
      t(
        "Bagaimana soal dibuat dari catatanku?",
        "How are questions made from my notes?",
      ),
      t(
        "Aturan sederhana memilih istilah dari kalimatmu dan membuat hingga 10 soal isian. PDF hasil pindai perlu OCR lebih dulu. Periksa kuncinya sebelum disimpan.",
        "Simple rules pick terms from your sentences and build up to 10 fill-in questions. Scanned PDFs need OCR first. Check the answer keys before saving.",
      ),
    ],
    [
      t("Apakah perlu akun?", "Do I need an account?"),
      t(
        "Demo di halaman ini bisa dicoba tanpa akun. Untuk latihan dan menyimpan kuis, cukup nama pengguna dan kata sandi, tanpa email.",
        "The demos on this page work without one. To practise and save quizzes you only need a username and password, no email.",
      ),
    ],
    [
      t("Apakah harus punya kamera?", "Do I need a camera?"),
      t(
        "Tidak. Kamu bisa mengunggah foto atau memakai contoh tabung.",
        "No. Upload a photo or use the cylinder example.",
      ),
    ],
    [
      t("Bisa pakai bahasa Inggris?", "Is it available in Indonesian?"),
      t(
        "Bisa. Seluruh alur tersedia dalam bahasa Indonesia dan Inggris, ganti kapan saja.",
        "Yes. Every flow is available in Indonesian and English, and you can switch at any time.",
      ),
    ],
  ];
  return (
    <div className="lp">
      <header className="lp-bar">
        <div className="lp-wrap">
          <a className="lp-brand" href={root}>
            <Mark />
            NalarPath
          </a>
          <nav aria-label={t("Bagian halaman", "Page sections")}>
            <a href="#fitur">{t("Fitur", "Features")}</a>
            <a href="#contoh">{t("Contoh", "Example")}</a>
            <a href="#faq">FAQ</a>
          </nav>
          <div className="lp-account">
            <a className="lp-lang" href={en ? "/id/" : "/en/"}>
              {en ? "ID" : "EN"}
            </a>
            <a
              className="lp-signin"
              href={root + (signed ? "dashboard/" : "login/")}
            >
              {signed ? dashboard : t("Masuk", "Sign in")}
            </a>
          </div>
        </div>
      </header>

      <main>
        <section className="lp-hero lp-wrap">
          <div>
            <h1 className="lp-title">
              {t("Pindai benda.", "Scan an object.")}{" "}
              <mark>{t("Belajar matematika.", "Learn the math.")}</mark>
            </h1>
            <div className="lp-intro">
              <p>
                {t(
                  "Foto kaleng, buku, atau bola. Putar model 3D, masukkan ukuran, lalu ikuti hitungannya di papan tulis dan coba soal sendiri.",
                  "Take a photo of a can, book or ball. Rotate the 3D model, enter your measurements and follow the whiteboard steps before trying a problem yourself.",
                )}
              </p>
              <div className="lp-actions">
                <a className="lp-cta" href={start}>
                  <Camera />
                  {t("Pindai benda", "Scan an object")}
                </a>
                <button
                  type="button"
                  className="lp-ghost"
                  aria-pressed={preview}
                  onClick={() => setPreview(!preview)}
                >
                  {preview
                    ? t("Lihat kaleng", "Show can")
                    : t("Coba 3D", "Try 3D")}
                  <ArrowRight />
                </button>
              </div>
            </div>
            <small className="scanHint">
              {t(
                "Foto diproses di perangkatmu. Sisi tersembunyi diperkirakan.",
                "Photos stay on your device. Hidden sides are estimated.",
              )}
            </small>
          </div>
          <div className="scanSample">
            {preview ? (
              <ModelDemo t={t} />
            ) : (
              <ScanPreview t={t} onClick={() => setPreview(true)} />
            )}
          </div>
        </section>

        <section className="lp-lines lp-wrap" id="fitur">
          <h2>
            {t(
              "Dari satu foto ke 16 materi matematika.",
              "One photo. 16 ways to explore maths.",
            )}
          </h2>

          <article className="lp-line lp-blue">
            <div className="lp-copy">
              <h3>
                {t("Foto benda, putar jadi 3D", "Snap it, spin it in 3D")}
              </h3>
              <p>
                {t(
                  "Ambil foto atau unggah gambar. Pengenalan objek dan model 3D berjalan di perangkatmu, jadi fotonya tidak dikirim ke server. Cocokkan ukuran dengan penggaris, lalu hitung luas atau volume selangkah demi selangkah.",
                  "Take or upload a photo. Detection and 3D modelling run on your device, so the photo never goes to a server. Match the ruler, then work out area or volume step by step.",
                )}
              </p>
              <p>
                {t(
                  "Bentuk foto bisa diperbaiki siluetnya, dan latihannya bisa disimpan ke Materiku.",
                  "You can refine the outline, and save the practice question to your notes.",
                )}
              </p>
            </div>
            <div className="lp-demo">
              <ModelDemo t={t} />
            </div>
          </article>

          <article className="lp-line lp-sun">
            <div className="lp-copy">
              <h3>
                {t(
                  "Papan tulis untuk 16 benda nyata",
                  "A whiteboard for 16 real things",
                )}
              </h3>
              <p>
                {t(
                  "Dari kaleng sampai struk belanja, langkah ditulis tangan satu per satu, bisa diputar ulang, lalu dicoba dengan angka baru.",
                  "From cans to receipts, each step is handwritten one at a time, can be replayed, then practised with new numbers.",
                )}
              </p>
              <ul className="lp-tags">
                {topics(t).map((topic) => (
                  <li key={topic.name}>{topic.name}</li>
                ))}
              </ul>
            </div>
            <div className="lp-demo lp-board">
              <Handwriting
                text={"V = π × r² × h\nπ × 3² × 12\n≈ 339.29 cm³"}
                final
                t={t}
              />
            </div>
          </article>

          <article className="lp-line lp-green">
            <div className="lp-copy">
              <h3>
                {t(
                  "Temukan langkah yang perlu diperiksa",
                  "Find the step worth checking",
                )}
              </h3>
              <p>
                {t(
                  "Jawab satu soal, ceritakan caramu, lalu dua pemeriksaan singkat. Peta langkah menunjukkan yang sudah sesuai dan yang perlu diperiksa, beserta buktinya. Tidak setuju? Pilih “Cara saya berbeda”.",
                  "Answer one problem, share your method, then take two short checks. The reasoning map shows what holds up and what to revisit, with the evidence. Disagree? Choose “I used another method”.",
                )}
              </p>
              <ul className="lp-tags">
                {m.map((topic) => (
                  <li key={topic.name}>
                    {topic.grade} · {topic.name}
                  </li>
                ))}
              </ul>
              <Stations t={t} />
            </div>
            <div className="lp-demo lp-map-sample">
              <h4>{t("Peta langkah Siswa B", "Student B’s reasoning map")}</h4>
              <StageList
                t={t}
                i={1}
                answers={learners[1]}
                path={diagnose(1, learners[1])}
              />
              <small>
                {t(
                  "Berdasarkan satu soal ini saja.",
                  "Based on this problem only.",
                )}
              </small>
            </div>
          </article>

          <article className="lp-line lp-violet">
            <div className="lp-copy">
              <h3>{t("Catatanmu jadi kuis", "Your notes become a quiz")}</h3>
              <p>
                {t(
                  "Unggah PDF, DOCX atau TXT hingga 3 MB, atau tempel teks. Kamu memeriksa soal dan kunci sebelum menyimpan; berkas aslinya tidak disimpan. Hasil latihan tercatat di akunmu.",
                  "Upload a PDF, DOCX or TXT up to 3 MB, or paste text. You check questions and keys before saving; the original file isn’t kept. Results stay in your account.",
                )}
              </p>
            </div>
            <div className="lp-demo lp-notes">
              <blockquote>
                {t(
                  "Fotosintesis adalah proses pembuatan makanan pada tumbuhan.",
                  "Photosynthesis is the process plants use to make food.",
                )}
              </blockquote>
              <ArrowDown aria-hidden="true" />
              <p className="lp-question">
                <span className="lp-blank">
                  <span className="vh">{t("kosong", "blank")}</span>
                </span>{" "}
                {t(
                  "adalah proses pembuatan makanan pada tumbuhan.",
                  "is the process plants use to make food.",
                )}
              </p>
              <small>
                {t("Kunci: Fotosintesis", "Answer key: Photosynthesis")}
              </small>
            </div>
          </article>
        </section>

        <section className="lp-reel" id="video">
          <div className="lp-wrap">
            <h2>
              {t("Semua fitur dalam 15 detik", "Every feature in 15 seconds")}
            </h2>
            <p>
              {t(
                "Tanpa suara, disusun dari layar aplikasi yang sebenarnya.",
                "Silent, and built from the app’s real screens.",
              )}
            </p>
            <Reel lang={lang} t={t} />
            <ol className="vh">
              {scenes.map((scene) => (
                <li key={scene}>{scene}</li>
              ))}
            </ol>
          </div>
        </section>

        <section className="lp-stories" id="contoh">
          <div className="lp-wrap">
            <h2>
              {t("Jawaban sama, latihan berbeda", "Same answer, new practice")}
            </h2>
            <p>
              {t(
                "Data simulasi. Pilih siswa, lalu geser diskonnya sendiri.",
                "Illustrative data. Pick a student, then move the discounts yourself.",
              )}
            </p>
            <RouteMap t={t} />
            <Learners t={t} />
          </div>
        </section>

        <section className="lp-facts lp-wrap">
          <h2>{t("Yang bisa kamu coba hari ini", "What you can try today")}</h2>
          <dl>
            {[
              [
                "16",
                t(
                  "materi benda nyata di papan tulis",
                  "real-world whiteboard topics",
                ),
              ],
              [
                "3",
                t(
                  "rute diagnosis untuk SD, SMP, dan SMA",
                  "diagnosis routes for primary to high school",
                ),
              ],
              [
                "8",
                t(
                  "perhentian dari soal awal sampai ringkasan",
                  "stops from first answer to report",
                ),
              ],
              [
                "10",
                t(
                  "soal isian maksimal dari satu materi unggahan",
                  "fill-in questions at most from one upload",
                ),
              ],
            ].map(([value, label]) => (
              <div key={value}>
                <dt>{value}</dt>
                <dd>{label}</dd>
              </div>
            ))}
          </dl>
          <p className="lp-context">
            {t(
              "Rerata matematika TKA 2026 adalah 43,41 untuk SD dan 40,34 untuk SMP (skala 0–100). Kementerian menyoroti penalaran dan pemecahan masalah. ",
              "Indonesia’s 2026 national maths assessment averaged 43.41 in primary and 40.34 in junior secondary school (0–100 scale). The ministry pointed to reasoning and problem solving. ",
            )}
            <a
              href="https://www.kemendikdasmen.go.id/siaran-pers/15444-hasil-tka-2026-resmi-dirilis-kemendikdasmen-dorong-evaluasi-pembelajaran-yang-lebih-presisi"
              target="_blank"
              rel="noreferrer"
            >
              {t("Siaran pers Kemendikdasmen", "Ministry press release")}
            </a>
          </p>
        </section>

        <section className="lp-faq lp-wrap" id="faq">
          <h2>{t("Pertanyaan yang sering muncul", "Common questions")}</h2>
          <div>
            {faq.map(([question, answer]) => (
              <details key={question}>
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="lp-end">
          <div className="lp-wrap">
            <svg
              className="lp-end-route"
              viewBox="0 0 600 80"
              aria-hidden="true"
            >
              <path d="M0 62H170L214 18H360L404 62H560" />
              <circle cx="170" cy="62" r="9" />
              <circle cx="360" cy="18" r="9" />
              <circle cx="560" cy="62" r="15" />
            </svg>
            <h2>
              {t(
                "Benda apa yang akan kamu pindai?",
                "What will you scan first?",
              )}
            </h2>
            <a className="lp-cta" href={start}>
              {t("Mulai memindai", "Start scanning")}
              <ArrowRight />
            </a>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-wrap">
          <span className="lp-brand">
            <Mark />
            NalarPath
          </span>
          <p>
            {t(
              "Visual bersifat ilustratif. Peta langkah adalah indikasi dari satu soal, bukan asesmen terstandardisasi. Foto diproses di perangkat.",
              "Visuals are illustrative. The reasoning map reflects one problem, not a standardised assessment. Photos are processed on your device.",
            )}
          </p>
        </div>
      </footer>
    </div>
  );
}
