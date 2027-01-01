// Shared by the browser and the API: quiz shape, limits and runtime validation.
export type Kind = "choice" | "short";
export type Item = {
  type: Kind;
  prompt: string;
  options: string[];
  answer: string;
  explanation: string;
  source: string;
};
export type PublicItem = Pick<Item, "type" | "prompt" | "options">;
export const MAX_ITEMS = 10,
  MAX_TEXT = 500,
  MAX_EXPLANATION = 1500,
  MAX_MATERIAL = 60000;

export const squash = (v: string) => v.replace(/\s+/g, " ").trim();
const fold = (v: string) => squash(v).toLowerCase();

// "Rp144.000", "144,000" and "144000" are the same objective answer.
function amount(v: string) {
  const m = fold(v).match(
    /^(-?)(?:rp\.?\s*)?(\d[\d.,]*)\s*(%|persen|percent)?$/,
  );
  if (!m) return null;
  const digits = /^[1-9]\d{0,2}([.,])\d{3}(?:\1\d{3})*$/.test(m[2])
    ? m[2].replace(/[.,]/g, "")
    : /^\d+(?:[.,]\d+)?$/.test(m[2])
      ? m[2].replace(",", ".")
      : null;
  return digits === null ? null : m[1] + Number(digits) + (m[3] ? "%" : "");
}
export function sameAnswer(a: string, b: string) {
  if (fold(a) === fold(b)) return true;
  const x = amount(a);
  return x !== null && x === amount(b);
}
export function isCorrect(q: Pick<Item, "type" | "answer">, answer: string) {
  return q.type === "choice"
    ? q.answer === answer
    : sameAnswer(q.answer, answer);
}

const text = (v: unknown, max: number) =>
  typeof v === "string" && v.trim() && v.trim().length <= max ? v.trim() : null;

// Returns a new object, so unknown fields never reach the database.
export function cleanItem(raw: unknown): Item | null {
  if (!raw || typeof raw !== "object") return null;
  const q = raw as Record<string, unknown>,
    type = q.type ?? "short",
    prompt = text(q.prompt, MAX_TEXT),
    answer = text(q.answer, MAX_TEXT),
    source = text(q.source, MAX_TEXT),
    explanation =
      q.explanation === undefined || q.explanation === ""
        ? ""
        : text(q.explanation, MAX_EXPLANATION);
  if (type !== "choice" && type !== "short") return null;
  if (!prompt || !answer || !source || explanation === null) return null;
  let options: string[] = [];
  if (type === "choice") {
    if (!Array.isArray(q.options) || q.options.length !== 4) return null;
    options = q.options.map((o) => text(o, MAX_TEXT));
    if (options.some((o) => o === null)) return null;
    if (
      options.some((o, i) => options.slice(0, i).some((p) => sameAnswer(o, p)))
    )
      return null;
    if (!options.includes(answer)) return null;
  }
  return { type, prompt, options, answer, explanation, source };
}
export function cleanItems(raw: unknown): Item[] | null {
  if (!Array.isArray(raw) || !raw.length || raw.length > MAX_ITEMS) return null;
  const items = raw.map(cleanItem);
  if (items.some((q) => !q)) return null;
  return new Set(items.map((q) => fold(q.prompt))).size === items.length
    ? items
    : null;
}
// Quizzes saved before types existed are fill-in questions without explanations.
export function readItems(body: string): Item[] {
  return JSON.parse(body).map((q: Partial<Item>) => ({
    type: q.type === "choice" ? "choice" : "short",
    prompt: q.prompt,
    options: q.type === "choice" ? q.options : [],
    answer: q.answer,
    explanation: q.explanation || "",
    source: q.source || "",
  }));
}
export const publicItem = (q: Item): PublicItem => ({
  type: q.type,
  prompt: q.prompt,
  options: q.options,
});

export const hasQuote = (material: string, source: string) =>
  squash(source).length >= 8 && squash(material).includes(squash(source));

const words = (v: string) =>
  new Set(v.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []);
export function isDuplicate(prompt: string, others: string[]) {
  const a = words(prompt);
  return others.some((other) => {
    const b = words(other),
      shared = [...a].filter((w) => b.has(w)).length;
    return shared / (a.size + b.size - shared || 1) >= 0.8;
  });
}

