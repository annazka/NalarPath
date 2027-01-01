import { DatabaseSync } from "node:sqlite";
import {
  randomBytes,
  scryptSync,
  timingSafeEqual,
  createHash,
} from "node:crypto";
import { mkdirSync } from "node:fs";
import { NextRequest, NextResponse } from "next/server";
import { PDFParse } from "pdf-parse";
import mammoth from "mammoth";
export const runtime = "nodejs";
const random = (n = 32) => randomBytes(n).toString("hex");
const hash = (v: string) => createHash("sha256").update(v).digest("hex");
const dir = process.env.NALAR_DATA_DIR || "data";
mkdirSync(dir, { recursive: true });
const db = new DatabaseSync(dir + "/school.db");
db.exec(`PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,name TEXT UNIQUE,role TEXT,salt TEXT,password TEXT);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,uid INTEGER,expires INTEGER);
CREATE TABLE IF NOT EXISTS classes(id INTEGER PRIMARY KEY,owner INTEGER,title TEXT,code TEXT UNIQUE);
CREATE TABLE IF NOT EXISTS members(cid INTEGER,uid INTEGER,PRIMARY KEY(cid,uid));
CREATE TABLE IF NOT EXISTS quizzes(id INTEGER PRIMARY KEY,owner INTEGER,title TEXT,body TEXT,cid INTEGER);
CREATE TABLE IF NOT EXISTS results(id INTEGER PRIMARY KEY,qid INTEGER,uid INTEGER,score INTEGER,answers TEXT,created TEXT DEFAULT CURRENT_TIMESTAMP,UNIQUE(qid,uid));`);
const sql = (query: string) => db.prepare(query);
function requireValid(ok: unknown, msg = "Data tidak valid") {
  if (!ok) throw Error(msg);
}
async function extract(file: File) {
  requireValid(file.size <= 3000000, "Maksimal 3 MB");
  const buf = Buffer.from(await file.arrayBuffer());
  if (/\.txt$/i.test(file.name)) return buf.toString();
  if (/\.docx$/i.test(file.name))
    return (await mammoth.extractRawText({ buffer: buf })).value;
  requireValid(/\.pdf$/i.test(file.name), "Gunakan PDF, DOCX atau TXT");
  const pdf = new PDFParse({ data: buf });
  try {
    return (await pdf.getText({ first: 40 })).text;
  } finally {
    await pdf.destroy();
  }
}
function generate(raw: string) {
  const items = [];
  const seen = new Set<string>();
  for (const line of raw.slice(0, 60000).split(/(?<=[.!?])\s+|\n+/)) {
    const sentence = line.trim().replace(/\s+/g, " ");
    if (sentence.length < 22 || sentence.length > 480) continue;
    const match = sentence.match(
      /^(.{3,90}?)\s+(?:adalah|merupakan|disebut|is|are)\s+(.{5,})/i,
    );
    const word =
      match?.[1] ||
      sentence
        .match(/\b[\p{L}]{6,}\b/gu)
        ?.sort((a, b) => b.length - a.length)[0];
    if (!word || seen.has(word.toLowerCase())) continue;
    seen.add(word.toLowerCase());
    items.push({
      prompt: sentence.replace(word, "_____"),
      answer: word,
      source: sentence,
    });
    if (items.length === 10) break;
  }
  requireValid(
    items.length,
    "Tambahkan kalimat lengkap dengan istilah yang jelas. PDF harus berisi teks.",
  );
  return items;
}
export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== req.headers.get("host"))
    return new Response(null, { status: 403 });
  const token = hash(req.cookies.get("np")?.value || "");
  const user = sql(
    "SELECT id,name,role FROM users JOIN sessions ON users.id=uid WHERE token=? AND expires>?",
  ).get(token, Date.now());
  const response = NextResponse.json({ ok: true });
  const cookie = (value: string, maxAge: number) =>
    response.cookies.set("np", value, {
      httpOnly: true,
      sameSite: "strict",
      secure: req.nextUrl.protocol === "https:",
      path: "/",
      maxAge,
    });
  try {
    const data = await req.formData();
    const field = (key: string) => String(data.get(key) || "").trim();
    const action = field("action"),
      title = field("title"),
      id = Number(field("id"));
    if (action === "logout") {
      sql("DELETE FROM sessions WHERE token=?").run(token);
      cookie("", 0);
      return response;
    }
    if (action === "register" || action === "login") {
      const name = field("name").toLowerCase(),
        password = String(data.get("password") || "");
      requireValid(
        /^[a-z0-9_]{3,32}$/.test(name) &&
          password.length >= 8 &&
          password.length <= 128,
        "Nama 3–32 karakter (huruf, angka, _) dan sandi 8–128 karakter",
      );
      if (action === "register") {
        const salt = random(),
          role = field("role");
        requireValid(["teacher", "student"].includes(role));
        const created = sql(
          "INSERT OR IGNORE INTO users(name,role,salt,password) VALUES(?,?,?,?)",
        ).run(name, role, salt, scryptSync(password, salt, 64).toString("hex"));
        requireValid(created.changes, "Nama sudah dipakai");
      }
      const row = sql("SELECT * FROM users WHERE name=?").get(name);
      const key = scryptSync(password, String(row?.salt || "unknown"), 64);
      requireValid(
        row && timingSafeEqual(key, Buffer.from(String(row.password), "hex")),
        "Nama atau sandi salah",
      );
      const session = random();
      sql("DELETE FROM sessions WHERE expires<=? OR token=?").run(
        Date.now(),
        token,
      );
      sql("INSERT INTO sessions VALUES(?,?,?)").run(
        hash(session),
        row.id,
        Date.now() + 604800000,
      );
      cookie(session, 604800);
      return response;
    }
    if (!user)
      return NextResponse.json(
        { user: null },
        { status: action === "list" ? 200 : 401 },
      );
    const uid = user.id,
      teacher = user.role === "teacher";
    const access = "(owner=? OR cid IN (SELECT cid FROM members WHERE uid=?))";
    if (action === "list") {
      const classes = sql(
        "SELECT id,title,CASE WHEN owner=? THEN code END code FROM classes WHERE owner=? OR id IN (SELECT cid FROM members WHERE uid=?)",
      ).all(uid, uid, uid);
      const quizzes = sql(
        "SELECT id,title,cid,owner FROM quizzes WHERE " +
          access +
          " ORDER BY id DESC",
      ).all(uid, uid);
      const results = sql(
        "SELECT results.*,name FROM results JOIN users ON uid=users.id WHERE uid=? OR qid IN (SELECT id FROM quizzes WHERE owner=?) ORDER BY results.id DESC",
      ).all(uid, uid);
      return NextResponse.json({ user, classes, quizzes, results });
    }
    if (action === "class" && teacher) {
      requireValid(title.length > 0 && title.length <= 100);
      sql("INSERT INTO classes(owner,title,code) VALUES(?,?,?)").run(
        uid,
        title,
        random(5),
      );
    } else if (action === "join" && !teacher) {
      const cls = sql("SELECT id FROM classes WHERE code=?").get(
        field("code").toLowerCase(),
      );
      requireValid(cls, "Kode kelas tidak ditemukan");
      sql("INSERT OR IGNORE INTO members VALUES(?,?)").run(cls.id, uid);
    } else if (action === "generate") {
      const file = data.get("file");
      const text =
        file instanceof File && file.size ? await extract(file) : field("text");
      return NextResponse.json(generate(text));
    } else if (action === "save") {
      const items = JSON.parse(field("items"));
      requireValid(
        title.length > 0 &&
          title.length <= 100 &&
          Array.isArray(items) &&
          items.length > 0 &&
          items.length <= 10 &&
          items.every((q) =>
            [q.prompt, q.answer, q.source].every(
              (v) => typeof v === "string" && v.trim() && v.length <= 500,
            ),
          ),
      );
      sql("INSERT INTO quizzes(owner,title,body) VALUES(?,?,?)").run(
        uid,
        title,
        JSON.stringify(items),
      );
    } else if (action === "publish" && teacher) {
      requireValid(
        sql(
          "UPDATE quizzes SET cid=? WHERE id=? AND owner=? AND cid IS NULL AND EXISTS(SELECT 1 FROM classes WHERE id=? AND owner=?)",
        ).run(Number(field("cid")), id, uid, Number(field("cid")), uid).changes,
      );
    } else if (action === "open" || action === "submit") {
      const quiz = sql("SELECT * FROM quizzes WHERE id=? AND " + access).get(
        id,
        uid,
        uid,
      );
      requireValid(quiz, "Latihan tidak tersedia");
      const items = JSON.parse(String(quiz.body));
      if (action === "open") {
        const review =
          quiz.owner === uid ||
          sql("SELECT id FROM results WHERE qid=? AND uid=?").get(id, uid);
        return NextResponse.json(
          review ? items : items.map((q) => ({ prompt: q.prompt })),
        );
      }
      const answers = JSON.parse(field("answers"));
      requireValid(
        Array.isArray(answers) &&
          answers.length === items.length &&
          answers.every(
            (a) => typeof a === "string" && a.trim() && a.length <= 500,
          ),
      );
      const normalize = (v: string) =>
        v.trim().toLowerCase().replace(/\s+/g, " ");
      const score = items.filter(
        (q, i) => normalize(q.answer) === normalize(answers[i]),
      ).length;
      sql(
        "INSERT OR IGNORE INTO results(qid,uid,score,answers) VALUES(?,?,?,?)",
      ).run(id, uid, score, JSON.stringify(answers));
    } else requireValid(false);
    return response;
  } catch (error) {
    const message =
      (error instanceof Error &&
        [
          "Data tidak valid",
          "Maksimal 3 MB",
          "Gunakan PDF, DOCX atau TXT",
          "Nama sudah dipakai",
          "Nama atau sandi salah",
          "Kode kelas tidak ditemukan",
          "Latihan tidak tersedia",
        ].includes(error.message)) ||
      (error instanceof Error &&
        error.message.startsWith("Tambahkan kalimat")) ||
      (error instanceof Error && error.message.startsWith("Nama 3"));
    return NextResponse.json(
      {
        error: message ? error.message : "Periksa format materi dan coba lagi.",
      },
      { status: 400 },
    );
  }
}
