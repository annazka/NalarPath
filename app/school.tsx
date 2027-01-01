import { useEffect, useState } from "react";
import type { T } from "./content";
import Create from "./create";
import { isCorrect, Item, PublicItem } from "./quiz";
type Quiz = { id: number; title: string; owner: number; cid: number | null };
type Data = {
  user: { id: number; name: string; role: string } | null;
  classes: { id: number; title: string; code: string }[];
  quizzes: Quiz[];
  results: {
    qid: number;
    uid: number;
    name: string;
    score: number;
    answers: string;
  }[];
};
// The API answers in Indonesian; English pages translate the known messages.
const english: Record<string, string> = {
  "Data tidak valid": "Invalid data",
  "Maksimal 3 MB": "3 MB maximum",
  "Gunakan PDF, DOCX atau TXT": "Use PDF, DOCX or TXT",
  "Nama sudah dipakai": "That username is taken",
  "Nama atau sandi salah": "Wrong username or password",
  "Kode kelas tidak ditemukan": "Class code not found",
  "Latihan tidak tersedia": "This quiz is not available",
  "Berkas ini tidak berisi teks": "This file contains no text",
  "PDF ini tidak berisi teks, kemungkinan hasil pindai. Jalankan OCR lalu unggah lagi, atau tempel teksnya.":
    "This PDF has no text and is probably a scan. Run OCR and upload it again, or paste the text.",
  "Tambahkan kalimat lengkap dengan istilah yang jelas. PDF harus berisi teks.":
    "Add complete sentences with clear terms. PDFs must contain text.",
  "Periksa format materi dan coba lagi.":
    "Check the format of your notes and try again.",
};
const MISTAKE = /^(?:Kesalahan umum|Common mistake)\s*:\s*/i;
function Review({ q, answer, t }: { q: Item; answer?: string; t: T }) {
  const lines = (q.explanation || "").split("\n"),
    mistake = lines.find((v) => MISTAKE.test(v)),
    steps = lines.filter((v) => v !== mistake).join("\n"),
    right = answer !== undefined && isCorrect(q, answer);
  return (
    <div className="proof">
      <b className="plain">{q.prompt}</b>
      {q.options.length > 0 && (
        <ul className="choices">
          {q.options.map((o) => (
            <li
              key={o}
              className={o === q.answer ? "right" : o === answer ? "wrong" : ""}
            >
              {o}
              {o === q.answer && <strong> · {t("Kunci", "Key")}</strong>}
              {o === answer && (
                <strong> · {t("Jawaban dikirim", "Submitted answer")}</strong>
              )}
            </li>
          ))}
        </ul>
      )}
      <dl className="versus">
        {answer !== undefined && (
          <div className={right ? "right" : "wrong"}>
            <dt>
              {t("Jawaban dikirim", "Submitted answer")} ·{" "}
              {right
                ? t("✓ Benar", "✓ Correct")
                : t("✗ Belum tepat", "✗ Incorrect")}
            </dt>
            <dd>{answer}</dd>
          </div>
        )}
        <div className="right">
          <dt>{t("Kunci", "Key")}</dt>
          <dd>{q.answer}</dd>
        </div>
      </dl>
      {steps.trim() && (
        <>
          <h4>{t("Langkah penyelesaian", "Solution steps")}</h4>
          <p className="plain">{steps}</p>
        </>
      )}
      {mistake && (
        <>
          <h4>{t("Kesalahan yang mungkin terjadi", "Possible mistake")}</h4>
          <p className="plain">{mistake.replace(MISTAKE, "")}</p>
        </>
      )}
      {q.source && (
        <>
          <h4>{t("Kutipan materi", "Source quote")}</h4>
          <blockquote>{q.source}</blockquote>
        </>
      )}
    </div>
  );
}
export default function School({ t }: { t: T }) {
  const [data, D] = useState<Data>(),
    [items, I] = useState<(Item | PublicItem)[]>([]),
    [drafting, setDrafting] = useState(false),
    [quiz, Q] = useState<Quiz>(),
    [error, E] = useState(""),
    [busy, B] = useState(false);
  const user = data?.user,
    teacher = user?.role === "teacher";
  async function request(action: string, form = new FormData()) {
    form.set("action", action);
    const res = await fetch("/api/school/", { method: "POST", body: form });
    const result = await res.json();
    if (!res.ok)
      throw Error(
        t(result.error, english[result.error] || result.error) ||
          t(
            "Sesi berakhir. Muat ulang halaman.",
            "Session expired. Reload the page.",
          ),
      );
    return result;
  }
  async function run(action: string, form = new FormData(), selected?: Quiz) {
    B(true);
    E("");
    try {
      if (action === "open") {
        const next = await request(action, form);
        D(await request("list"));
        I(next);
        Q(selected);
      } else {
        if (action === "submit")
          form.set(
            "answers",
            JSON.stringify(items.map((_, i) => form.get("answer-" + i))),
          );
        if (action !== "list") await request(action, form);
        D(await request("list"));
        if (action === "submit") I(await request("open", form));
        else {
          Q(undefined);
          I([]);
        }
      }
    } catch (e) {
      E(e.message);
    } finally {
      B(false);
    }
  }
  useEffect(() => {
    run("list");
  }, []);
  function submit(action: string) {
    return (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const form = event.currentTarget;
      const key =
        (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") ||
        action;
      run(key, new FormData(form));
    };
  }
  const close = () => {
    I([]);
    Q(undefined);
    E("");
  };
  function open(q: Quiz, take: boolean) {
    const form = new FormData();
    form.set("id", String(q.id));
    if (take) form.set("take", "1");
    run("open", form, q);
  }
  const results = data?.results?.filter((r) => r.qid === quiz?.id) || [],
    own = results.find((r) => r.uid === user?.id),
    review =
      items.length > 0 && "answer" in items[0] ? (items as Item[]) : null;
  return (
    <section className="panel school">
      {error && <p role="alert">{error}</p>}
      <fieldset disabled={busy}>
        {!data ? (
          error ? (
            <button onClick={() => run("list")}>
              {t("Coba lagi", "Retry")}
            </button>
          ) : (
            <p>{t("Memuat…", "Loading…")}</p>
          )
        ) : !user ? (
          <form onSubmit={submit("login")}>
            <h2>{t("Ruang belajar", "Study room")}</h2>
            <label>
              {t("Nama pengguna", "Username")}
              <input
                required
                name="name"
                autoComplete="username"
                placeholder="nama_123"
              />
            </label>
            <label>
              {t("Kata sandi", "Password")}
              <input
                required
                type="password"
                name="password"
                minLength={8}
                autoComplete="current-password"
              />
            </label>
            <label>
              {t("Peran untuk akun baru", "Role for new accounts")}
              <select name="role">
                <option value="student">{t("Pelajar", "Student")}</option>
                <option value="teacher">{t("Guru", "Teacher")}</option>
              </select>
            </label>
            <div className="row">
              <button className="primary">{t("Masuk", "Sign in")}</button>
              <button value="register">{t("Buat akun", "Register")}</button>
            </div>
          </form>
        ) : (
          <>
            <div className="between">
              <b>
                {user.name} ·{" "}
                {teacher ? t("Guru", "Teacher") : t("Pelajar", "Student")}
              </b>
              <button onClick={() => run("logout")}>
                {t("Keluar", "Sign out")}
              </button>
            </div>
            {items.length > 0 && (
              <button onClick={close}>← {t("Kembali", "Back")}</button>
            )}
            {quiz ? (
              <>
                <h2>{quiz.title}</h2>
                {review ? (
                  <>
                    {own && (
                      <p className="notice" role="status">
                        {t("Nilaimu", "Your score")} ·{" "}
                        <b>
                          {own.score}/{items.length}
                        </b>
                      </p>
                    )}
                    {review.map((q, i) => (
                      <Review
                        key={i}
                        q={q}
                        t={t}
                        answer={own && JSON.parse(own.answers)[i]}
                      />
                    ))}
                    {quiz.owner === user.id && (
                      <>
                        <h3>{t("Hasil latihan", "Results")}</h3>
                        {results.map((r) => (
                          <details key={r.uid}>
                            <summary>
                              {r.name} · {r.score}/{items.length}
                            </summary>
                            {review.map((q, i) => (
                              <Review
                                key={i}
                                q={q}
                                t={t}
                                answer={JSON.parse(r.answers)[i]}
                              />
                            ))}
                          </details>
                        ))}
                        {!results.length && (
                          <p>
                            {t(
                              "Belum ada jawaban siswa.",
                              "No student responses yet.",
                            )}
                          </p>
                        )}
                        {!own && (
                          <button onClick={() => open(quiz, true)}>
                            {t("Kerjakan sendiri", "Take quiz")}
                          </button>
                        )}
                      </>
                    )}
                  </>
                ) : (
                  <form onSubmit={submit("submit")}>
                    <input type="hidden" name="id" value={quiz.id} />
                    {items.map((q, i) =>
                      q.type === "choice" ? (
                        <fieldset key={i} className="question">
                          <legend className="plain">{q.prompt}</legend>
                          <div className="options">
                            {q.options.map((o) => (
                              <label key={o}>
                                <input
                                  type="radio"
                                  name={"answer-" + i}
                                  value={o}
                                  required
                                />
                                {o}
                              </label>
                            ))}
                          </div>
                        </fieldset>
                      ) : (
                        <label key={i} className="plain">
                          {q.prompt}
                          <input
                            name={"answer-" + i}
                            maxLength={500}
                            required
                            autoComplete="off"
                          />
                        </label>
                      ),
                    )}
                    <button className="primary">
                      {t("Kirim jawaban", "Submit answers")}
                    </button>
                  </form>
                )}
              </>
            ) : drafting ? null : (
              <>
                <h2>{t("Kelas", "Classes")}</h2>
                <form
                  className="row"
                  onSubmit={submit(teacher ? "class" : "join")}
                >
                  <input
                    name={teacher ? "title" : "code"}
                    required
                    placeholder={
                      teacher
                        ? t("Nama kelas", "Class name")
                        : t("Kode kelas", "Class code")
                    }
                  />
                  <button className="primary">
                    {teacher
                      ? t("Buat kelas", "Create class")
                      : t("Gabung", "Join")}
                  </button>
                </form>
                {data.classes.map((c) => (
                  <p key={c.id}>
                    {c.title}{" "}
                    {c.code && (
                      <b>
                        · {t("Kode", "Code")} {c.code}
                      </b>
                    )}
                  </p>
                ))}
                <h2>{t("Latihan dan tugas", "Quizzes and assignments")}</h2>
                {data.quizzes.map((q) => (
                  <div className="proof" key={q.id}>
                    <button onClick={() => open(q, !teacher)}>
                      {q.title} →
                    </button>
                    <small>
                      {data.classes.find((c) => c.id === q.cid)?.title ||
                        t("Pribadi", "Private")}{" "}
                      · {data.results.filter((r) => r.qid === q.id).length}{" "}
                      {t("hasil", "results")}
                    </small>
                    {teacher && !q.cid && data.classes.length > 0 && (
                      <form className="row" onSubmit={submit("publish")}>
                        <input type="hidden" name="id" value={q.id} />
                        <select name="cid">
                          {data.classes.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.title}
                            </option>
                          ))}
                        </select>
                        <button>{t("Tugaskan", "Assign")}</button>
                      </form>
                    )}
                  </div>
                ))}
              </>
            )}
          </>
        )}
      </fieldset>
      {user && (
        <Create
          key={user.id}
          t={t}
          hidden={!!quiz}
          request={request}
          onDraft={setDrafting}
          onSaved={() => run("list")}
        />
      )}
    </section>
  );
}
