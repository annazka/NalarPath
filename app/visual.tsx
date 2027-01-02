import { useState } from "react";
import { Minus, Plus, RotateCcw } from "lucide-react";
import { T } from "./content";
export function Art({ i }: { i: number }) {
  return (
    <svg aria-hidden viewBox="0 0 120 96">
      {i === 0 ? (
        <g transform="rotate(-16 60 48)">
          <circle cx="53" cy="50" r="38" fill="#dc7731" />
          <circle cx="53" cy="46" r="38" fill="#ffae41" />
          <circle cx="53" cy="46" r="33" fill="#ffda73" />
          {Array.from({ length: 8 }, (_, j) => (
            <g key={j} transform={"rotate(" + j * 45 + " 53 46)"}>
              <path d="M53 46V8" stroke="#fff4cb" strokeWidth="3" />
              <circle cx="61" cy="26" r="4" fill="#e85936" />
            </g>
          ))}
          <path d="M53 46V6L99 10V46Z" fill="#fff0d4" />
          <path d="M64 37V0Q99 0 102 37Z" fill="#ffb43e" />
          <path d="M67 34V6Q91 7 96 34Z" fill="#ffdb74" />
          <circle cx="77" cy="20" r="5" fill="#e85531" />
        </g>
      ) : i === 1 ? (
        <g transform="rotate(-20 60 48)">
          <path
            id="ticket"
            d="M15 20H105V42Q87 52 105 62V84H15V62Q33 52 15 42Z"
            fill="#04805f"
          />
          <use href="#ticket" y="-5" style={{ filter: "brightness(1.45)" }} />
          <path
            d="M82 16V78"
            stroke="white"
            strokeDasharray="4 4"
            strokeWidth="2"
          />
          <g stroke="white" strokeWidth="6" fill="none" strokeLinecap="round">
            <circle cx="42" cy="36" r="6" />
            <circle cx="65" cy="57" r="6" />
            <path d="M65 33L42 60" />
          </g>
        </g>
      ) : (
        <g transform="rotate(12 60 48)">
          <path d="M22 25L60 6L98 25V69L60 91L22 69Z" fill="#7956d4" />
          <path d="M22 25L60 6L98 25L60 45Z" fill="#bfabff" />
          <path d="M22 25L60 45V91L22 69Z" fill="#9978f6" />
          <g fill="white">
            <ellipse cx="60" cy="25" rx="7" ry="4" />
            {[
              [33, 44],
              [49, 70],
              [70, 51],
              [88, 41],
              [70, 73],
              [88, 63],
            ].map(([x, y]) => (
              <circle key={x + "-" + y} cx={x} cy={y} r="4.5" />
            ))}
          </g>
        </g>
      )}
    </svg>
  );
}
function Orange() {
  return (
    <svg aria-hidden viewBox="0 0 28 28">
      <circle cx="14" cy="16" r="11" fill="#f7941d" />
      <circle cx="10" cy="12" r="3" fill="#ffc66b" />
      <path d="M14 5Q17 1 22 3Q19 8 14 5Z" fill="#0a9b6d" />
    </svg>
  );
}
function Coin() {
  return (
    <svg aria-hidden viewBox="0 0 28 28">
      <circle cx="14" cy="14" r="12" fill="#ffc533" />
      <circle cx="14" cy="14" r="8" fill="none" stroke="#a66b00" strokeWidth="2" />
    </svg>
  );
}
export function Visual({ i, path, t }: { i: number; path: number; t: T }) {
  const [a, A] = useState(20),
    [b, B] = useState(10),
    [k, K] = useState(i === 0 ? 3 : 5);
  const mid = 2000 * (100 - a),
    end = (mid * (100 - b)) / 100;
  const money = (n: number) => "Rp" + n.toLocaleString(t("id-ID", "en-US"));
  function slider(
    label: string,
    v: number,
    set: (n: number) => void,
    max = 50,
    s = 5,
  ) {
    return (
      <div className="sl">
        <b>
          {label} · {v}
          {s === 5 ? "%" : ""}
        </b>
        <div>
          <button
            type="button"
            aria-label={label + " −"}
            disabled={v <= 0}
            onClick={() => set(v - s)}
          >
            <Minus />
          </button>
          <input
            aria-label={label}
            type="range"
            min="0"
            max={max}
            step={s}
            value={v}
            onChange={(e) => set(+e.target.value)}
          />
          <button
            type="button"
            aria-label={label + " +"}
            disabled={v >= max}
            onClick={() => set(v + s)}
          >
            <Plus />
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="visual">
      {i === 1 ? (
        <>
          {[200000, mid, end].map((v, j) => (
            <div key={j}>
              {
                [
                  t("Awal", "Start"),
                  t("Sesudah diskon pertama", "After first discount"),
                  t("Harga akhir", "Final price"),
                ][j]
              }{" "}
              · <b>{money(v)}</b>
              <div className="bar" style={{ width: v / 2000 + "%" }}>
                {j === 1 &&
                  path === 1 &&
                  Array.from({ length: 10 }, (_, z) => <i key={z} />)}
              </div>
            </div>
          ))}
          <p aria-live="polite">
            {path === 1
              ? t("Satu bagian dari sepuluh", "One of ten parts") +
                " = " +
                money(mid / 10)
              : path === 3
                ? t("Total potongan", "Total savings") +
                  " = " +
                  money(200000 - end)
                : money(mid) + " × " + b + "% = " + money((mid * b) / 100)}
            <br />
            {t("Diskon efektif", "Effective discount")} ·{" "}
            {+(100 - end / 2000).toFixed(2)}%
          </p>
          {slider(t("Diskon pertama", "First discount"), a, A)}
          {slider(t("Diskon kedua", "Second discount"), b, B)}
          <button
            type="button"
            onClick={() => {
              A(20);
              B(10);
            }}
          >
            <RotateCcw />
            {t("Atur ulang", "Reset")}
          </button>
        </>
      ) : i === 0 ? (
        <>
          <div className="groups">
            {[1, 2, 3, 4].map((n) => (
              <span key={n} style={{ opacity: k >= n ? 1 : 0.23 }}>
                <Orange />
                <Orange />
                <Orange />
              </span>
            ))}
          </div>
          <p>
            {k}/4 × 12 = {k} × 3 = {k * 3}
          </p>
          {slider(t("Kelompok dipilih", "Selected groups"), k, K, 4, 1)}
        </>
      ) : (
        <>
          <p className="coins">
            {k
              ? Array.from({ length: k }, (_, z) => <Coin key={z} />)
              : "—"}
          </p>
          {slider(t("Gambar berturut-turut", "Previous heads"), k, K, 8, 1)}
          <p>
            ↗ {t("Gambar", "Heads")} · 1/2
            <br />↘ {t("Angka", "Tails")} · 1/2
          </p>
          {t(
            "Lemparan berikutnya tetap punya dua hasil yang sama mungkin.",
            "The next toss still has two equally likely outcomes.",
          )}
        </>
      )}
    </div>
  );
}
