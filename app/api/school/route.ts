import {
  randomBytes,
  scryptSync,
  timingSafeEqual,
  createHash,
} from "node:crypto";

import { NextRequest, NextResponse } from "next/server";

import mammoth from "mammoth";
export const runtime = "nodejs";
const random = (n = 32) => randomBytes(n).toString("hex");
const hash = (v: string) => createHash("sha256").update(v).digest("hex");
import { database } from "./database";
import {
  cleanItems,
  isCorrect,
  Item,
  MAX_ITEMS,
  MAX_MATERIAL,
  normalizeMaterial,
  publicItem,
  readItems,
} from "../../quiz";
const OCR =
  "PDF ini tidak berisi teks, kemungkinan hasil pindai. Jalankan OCR lalu unggah lagi, atau tempel teksnya.";
function requireValid(ok: unknown, msg = "Data tidak valid") {
  if (!ok) throw Error(msg);
}
async function extract(file: File) {
  requireValid(file.size <= 3000000, "Maksimal 3 MB");
  const buf = Buffer.from(await file.arrayBuffer());
  if (/\.txt$/i.test(file.name)) return { text: buf.toString(), cut: false };
  if (/\.docx$/i.test(file.name))
    return {
      text: (await mammoth.extractRawText({ buffer: buf })).value,
      cut: false,
    };
  requireValid(/\.pdf$/i.test(file.name), "Gunakan PDF, DOCX atau TXT");
  const { getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(buf));
  try {
    const pages: string[] = [];
    for (let i = 1; i <= Math.min(40, pdf.numPages); i++) {
      const content = await (await pdf.getPage(i)).getTextContent();
      pages.push(
        content.items.map((item) => ("str" in item ? item.str : "")).join(" "),
      );
    }
    const text = pages.join("\n");
    requireValid(/[\p{L}\p{N}]{2}/u.test(text), OCR);
    return { text, cut: pdf.numPages > 40 };
  } finally {
    await pdf.cleanup();
  }
}
function generate(raw: string, count: number, english: boolean) {
  const items: Item[] = [];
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
      type: "short",
      prompt: sentence.replace(word, "_____"),
      options: [],
      answer: word,
      explanation: english
        ? `1. Find the sentence with the missing term in the notes.\n2. Compare it with the quote below.\n3. The missing term is "${word}".`
        : `1. Cari kalimat dengan istilah yang hilang di materi.\n2. Bandingkan dengan kutipan di bawah.\n3. Istilah yang hilang adalah "${word}".`,
      source: sentence,
    });
    if (items.length === count) break;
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
  let sql: Awaited<ReturnType<typeof database>>;
  try {
    sql = await database();
  } catch {
    return NextResponse.json(
      { error: "Database belum terhubung. Coba lagi nanti." },
      { status: 503 },
    );
  }
  const user = await sql(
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
      await sql("DELETE FROM sessions WHERE token=?").run(token);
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
        const created = await sql(
          "INSERT OR IGNORE INTO users(name,role,salt,password) VALUES(?,?,?,?)",
        ).run(name, role, salt, scryptSync(password, salt, 64).toString("hex"));
        requireValid(created.changes, "Nama sudah dipakai");
      }
      const row = await sql("SELECT * FROM users WHERE name=?").get(name);
      const key = scryptSync(password, String(row?.salt || "unknown"), 64);
      requireValid(
        row && timingSafeEqual(key, Buffer.from(String(row.password), "hex")),
        "Nama atau sandi salah",
      );
      const session = random();
      await sql("DELETE FROM sessions WHERE expires<=? OR token=?").run(
        Date.now(),
        token,
      );
      await sql("INSERT INTO sessions VALUES(?,?,?)").run(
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
      const classes = await sql(
        "SELECT id,title,CASE WHEN owner=? THEN code END code FROM classes WHERE owner=? OR id IN (SELECT cid FROM members WHERE uid=?)",
      ).all(uid, uid, uid);
      const quizzes = await sql(
        "SELECT id,title,cid,owner FROM quizzes WHERE " +
          access +
          " ORDER BY id DESC",
      ).all(uid, uid);
      const results = await sql(
        "SELECT results.*,name FROM results JOIN users ON uid=users.id WHERE uid=? OR qid IN (SELECT id FROM quizzes WHERE owner=?) ORDER BY results.id DESC",
      ).all(uid, uid);
      return NextResponse.json({ user, classes, quizzes, results });
    }
    if (action === "class" && teacher) {
      requireValid(title.length > 0 && title.length <= 100);
      await sql("INSERT INTO classes(owner,title,code) VALUES(?,?,?)").run(
        uid,
        title,
        random(5),
      );
    } else if (action === "join" && !teacher) {
      const cls = await sql("SELECT id FROM classes WHERE code=?").get(
        field("code").toLowerCase(),
      );
      requireValid(cls, "Kode kelas tidak ditemukan");
      await sql("INSERT OR IGNORE INTO members(cid,uid) VALUES(?,?)").run(
        cls.id,
        uid,
      );
    } else if (action === "extract") {
      const file = data.get("file");
      requireValid(file instanceof File && file.size);
      const { text, cut } = await extract(file as File);
      const material = normalizeMaterial(text);
      requireValid(material, "Berkas ini tidak berisi teks");
      return NextResponse.json({
        text: material,
        truncated: cut || text.trim().length > MAX_MATERIAL,
      });
    } else if (action === "generate") {
      const file = data.get("file"),
        count = Number(field("count") || MAX_ITEMS);
      requireValid(Number.isInteger(count) && count > 0 && count <= MAX_ITEMS);
      const text =
        file instanceof File && file.size
          ? (await extract(file)).text
          : field("text");
      return NextResponse.json(generate(text, count, field("lang") === "en"));
    } else if (action === "save") {
      const items = cleanItems(JSON.parse(field("items")));
      requireValid(items && title.length > 0 && title.length <= 100);
      await sql("INSERT INTO quizzes(owner,title,body) VALUES(?,?,?)").run(
        uid,
        title,
        JSON.stringify(items),
      );
    } else if (action === "publish" && teacher) {
      requireValid(
        (
          await sql(
            "UPDATE quizzes SET cid=? WHERE id=? AND owner=? AND cid IS NULL AND EXISTS(SELECT 1 FROM classes WHERE id=? AND owner=?)",
          ).run(Number(field("cid")), id, uid, Number(field("cid")), uid)
        ).changes,
      );
    } else if (action === "open" || action === "submit") {
      const quiz = await sql(
        "SELECT * FROM quizzes WHERE id=? AND " + access,
      ).get(id, uid, uid);
      requireValid(quiz, "Latihan tidak tersedia");
      const items = readItems(String(quiz.body));
      if (action === "open") {
        // take=1 lets owners practise without receiving the keys first.
        const review =
          (quiz.owner === uid && field("take") !== "1") ||
          (await sql("SELECT id FROM results WHERE qid=? AND uid=?").get(
            id,
            uid,
          ));
        return NextResponse.json(review ? items : items.map(publicItem));
      }
      const answers = JSON.parse(field("answers"));
      requireValid(
        Array.isArray(answers) &&
          answers.length === items.length &&
          answers.every(
            (a, i) =>
              typeof a === "string" &&
              a.trim() &&
              a.length <= 500 &&
              (items[i].type !== "choice" || items[i].options.includes(a)),
          ),
      );
      const score = items.filter((q, i) => isCorrect(q, answers[i])).length;
      await sql(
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
          "Berkas ini tidak berisi teks",
          OCR,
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
