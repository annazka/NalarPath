"use client";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Mark } from "./brand";
import "./welcome.css";
export default function Welcome({
  lang,
  mode,
  dest = "dashboard",
}: {
  lang: string;
  mode: string;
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
    register = t("Buat akun", "Create account");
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
          <Mark />
          NalarPath
        </a>
        <a
          className="pill"
          href={(en ? "/id/" : "/en/") + mode + "/" + next}
        >
          {en ? "ID" : "EN"}
        </a>
      </div>
      <main className="auth">
        <aside aria-hidden="true">
          <p>
            {t(
              "Pindai benda di sekitarmu dan pelajari bentuknya dalam 3D.",
              "Scan an object around you and explore its shape in 3D.",
            )}
          </p>
          <svg viewBox="0 0 400 240">
            <path d="M20 220V170L90 100H200L250 50V30" />
            <path d="M90 100L140 150H300L340 110H380" />
            <circle cx="20" cy="220" r="11" />
            <circle cx="90" cy="100" r="11" />
            <circle cx="200" cy="100" r="11" />
            <circle cx="380" cy="110" r="11" />
            <circle cx="250" cy="30" r="17" />
          </svg>
        </aside>
        <form onSubmit={submit}>
          <h1>{signup ? register : login}</h1>
          <p>
            {signup
              ? t(
                  "Cukup nama pengguna dan kata sandi, tanpa email.",
                  "Just a username and password, no email.",
                )
              : t(
                  "Lanjutkan rute belajarmu.",
                  "Pick up your learning route.",
                )}
          </p>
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
    </div>
  );
}
