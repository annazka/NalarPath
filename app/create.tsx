import { useEffect, useRef, useState } from "react";
import type { T } from "./content";
import {
  AiError,
  checkDevice,
  disposeAi,
  DOWNLOAD_MB,
  Failure,
  generateAi,
  isLoaded,
  Model,
  Outcome,
  Progress,
  Settings,
} from "./ai";
import {
  cleanItem,
  isDuplicate,
  Item,
  MAX_EXPLANATION,
  MAX_ITEMS,
  MAX_MATERIAL,
  MAX_TEXT,
  normalizeMaterial,
  Reject,
} from "./quiz";

type Method = "ai" | "quick";
// The key is tracked by position, so typing an identical option cannot move it.
type Draft = Item & { key: number; method: Method; correct: number };
const finish = (q: Draft) =>
  cleanItem(q.type === "choice" ? { ...q, answer: q.options[q.correct] } : q);
type Props = {
  t: T;
  hidden: boolean;
  request: (action: string, form?: FormData) => Promise<any>;
  onDraft: (open: boolean) => void;
  onSaved: () => void;
};
let keys = 0;

export default function Create({
  t,
  hidden,
  request,
  onDraft,
  onSaved,
}: Props) {
  const [material, setMaterial] = useState(""),
    [method, setMethod] = useState<Method>("quick"),
    [settings, setSettings] = useState<Settings>({
      count: 5,
      kind: "choice",
      level: "SMP",
      lang: t("id", "en") as Settings["lang"],
      difficulty: "sedang",
    }),
    [model, setModel] = useState<Model>(),
    [blocked, setBlocked] = useState<Failure>(),
    [consent, setConsent] = useState(false),
    [items, setItems] = useState<Draft[]>([]),
    [preview, setPreview] = useState(false),
    [title, setTitle] = useState(""),
    [checked, setChecked] = useState(false),
    [busy, setBusy] = useState<"" | "file" | "quick" | "ai" | "save">(""),
    [target, setTarget] = useState<number>(),
    [progress, setProgress] = useState<Progress>(),
    [error, setError] = useState(""),
    [failed, setFailed] = useState<Failure>(),
    [note, setNote] = useState("");
  const abort = useRef<AbortController>(null),
    heading = useRef<HTMLHeadingElement>(null);
  const ai = method === "ai";

  useEffect(() => {
    const leave = () => disposeAi();
    addEventListener("pagehide", leave);
    return () => {
      removeEventListener("pagehide", leave);
      abort.current?.abort();
      disposeAi();
    };
  }, []);
  useEffect(() => {
    onDraft(preview);
    if (preview) heading.current?.focus();
  }, [preview]);

  const failure = (reason: Failure) =>
    ({
      webgpu: t(
        "Browser atau perangkat ini tidak mendukung WebGPU, jadi AI lokal tidak tersedia.",
        "This browser or device does not support WebGPU, so local AI is unavailable.",
      ),
      device: t(
        "GPU atau memori perangkat ini tidak cukup untuk AI lokal.",
        "This device does not have enough GPU capacity or memory for local AI.",
      ),
      storage: t(
        "Ruang penyimpanan browser tidak cukup untuk mengunduh model.",
        "The browser does not have enough storage for the model download.",
      ),
      network: t(
        "Unduhan model gagal. Periksa koneksi lalu coba lagi.",
        "The model download failed. Check your connection and try again.",
      ),
      timeout: t(
        "AI lokal terlalu lama merespons dan dihentikan.",
        "Local AI took too long to respond and was stopped.",
      ),
      memory: t(
        "GPU kehabisan memori. Tutup tab lain lalu coba lagi.",
        "The GPU ran out of memory. Close other tabs and try again.",
      ),
      failed: t(
        "AI lokal berhenti karena kesalahan.",
        "Local AI stopped because of an error.",
      ),
      cancelled: t("Proses dibatalkan.", "Cancelled."),
    })[reason];
  function explain(result: Outcome, requested: number) {
    const reasons: Record<Reject, string> = {
      format: t("format tidak valid", "invalid format"),
      kind: t("jenis soal keliru", "wrong question type"),
      explanation: t("tanpa pembahasan", "no explanation"),
      quote: t("kutipan tidak ada di materi", "quote not found in the notes"),
      duplicate: t("soal berulang", "duplicate question"),
      ambiguous: t("opsi ambigu", "ambiguous options"),
      arithmetic: t("hitungan keliru", "wrong arithmetic"),
    };
    const parts = [];
    if (result.target < requested)
      parts.push(
        t(
          `Materi pendek, jadi target dikurangi dari ${requested} menjadi ${result.target} soal.`,
          `The notes are short, so the target was reduced from ${requested} to ${result.target} questions.`,
        ),
      );
    if (result.items.length < result.target)
      parts.push(
        t(
          `${result.items.length} dari ${result.target} soal lolos pemeriksaan.`,
          `${result.items.length} of ${result.target} questions passed the checks.`,
        ),
      );
    const rejected = Object.entries(result.rejected)
      .map(([reason, n]) => `${reasons[reason]} (${n})`)
      .join(", ");
    if (rejected)
      parts.push(t("Keluaran ditolak: ", "Rejected output: ") + rejected + ".");
    return parts.join(" ");
  }

  async function task(name: typeof busy, work: () => Promise<void>) {
    setBusy(name);
    setError("");
    setFailed(undefined);
    setNote("");
    try {
      await work();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
      setTarget(undefined);
      setProgress(undefined);
    }
  }
  async function choose(next: Method) {
    setMethod(next);
    setError("");
    setFailed(undefined);
    if (next !== "ai" || model) return;
    setBlocked(undefined);
    try {
      setModel(await checkDevice());
    } catch (e) {
      setBlocked(e instanceof AiError ? e.reason : "failed");
    }
  }
  const upload = (input: HTMLInputElement) =>
    task("file", async () => {
      const file = input.files?.[0];
      if (!file) return;
      if (file.size > 3000000) {
        input.value = "";
        throw Error(t("Maksimal 3 MB", "3 MB maximum"));
      }
      const form = new FormData();
      form.set("file", file);
      try {
        const result = await request("extract", form);
        setMaterial(result.text);
        setNote(
          t(
            "Teks berkas siap diperiksa di bawah.",
            "The file text is ready to check below.",
          ) +
            (result.truncated
              ? t(
                  " Berkas panjang: hanya 40 halaman dan 60.000 karakter pertama yang dipakai.",
                  " Long file: only the first 40 pages and 60,000 characters are used.",
                )
              : ""),
        );
      } finally {
        input.value = "";
      }
    });
  async function quick(count: number): Promise<Item[]> {
    const form = new FormData();
    form.set("text", normalizeMaterial(material));
    form.set("count", String(count));
    form.set("lang", t("id", "en"));
    return request("generate", form);
  }
  const draft = (list: Item[], by: Method): Draft[] =>
    list.map((q) => ({
      ...q,
      method: by,
      key: ++keys,
      correct: q.options.indexOf(q.answer),
    }));
  function show(list: Draft[]) {
    setItems(list);
    setChecked(false);
    setPreview(true);
  }
  const runQuick = () =>
    task("quick", async () => {
      const list = await quick(settings.count);
      show(draft(list, "quick"));
      if (list.length < settings.count)
        setNote(
          t(
            `Materi hanya cukup untuk ${list.length} dari ${settings.count} soal.`,
            `The notes only support ${list.length} of ${settings.count} questions.`,
          ),
        );
    });
  function local(options: Settings, avoid: string[] = []) {
    abort.current = new AbortController();
    return generateAi(
      normalizeMaterial(material),
      options,
      model,
      abort.current.signal,
      setProgress,
      avoid,
    );
  }
  const runAi = () =>
    task("ai", async () => {
      const result = await local(settings);
      setNote(explain(result, settings.count));
      setFailed(result.stopped);
      if (result.items.length) {
        show(draft(result.items, "ai"));
        const seconds = (ms: number) => (ms / 1000).toFixed(1);
        setNote(
          [
            explain(result, settings.count),
            `${model.id} · ${t("muat", "load")} ${seconds(result.loadMs)} s · ${t("generasi", "generation")} ${seconds(result.generateMs)} s`,
          ]
            .filter(Boolean)
            .join(" "),
        );
      } else if (!result.stopped) setFailed("failed");
    });
  const replace = (key: number, next: Partial<Draft>) => {
    setChecked(false);
    setItems((list) =>
      list.map((q) => (q.key === key ? { ...q, ...next } : q)),
    );
  };
  const regenerate = (old: Draft) => {
    setTarget(old.key);
    const others = items.map((q) => q.prompt);
    return task(old.method, async () => {
      setTarget(old.key);
      if (old.method === "quick") {
        const next = (await quick(MAX_ITEMS)).find(
          (q) =>
            !items.some((v) => v.source === q.source) &&
            !isDuplicate(q.prompt, others),
        );
        if (!next)
          throw Error(
            t(
              "Tidak ada kalimat lain yang bisa dijadikan soal. Soal lama dipertahankan.",
              "No other sentence can become a question. The old question was kept.",
            ),
          );
        replace(old.key, draft([next], "quick")[0]);
        return;
      }
      const result = await local(
        { ...settings, count: 1, kind: old.type },
        others,
      );
      setFailed(result.stopped);
      if (result.items.length) replace(old.key, draft(result.items, "ai")[0]);
      else
        setNote(
          t("Soal lama dipertahankan. ", "The old question was kept. ") +
            explain(result, 1),
        );
    });
  };
  const save = () =>
    task("save", async () => {
      const bad = items.findIndex(
        (q, i) =>
          !finish(q) ||
          items
            .slice(0, i)
            .some(
              (v) =>
                v.prompt.trim().toLowerCase() === q.prompt.trim().toLowerCase(),
            ),
      );
      if (bad >= 0)
        throw Error(
          t(
            `Soal ${bad + 1} belum valid. Pastikan semua isian terisi, opsi dan soal tidak kembar, dan kunci dipilih.`,
            `Question ${bad + 1} is not valid. Fill in every field, avoid duplicate options or questions, and pick a key.`,
          ),
        );
      const form = new FormData();
      form.set("title", title);
      form.set("items", JSON.stringify(items.map(finish)));
      await request("save", form);
      setItems([]);
      setTitle("");
      setPreview(false);
      onSaved();
    });

  const select = <K extends keyof Settings>(
    key: K,
    label: string,
    options: [Settings[K], string][],
    aiOnly = true,
  ) => (
    <label>
      {label}
      <select
        value={aiOnly && !ai ? "-" : String(settings[key])}
        disabled={aiOnly && !ai}
        onChange={(e) =>
          setSettings({
            ...settings,
            [key]: key === "count" ? Number(e.target.value) : e.target.value,
          })
        }
      >
        {aiOnly && !ai ? (
          <option value="-">
            {key === "kind"
              ? t("Isian singkat", "Short answer")
              : t("Mengikuti materi", "Follows the notes")}
          </option>
        ) : (
          options.map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))
        )}
      </select>
    </label>
  );
  const status = (
    <>
      <div aria-live="polite">
        {note && <p className="notice">{note}</p>}
        {busy === "ai" && progress && (
          <div className="notice">
            <p>
              {progress.phase === "load"
                ? t("Menyiapkan model", "Preparing the model") +
                  ` · ${Math.round(progress.percent * 100)}%`
                : t("Membuat soal", "Creating questions") +
                  ` · ${progress.valid}/${progress.target} ` +
                  t("soal tervalidasi", "questions validated")}
            </p>
            <progress
              aria-label={t("Progres AI", "AI progress")}
              value={progress.percent}
              max={1}
            />
          </div>
        )}
      </div>
      {busy === "ai" && (
        <button type="button" onClick={() => abort.current?.abort()}>
          {t("Batalkan", "Cancel")}
        </button>
      )}
      {(error || failed) && <p role="alert">{error || failure(failed)}</p>}
    </>
  );
  const fallback = (
    <button type="button" onClick={() => (choose("quick"), runQuick())}>
      {t("Pakai mode cepat", "Use quick mode")}
    </button>
  );

  if (preview)
    return (
      <div hidden={hidden}>
        <button
          type="button"
          disabled={!!busy}
          onClick={() => setPreview(false)}
        >
          ← {t("Kembali ke materi", "Back to notes")}
        </button>
        <h2 tabIndex={-1} ref={heading}>
          {t("Periksa soal", "Review questions")}
        </h2>
        <p>
          {t(
            "Pemeriksaan otomatis hanya mencakup format, kutipan, dan hitungan sederhana. Isi soal tetap bisa keliru, jadi periksa sendiri sebelum menyimpan.",
            "Automatic checks only cover format, quotes and simple arithmetic. Questions can still be wrong, so check them before saving.",
          )}
        </p>
        {status}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <fieldset disabled={!!busy}>
            <label>
              {t("Judul latihan", "Quiz title")}
              <input
                name="title"
                required
                maxLength={100}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>
            {items.map((q, i) => (
              <fieldset
                className="proof"
                key={q.key}
                aria-busy={target === q.key}
              >
                <small>
                  {t("Soal", "Question")} {i + 1} ·{" "}
                  {q.method === "ai"
                    ? t("Dibuat AI lokal", "Made by local AI")
                    : t("Dibuat mode cepat", "Made by quick mode")}
                </small>
                <label>
                  {t("Soal", "Question")}
                  <textarea
                    required
                    maxLength={MAX_TEXT}
                    value={q.prompt}
                    onChange={(e) => replace(q.key, { prompt: e.target.value })}
                  />
                </label>
                {q.type === "choice" ? (
                  <fieldset className="question">
                    <legend>
                      {t("Opsi, pilih kuncinya", "Options, select the key")}
                    </legend>
                    <div className="options">
                      {q.options.map((o, j) => (
                        <div className="check" key={j}>
                          <input
                            type="radio"
                            name={"key-" + q.key}
                            aria-label={
                              t("Jadikan kunci opsi ", "Use as key: option ") +
                              (j + 1)
                            }
                            required
                            checked={q.correct === j}
                            onChange={() => replace(q.key, { correct: j })}
                          />
                          <input
                            aria-label={t("Opsi ", "Option ") + (j + 1)}
                            required
                            maxLength={MAX_TEXT}
                            value={o}
                            onChange={(e) => {
                              const value = e.target.value;
                              replace(q.key, {
                                options: q.options.map((v, k) =>
                                  k === j ? value : v,
                                ),
                              });
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  </fieldset>
                ) : (
                  <label>
                    {t("Kunci", "Answer")}
                    <textarea
                      required
                      maxLength={MAX_TEXT}
                      value={q.answer}
                      onChange={(e) =>
                        replace(q.key, { answer: e.target.value })
                      }
                    />
                  </label>
                )}
                <label>
                  {t("Pembahasan", "Explanation")}
                  <textarea
                    required
                    rows={5}
                    maxLength={MAX_EXPLANATION}
                    value={q.explanation}
                    onChange={(e) =>
                      replace(q.key, { explanation: e.target.value })
                    }
                  />
                </label>
                <small>{t("Kutipan materi", "Source quote")}</small>
                <blockquote>{q.source}</blockquote>
                <div className="row">
                  <button type="button" onClick={() => regenerate(q)}>
                    {t("Buat ulang soal", "Regenerate")}
                  </button>
                  {items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        setChecked(false);
                        setItems(items.filter((v) => v.key !== q.key));
                      }}
                    >
                      {t("Hapus soal", "Remove")}
                    </button>
                  )}
                </div>
              </fieldset>
            ))}
            <label className="check">
              <input
                type="checkbox"
                required
                checked={checked}
                onChange={(e) => setChecked(e.target.checked)}
              />
              {t(
                "Saya sudah memeriksa soal, kunci, pembahasan, dan kutipan.",
                "I have checked the questions, keys, explanations and quotes.",
              )}
            </label>
            <button className="primary">
              {t("Simpan latihan", "Save quiz")}
            </button>
          </fieldset>
        </form>
      </div>
    );
  const waiting = ai && !model && !blocked;
  return (
    <div hidden={hidden}>
      <h2>{t("Buat soal dari materi", "Create questions")}</h2>
      {items.length > 0 && (
        <p>
          <button
            type="button"
            disabled={!!busy}
            onClick={() => setPreview(true)}
          >
            {t("Lanjutkan pratinjau", "Resume preview")} ({items.length}) →
          </button>
          {t(
            "Hasil baru akan menggantikan pratinjau ini.",
            "New results will replace this preview.",
          )}
        </p>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (ai) runAi();
          else runQuick();
        }}
      >
        <fieldset disabled={!!busy}>
          <label>
            PDF, DOCX, TXT · 3 MB
            <input
              type="file"
              accept=".pdf,.docx,.txt"
              onChange={(e) => upload(e.target)}
            />
          </label>
          <label>
            {t("Materi", "Notes")}
            <textarea
              name="text"
              rows={6}
              required
              maxLength={MAX_MATERIAL}
              value={material}
              onChange={(e) => setMaterial(e.target.value)}
              placeholder={t(
                "Atau tempel materi di sini…",
                "Or paste your notes here…",
              )}
            />
          </label>
          <small>
            {t(
              "Berkas dan mode cepat diproses server NalarPath tanpa menyimpan berkas asli. AI lokal berjalan di perangkatmu dan materi tidak dikirim ke penyedia model. Soal dan kutipan tersimpan saat kamu menekan Simpan.",
              "Files and quick mode are processed by the NalarPath server without keeping the original file. Local AI runs on your device and your notes are not sent to a model provider. Questions and quotes are stored when you press Save.",
            )}
          </small>
          <fieldset className="question">
            <legend>{t("Metode", "Method")}</legend>
            <div className="options">
              <label>
                <input
                  type="radio"
                  name="method"
                  checked={!ai}
                  onChange={() => choose("quick")}
                />
                <span>
                  {t("Mode cepat", "Quick mode")}
                  <small>
                    {t(
                      "Isian dari istilah di kalimat, tanpa AI dan tanpa unduhan.",
                      "Fill-in questions from terms in sentences. No AI, no download.",
                    )}
                  </small>
                </span>
              </label>
              <label>
                <input
                  type="radio"
                  name="method"
                  checked={ai}
                  onChange={() => choose("ai")}
                />
                <span>
                  {t("AI lokal", "Local AI")}
                  <small>
                    {t(
                      "Pilihan ganda atau isian dengan pembahasan. Butuh WebGPU dan unduhan model.",
                      "Multiple choice or short answer with explanations. Needs WebGPU and a model download.",
                    )}
                  </small>
                </span>
              </label>
            </div>
          </fieldset>
          <div className="settings">
            {select(
              "count",
              t("Jumlah soal", "Number of questions"),
              Array.from({ length: MAX_ITEMS }, (_, i) => [
                i + 1,
                String(i + 1),
              ]),
              false,
            )}
            {select("kind", t("Jenis soal", "Question type"), [
              ["choice", t("Pilihan ganda", "Multiple choice")],
              ["short", t("Isian singkat", "Short answer")],
            ])}
            {select("level", t("Jenjang", "School level"), [
              ["SD", t("SD", "Primary (SD)")],
              ["SMP", t("SMP", "Junior high (SMP)")],
              ["SMA", t("SMA", "Senior high (SMA)")],
            ])}
            {select("lang", t("Bahasa soal", "Question language"), [
              ["id", "Indonesia"],
              ["en", "English"],
            ])}
            {select("difficulty", t("Kesulitan", "Difficulty"), [
              ["mudah", t("Mudah", "Easy")],
              ["sedang", t("Sedang", "Medium")],
              ["sulit", t("Sulit", "Hard")],
            ])}
          </div>
          {waiting && <p>{t("Memeriksa perangkat…", "Checking device…")}</p>}
          {ai && blocked && (
            <p role="alert">
              {failure(blocked)}{" "}
              {t("Mode cepat tetap bisa dipakai.", "Quick mode still works.")}
            </p>
          )}
          {ai && model && (
            <label className="check">
              <input
                type="checkbox"
                required
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
              />
              <span>
                {t(
                  `Saya setuju mengunduh model sekitar ${DOWNLOAD_MB} MB dari Hugging Face dan GitHub.`,
                  `I agree to download a model of about ${DOWNLOAD_MB} MB from Hugging Face and GitHub.`,
                )}
                <small>
                  {model.id} · {t("memori GPU sekitar", "GPU memory of about")}{" "}
                  {(model.memory / 1000).toFixed(1)} GB ·{" "}
                  {t(
                    "disimpan di cache browser, jadi biasanya hanya diunduh sekali",
                    "kept in the browser cache, so it is usually downloaded once",
                  )}
                </small>
              </span>
            </label>
          )}
          {!(ai && blocked) && (
            <button className="primary" disabled={waiting}>
              {ai && failed
                ? t("Coba lagi", "Try again")
                : ai && !isLoaded()
                  ? t("Unduh dan buat soal", "Download and generate")
                  : t("Buat soal", "Generate")}
            </button>
          )}
          {ai && (blocked || failed) && fallback}
        </fieldset>
      </form>
      {status}
    </div>
  );
}