// --- Arithmetic -----------------------------------------------------------
// Finds "a op b = c" in prose and recomputes it. Anything unclear is skipped.
type Term = { value: number; percent: boolean; unit: string; decimals: number };
const NUMBER = String.raw`(?:rp\.?\s*)?\d+(?:[.,]\d+)*(?![.,]?\d)`;
const UNIT = String.raw`(?:\s*(?:%|(?:persen|percent)\b)|\s*(?!(?:x|dari|of|kali|times)\b)[a-z]+[²³]?)?`;
const TERM = NUMBER + UNIT;
const OP = String.raw`(?:\s*[×*·+−–÷/-]\s*|\s+[x:]\s+|(?<=\d)x(?=\d)|\s+(?:dari|of|kali|times)\s+)`;
const EXPRESSION = `${TERM}(?:${OP}${TERM})*`;
const TAIL = new RegExp(`(?<![\\d.,a-z])${EXPRESSION}\\s*$`, "i");
const HEAD = new RegExp(`^\\s*${EXPRESSION}`, "i");

function parseTerm(raw: string, comma: boolean): Term | null {
  const m = raw.trim().match(/^(?:rp\.?\s*)?(\d[\d.,]*)\s*(%|[a-z]+[²³]?)?$/i);
  if (!m) return null;
  const [thousand, decimal] = comma ? [",", "."] : [".", ","],
    parts = m[1].split(decimal);
  let whole = parts[0];
  if (parts.length > 2 || parts[1]?.includes(thousand)) return null;
  if (whole.includes(thousand)) {
    const groups = whole.split(thousand);
    if (groups[0].length > 3 || groups.slice(1).some((g) => g.length !== 3))
      return null;
    whole = groups.join("");
  }
  const unit = (m[2] || "").toLowerCase(),
    percent = /^(%|persen|percent)$/.test(unit);
  return {
    value: Number(whole + "." + (parts[1] || "0")) / (percent ? 100 : 1),
    percent,
    unit: percent ? "" : unit,
    decimals: (parts[1]?.length || 0) + (percent ? 2 : 0),
  };
}
function evaluate(expression: string, comma: boolean) {
  const split = new RegExp(`(${TERM})|(${OP})`, "giy"),
    terms: Term[] = [],
    ops: string[] = [];
  for (const m of expression.trim().matchAll(split)) {
    if (m[1]) {
      const term = parseTerm(m[1], comma);
      if (!term) return null;
      terms.push(term);
    } else {
      const op = m[2].trim().toLowerCase();
      ops.push(
        /[×*·x]|dari|of|kali|times/.test(op)
          ? "*"
          : /[÷/:]/.test(op)
            ? "/"
            : op === "+"
              ? "+"
              : "-",
      );
    }
  }
  if (terms.length !== ops.length + 1) return null;
  const units = terms.map((v) => v.unit).filter(Boolean),
    sums = [{ ...terms[0] }],
    signs: string[] = [];
  ops.forEach((op, i) => {
    const next = terms[i + 1],
      last = sums[sums.length - 1];
    if (op === "*" || op === "/") {
      last.value =
        op === "*" ? last.value * next.value : last.value / next.value;
      last.percent = false;
    } else {
      signs.push(op);
      sums.push({ ...next });
    }
  });
  let { value, percent } = sums[0];
  signs.forEach((sign, i) => {
    const next = sums[i + 1],
      // "200.000 - 20%" conventionally means 20% of the left side.
      delta = next.percent && !percent ? value * next.value : next.value;
    value += sign === "+" ? delta : -delta;
  });
  return {
    value,
    units,
    operators: ops.length,
    decimals: terms[0].decimals,
  };
}
function agrees(left: string, right: string, comma: boolean) {
  const a = evaluate(left, comma),
    b = evaluate(right, comma);
  if (!a || !b) return null;
  const units = new Set([...a.units, ...b.units]);
  if (units.size > 1) return true; // Unit conversions are not checkable here.
  const exact =
    Math.abs(a.value - b.value) <= 1e-9 * Math.max(1, Math.abs(a.value));
  if (exact || b.operators) return exact;
  // Rounding is fine for 10 / 3 = 3.33, but 10 / 4 = 2 hides a remainder.
  const cents = a.value * 100,
    short = Math.abs(cents - Math.round(cents)) < 1e-6;
  return !short && Math.abs(a.value - b.value) <= 0.5 / 10 ** b.decimals + 1e-9;
}
export function arithmeticOk(prose: string) {
  for (const row of prose.split(/\n|;|(?<=[.!?])\s+(?=\p{Lu})/u)) {
    const parts = row
      .replace(/^\s*[-–•*]\s+/, "")
      .replace(/^\s*(?:(?:langkah|step)\s*)?\d+[:.)]\s+/i, "")
      .replace(/^\s*(?:langkah|step)\s*\d+\s*[–-]\s+/i, "")
      .split("=");
    for (let i = 0; i < parts.length - 1; i++) {
      const left = parts[i].match(TAIL),
        right = parts[i + 1].match(HEAD);
      if (!left || !right) continue;
      // A partial match inside a larger formula would give a wrong verdict.
      if (
        /[×*·+−–÷/():^²³-]\s*$/.test(parts[i].slice(0, left.index)) &&
        !/[\p{L}]\s*:\s*$/u.test(parts[i].slice(0, left.index))
      )
        continue;
      if (/^\s*[×*·+−–÷/(^²³-]/.test(parts[i + 1].slice(right[0].length)))
        continue;
      if (!new RegExp(TERM + OP + TERM, "i").test(left[0] + "\n" + right[0]))
        continue;
      const verdicts = [false, true].map((comma) =>
        agrees(left[0], right[0], comma),
      );
      if (verdicts.includes(false) && !verdicts.includes(true)) return false;
    }
  }
  return true;
}

