"use client";
import { useEffect, useState } from "react";
import { ScanLine, ArrowRight, BookOpen, Box, Ruler } from "lucide-react";
import "./welcome.css";
export default function Welcome({
  lang,
  mode = "",
  signed = false,
  dest = "dashboard",
}: {
  lang: string;
  mode?: string;
  signed?: boolean;
  dest?: string;
}) {
  const en = lang === "en",
    t = (a: string, b: string) => (en ? b : a),
    root = "/" + lang + "/",
    signup = mode === "signup";
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const login = t("Masuk", "Sign in"),
    register = t("Buat akun", "Create account"),
    dashboard = t("Buka dashboard", "Open dashboard");
  const next = "?next=" + dest;
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(e.currentTarget);
    form.set("action", signup ? "register" : "login");
    try {
      const r = await fetch("/api/school/", { method: "POST", body: form });
      if (!r.ok) {
        const message = (await r.json()).error || "";
        setError(
          en
            ? r.status === 503
              ? "Service unavailable. Please try again later."
              : message === "Nama sudah dipakai"
                ? "Username already taken."
                : message === "Nama atau sandi salah"
                  ? "Incorrect username or password."
                  : "Check your username and password and try again."
            : message || "Coba lagi.",
        );
        return;
      }
      location.replace(root + dest + "/");
    } catch {
      setError(t("Periksa koneksimu.", "Check your connection."));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="welcome">
      <div className="wrap between mast">
        <a className="brand" href={root}>
          <span>
            <ScanLine />
          </span>
          MathLens
        </a>
        <div className="row">
          <a href={(en ? "/id/" : "/en/") + (mode ? mode + "/" + next : "")}>
            {en ? "ID" : "EN"}
          </a>
          {!mode && (
            <a
              className="pill"
              href={root + (signed ? "dashboard/" : "login/")}
            >
              {signed ? dashboard : login}
            </a>
          )}
        </div>
      </div>
      {mode ? (
        <main className="auth">
          <form onSubmit={submit}>
            <b className="kicker">{t("Akun pelajar", "Student account")}</b>
            <h1>{signup ? register : login}</h1>
            <label>
              {t("Nama pengguna", "Username")}
              <input
                name="name"
                required
                pattern="[a-zA-Z0-9_]{3,32}"
                autoComplete="username"
                autoCapitalize="none"
              />
            </label>
            <small>
              {t(
                "3–32 huruf, angka, atau garis bawah.",
                "3–32 letters, digits or underscores.",
              )}
            </small>
            <label>
              {t("Kata sandi", "Password")}
              <input
                name="password"
                required
                minLength={8}
                maxLength={128}
                type="password"
                autoComplete={signup ? "new-password" : "current-password"}
              />
            </label>
            <small>{t("Minimal 8 karakter.", "At least 8 characters.")}</small>
            {error && <p role="alert">{error}</p>}
            <button className="primary" disabled={busy}>
              {busy ? "…" : signup ? register : login}
              <ArrowRight />
            </button>
            <div>
              {signup
                ? t("Sudah punya akun?", "Have an account?")
                : t("Belum punya akun?", "New here?")}{" "}
              <a href={root + (signup ? "login/" : "signup/") + next}>
                {signup ? login : register}
              </a>
            </div>
          </form>
        </main>
      ) : (
        <main className="wrap">
          <section className="pitch">
            <div>
              <b className="kicker">
                <ScanLine />{" "}
                {t("Lab matematika untuk pelajar", "A math lab for students")}
              </b>
              <h1>
                {t("Satu foto,", "One photo,")}
                <br />
                <em>{t("banyak cara", "many ways")}</em>{" "}
                {t("belajar.", "to learn.")}
              </h1>
              <p>
                {t(
                  "Foto benda di sekitarmu. Putar model 3D, ukur sisinya, lalu ikuti langkah menghitung luas atau volume.",
                  "Photograph an everyday object. Rotate its 3D model, measure it and explore area or volume step by step.",
                )}
              </p>
              <a
                className="pill"
                href={root + (signed ? "dashboard/" : "signup/")}
              >
                {signed ? dashboard : t("Mulai belajar", "Start learning")}{" "}
                <ArrowRight />
              </a>
            </div>
            <svg
              className="diagram"
              viewBox="0 0 460 440"
              role="img"
              aria-label={t(
                "Contoh tabung dengan jari-jari 3 cm dan tinggi 12 cm",
                "Cylinder with radius 3 cm and height 12 cm",
              )}
            >
              <defs>
                <pattern
                  id="dots"
                  width="23"
                  height="23"
                  patternUnits="userSpaceOnUse"
                >
                  <circle cx="2" cy="2" r="1.4" fill="#90cabc" />
                </pattern>
                <linearGradient id="surface">
                  <stop stopColor="#0c7965" />
                  <stop offset=".35" stopColor="#36b696" />
                  <stop offset="1" stopColor="#00614f" />
                </linearGradient>
              </defs>
              <rect width="460" height="440" fill="url(#dots)" />
              <g transform="rotate(-12 220 220)">
                <ellipse
                  cx="210"
                  cy="353"
                  rx="112"
                  ry="38"
                  fill="#095747"
                  opacity=".12"
                />
                <path
                  d="M105 105v210a105 40 0 0 0 210 0V105"
                  fill="url(#surface)"
                />
                <g fill="none" stroke="#cdfff1" strokeDasharray="6 6">
                  <ellipse cx="210" cy="175" rx="105" ry="40" />
                  <ellipse cx="210" cy="245" rx="105" ry="40" />
                  <ellipse cx="210" cy="315" rx="105" ry="40" />
                </g>
                <ellipse
                  cx="210"
                  cy="105"
                  rx="105"
                  ry="40"
                  fill="#ffbe55"
                  stroke="#074f42"
                  strokeWidth="2"
                />
                <path
                  d="M210 105h105M340 105h20m-10 0v210m-10 0h20"
                  stroke="#053f36"
                  strokeWidth="3"
                />
                <circle cx="210" cy="105" r="5" fill="#053f36" />
              </g>
              <g fill="white">
                <rect x="183" y="28" width="120" height="42" rx="14" />
                <rect x="309" y="154" width="130" height="42" rx="14" />
                <rect x="24" y="330" width="172" height="58" rx="18" />
              </g>
              <g fill="#073f35" fontSize="19" fontWeight="800">
                <text x="204" y="56">
                  r = 3 cm
                </text>
                <text x="324" y="182">
                  h = 12 cm
                </text>
                <text x="43" y="367">
                  V = π × r² × h
                </text>
              </g>
            </svg>
          </section>
          <section className="benefits">
            {[
              [
                Box,
                t("Jelajahi 360°", "Explore in 360°"),
                t(
                  "Satu foto menghasilkan model dengan perkiraan sisi tersembunyi.",
                  "One photo produces a model with estimated hidden surfaces.",
                ),
              ],
              [
                Ruler,
                t("Pahami rumus", "Understand formulas"),
                t(
                  "Cocokkan ukuran dengan penggaris dan lihat perhitungan berubah.",
                  "Match measurements to a ruler and see the calculation change.",
                ),
              ],
              [
                BookOpen,
                t("Latihan pribadi", "Personal practice"),
                t(
                  "Ubah catatan PDF, DOCX, atau TXT menjadi kuis pribadi.",
                  "Turn PDF, DOCX or TXT notes into personal quizzes.",
                ),
              ],
            ].map(([Icon, label, desc]: any) => (
              <article key={label}>
                <Icon />
                <h3>{label}</h3>
                <p>{desc}</p>
              </article>
            ))}
          </section>
        </main>
      )}
    </div>
  );
}
