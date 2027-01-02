import { sameAnswer } from "./score";
import { useEffect, useState } from "react";
import type { T } from "./content";
type Item = { prompt: string; answer?: string; source?: string };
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
export default function School({
  t,
  draft,
  clearDraft,
}: {
  t: T;
  draft?: Item;
  clearDraft: () => void;
}) {
  const [data, D] = useState<Data>(),
    [items, I] = useState<Item[]>([]),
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
        result.error ||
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
      if (action === "generate") I(await request(action, form));
      else if (action === "open") {
        I(await request(action, form));
        Q(selected);
      } else {
        if (action === "save") form.set("items", JSON.stringify(items));
        if (action === "submit")
          form.set("answers", JSON.stringify(form.getAll("answer")));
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
  useEffect(() => {
    if (user && draft) {
      I([draft]);
      clearDraft();
    }
  }, [user, draft, clearDraft]);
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
  const results = data?.results?.filter((r) => r.qid === quiz?.id) || [];
  return (
    <section className="panel school">
      {error && <p role="alert">{error}</p>}
      {draft && !user && (
        <p>
          {t(
            "Masuk untuk menyimpan soal kamera.",
            "Sign in to save your camera exercise.",
          )}
        </p>
      )}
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
                {items[0].answer !== undefined ? (
                  <>
                    {items.map((q, i) => (
                      <div className="proof" key={i}>
                        <b>{q.prompt}</b>
                        <p>
                          {t("Kunci", "Key")} · {q.answer}
                        </p>
                        <small>{q.source}</small>
                      </div>
                    ))}
                    <h3>{t("Hasil latihan", "Results")}</h3>
                    {results.map((r) => (
                      <details key={r.uid}>
                        <summary>
                          {r.name} · {r.score}/{items.length}
                        </summary>
                        {JSON.parse(r.answers).map((a: string, i: number) => (
                          <p key={i}>
                            {items[i].prompt} → {a}{" "}
                            {sameAnswer(a, items[i].answer) ? "✓" : "✗"}
                          </p>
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
                    {quiz.owner === user.id && (
                      <button
                        onClick={() =>
                          I(items.map((q) => ({ prompt: q.prompt })))
                        }
                      >
                        {t("Kerjakan sendiri", "Take quiz")}
                      </button>
                    )}
                  </>
                ) : (
                  <form onSubmit={submit("submit")}>
                    <input type="hidden" name="id" value={quiz.id} />
                    {items.map((q, i) => (
                      <label key={i}>
                        {q.prompt}
                        <input
                          name="answer"
                          maxLength={500}
                          required
                          autoComplete="off"
                        />
                      </label>
                    ))}
                    <button className="primary">
                      {t("Kirim jawaban", "Submit answers")}
                    </button>
                  </form>
                )}
              </>
            ) : items.length ? (
              <form onSubmit={submit("save")}>
                <h2>{t("Periksa soal", "Review questions")}</h2>
                <input
                  name="title"
                  required
                  maxLength={100}
                  placeholder={t("Judul latihan", "Quiz title")}
                />
                {items.map((q, i) => (
                  <div className="proof" key={i}>
                    <small>{q.source}</small>
                    {(["prompt", "answer"] as const).map((k) => (
                      <label key={k}>
                        {k === "prompt"
                          ? t("Soal", "Question")
                          : t("Kunci", "Answer")}
                        <textarea
                          required
                          maxLength={500}
                          value={q[k]}
                          onChange={(e) =>
                            I(
                              items.map((it, j) =>
                                j === i ? { ...it, [k]: e.target.value } : it,
                              ),
                            )
                          }
                        />
                      </label>
                    ))}
                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => I(items.filter((_, j) => j !== i))}
                      >
                        {t("Hapus soal", "Remove")}
                      </button>
                    )}
                  </div>
                ))}
                <button className="primary">
                  {t("Simpan latihan", "Save quiz")}
                </button>
              </form>
            ) : (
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
                <h2>{t("Buat soal dari materi", "Create questions")}</h2>
                <form onSubmit={submit("generate")}>
                  <label>
                    PDF, DOCX, TXT · 3 MB
                    <input type="file" name="file" accept=".pdf,.docx,.txt" />
                  </label>
                  <textarea
                    name="text"
                    rows={4}
                    placeholder={t(
                      "Atau tempel materi di sini…",
                      "Or paste your notes here…",
                    )}
                  />
                  <p>
                    {t(
                      "Hingga 10 soal isian. Periksa kunci sebelum menyimpan.",
                      "Up to 10 fill-in questions. Review the keys before saving.",
                    )}
                  </p>
                  <button className="primary">
                    {t("Buat soal", "Generate")}
                  </button>
                </form>
                <h2>{t("Latihan dan tugas", "Quizzes and assignments")}</h2>
                {data.quizzes.map((q) => (
                  <div className="proof" key={q.id}>
                    <button
                      onClick={() => {
                        const f = new FormData();
                        f.set("id", String(q.id));
                        run("open", f, q);
                      }}
                    >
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
    </section>
  );
}