// --- Generated output -----------------------------------------------------
export type Reject =
  | "format"
  | "kind"
  | "explanation"
  | "quote"
  | "duplicate"
  | "ambiguous"
  | "arithmetic";
const LETTER = /^\s*\(?[A-D][.):]\s+/i;
const VAGUE =
  /\b(semua (jawaban |pilihan )?(di atas |tersebut )?(benar|salah)|semua di atas|tidak ada (jawaban )?yang benar|all of the above|none of the above|both a and b)\b/i;
export function acceptGenerated(
  raw: unknown,
  material: string,
  kind: Kind,
  others: string[],
): Item | Reject {
  if (!raw || typeof raw !== "object") return "format";
  const q = { ...(raw as Record<string, unknown>) };
  if (
    Array.isArray(q.options) &&
    q.options.length &&
    q.options.every((o) => typeof o === "string" && LETTER.test(o))
  ) {
    q.options = q.options.map((o: string) => o.replace(LETTER, ""));
    if (typeof q.answer === "string") q.answer = q.answer.replace(LETTER, "");
  }
  if (typeof q.explanation !== "string" || !q.explanation.trim())
    return "explanation";
  const item = cleanItem(q);
  if (!item) return "format";
  if (item.type !== kind) return "kind";
  item.source = squash(item.source);
  if (!hasQuote(material, item.source)) return "quote";
  if (isDuplicate(item.prompt, others)) return "duplicate";
  if (item.options.some((o) => VAGUE.test(o))) return "ambiguous";
  if (!arithmeticOk(item.explanation)) return "arithmetic";
  return item;
}

// --- Material -------------------------------------------------------------
export const normalizeMaterial = (raw: string) =>
  raw
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f\u00ad\u200b\ufeff]/g, "")
    .replace(/[^\S\n]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, MAX_MATERIAL);

export function chunkMaterial(material: string, max: number) {
  const pieces = material
      .split(/\n+/)
      .flatMap((p) => (p.length > max ? p.split(/(?<=[.!?])\s+/) : [p]))
      .flatMap((p) => p.match(new RegExp(`[^]{1,${max}}`, "g")) || []),
    chunks: string[] = [];
  for (const piece of pieces) {
    const last = chunks.length - 1;
    if (last >= 0 && chunks[last].length + piece.length + 1 <= max)
      chunks[last] += "\n" + piece;
    else chunks.push(piece);
  }
  return chunks;
}
// Spreads n picks over the beginning, middle and end.
export function spread<V>(list: V[], n: number): V[] {
  if (n >= list.length) return list;
  if (n === 1) return [list[0]];
  return Array.from(
    { length: n },
    (_, i) => list[Math.round((i * (list.length - 1)) / (n - 1))],
  );
}
// Short notes cannot support ten distinct questions.
export const capacity = (material: string) =>
  Math.max(
    1,
    Math.min(
      MAX_ITEMS,
      Math.floor((material.match(/[\p{L}\p{N}]+/gu) || []).length / 8),
    ),
  );
