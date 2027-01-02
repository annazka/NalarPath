import { useState } from "react";
import { diagnose, learners, material, type T } from "./content";

function Label({
  x,
  y,
  lines,
  anchor = "middle",
  big = false,
}: {
  x: number;
  y: number;
  lines: string[];
  anchor?: "start" | "middle" | "end";
  big?: boolean;
}) {
  return (
    <text x={x} y={y} textAnchor={anchor} className={big ? "big" : undefined}>
      {lines.map((line, k) => (
        <tspan key={k} x={x} dy={k ? "1.35em" : 0}>
          {line}
        </tspan>
      ))}
    </text>
  );
}

function Stop({
  x,
  y,
  wrong = false,
  delay,
}: {
  x: number;
  y: number;
  wrong?: boolean;
  delay: number;
}) {
  return (
    <g className="map-stop" style={{ animationDelay: delay + "ms" }}>
      {wrong && <circle className="map-halo" cx={x} cy={y} r="18" />}
      <circle className="map-dot" cx={x} cy={y} r="9" />
    </g>
  );
}

function Tag({ x, y, text }: { x: number; y: number; text: string }) {
  return (
    <g className="map-tag">
      <rect x={x - 52} y={y - 13} width="104" height="26" rx="13" />
      <text x={x} y={y + 5} textAnchor="middle">
        {text}
      </text>
    </g>
  );
}

// Line badge: a learner's letter, or a check mark for the correct route.
function Line({ x, y, name }: { x: number; y: number; name?: string }) {
  return (
    <g className="map-line-name">
      <rect x={x - 17} y={y - 14} width="34" height="28" rx="14" />
      {name ? (
        <text x={x} y={y + 5} textAnchor="middle">
          {name}
        </text>
      ) : (
        <path d={`M${x - 7} ${y}l5 5l9 -10`} />
      )}
    </g>
  );
}

export function RouteMap({ t }: { t: T }) {
  const [focus, setFocus] = useState("all");
  const m = material(t)[1];
  const nextA = m.topics[diagnose(1, learners[0])];
  const nextB = m.topics[diagnose(1, learners[1])];
  const wrong = t("Belok keliru", "Wrong turn");
  const same = t("jawaban keliru yang sama", "the same wrong answer");
  const bag = [
    t("Tas Rp200.000", "Rp200,000 bag"),
    t("diskon 20%, lalu 10%", "20% off, then 10% off"),
  ];
  const tabs = [
    ["all", t("Semua rute", "All routes")],
    ["a", t("Siswa A", "Student A")],
    ["b", t("Siswa B", "Student B")],
    ["ok", t("Rute tepat", "Correct route")],
  ];
  const story = {
    all: t(
      "Jawaban sama, latihan berbeda: A memeriksa harga dasar, B menghitung sepersepuluh. Lalu keduanya mencoba soal baru.",
      "Same answer, different practice: A revisits the base price, B revisits finding one tenth. Then both try a new problem.",
    ),
    a: t(
      "Siswa A memakai Rp200.000 lagi untuk diskon kedua. Latihan berikutnya: ",
      "Student A used Rp200,000 again for the second discount. Next practice: ",
    ),
    b: t(
      "Siswa B sudah memakai Rp160.000, tetapi menghitung 10%-nya Rp20.000. Latihan berikutnya: ",
      "Student B used Rp160,000 correctly but took Rp20,000 as its 10%. Next practice: ",
    ),
    ok: t(
      "Diskon pertama menyisakan Rp160.000. Sepersepuluhnya Rp16.000, jadi yang dibayar Rp144.000.",
      "The first discount leaves Rp160,000. One tenth of that is Rp16,000, so you pay Rp144,000.",
    ),
  }[focus];
  return (
    <figure className="map" data-focus={focus}>
      <div
        className="map-tabs"
        role="group"
        aria-label={t("Sorot rute", "Highlight a route")}
      >
        {tabs.map(([key, label]) => (
          <button
            key={key}
            type="button"
            data-route={key}
            aria-pressed={focus === key}
            onClick={() => setFocus(key)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="map-canvas">
        <span className="map-sample">
          {t("Contoh simulasi", "Simulated example")}
        </span>
        <svg className="map-wide" viewBox="0 8 1120 404" aria-hidden="true">
          <g className="r-a">
            <path className="route" pathLength="1" d="M70 110H800L840 150H880" />
            <Line x={160} y={110} name="A" />
            <Stop x={330} y={110} wrong delay={350} />
            <Stop x={590} y={110} delay={600} />
            <Tag x={330} y={52} text={wrong} />
            <Label x={330} y={88} lines={["20% + 10% = 30%"]} />
            <Label x={590} y={88} lines={[t("30% × 200.000 = 60.000", "30% × 200,000 = 60,000")]} />
          </g>
          <g className="r-b">
            <path className="route" pathLength="1" d="M70 230H800L840 190H880" />
            <Line x={160} y={230} name="B" />
            <Stop x={330} y={230} delay={450} />
            <Stop x={590} y={230} wrong delay={700} />
            <Label x={330} y={266} lines={[t("Setelah 20%: 160.000", "After 20%: 160,000")]} />
            <Label x={590} y={266} lines={[t("10% dari 160.000 = 20.000", "10% of 160,000 = 20,000")]} />
            <Tag x={590} y={298} text={wrong} />
          </g>
          <g className="r-ab">
            <rect
              className="map-hub"
              x="866"
              y="134"
              width="28"
              height="72"
              rx="14"
            />
            <Label x={912} y={170} anchor="start" big lines={["Rp" + t("140.000", "140,000")]} />
            <Label x={912} y={196} anchor="start" lines={[same]} />
          </g>
          <g className="r-ok">
            <path className="route" pathLength="1" d="M70 360H880" />
            <Line x={160} y={360} />
            <Stop x={330} y={360} delay={550} />
            <Stop x={590} y={360} delay={800} />
            <Stop x={880} y={360} delay={1000} />
            <Label x={330} y={396} lines={[t("Setelah 20%: 160.000", "After 20%: 160,000")]} />
            <Label x={590} y={396} lines={[t("10% = 16.000", "10% = 16,000")]} />
            <Label x={912} y={356} anchor="start" big lines={["Rp" + t("144.000", "144,000")]} />
            <Label x={912} y={384} anchor="start" lines={[t("jawaban tepat", "correct answer")]} />
          </g>
          <rect
            className="map-hub"
            x="56"
            y="94"
            width="28"
            height="282"
            rx="14"
          />
          <Label x={40} y={34} anchor="start" big lines={[bag[0]]} />
          <Label x={40} y={62} anchor="start" lines={[bag[1]]} />
        </svg>
        <svg className="map-narrow" viewBox="0 0 340 590" aria-hidden="true">
          <g className="r-a">
            <path className="route" pathLength="1" d="M30 80V370L70 410" />
            <Line x={30} y={122} name="A" />
            <Stop x={30} y={180} wrong delay={350} />
            <Stop x={30} y={290} delay={600} />
            <Label x={56} y={176} anchor="start" lines={["20% + 10%", "= 30%"]} />
            <Label x={56} y={286} anchor="start" lines={["30% × " + t("200.000", "200,000"), "= " + t("60.000", "60,000")]} />
            <Tag x={108} y={230} text={wrong} />
          </g>
          <g className="r-b">
            <path className="route" pathLength="1" d="M206 80V370L166 410" />
            <Line x={206} y={122} name="B" />
            <Stop x={206} y={180} delay={450} />
            <Stop x={206} y={290} wrong delay={700} />
            <Label x={232} y={176} anchor="start" lines={[t("Setelah 20%:", "After 20%:"), t("160.000", "160,000")]} />
            <Label x={232} y={286} anchor="start" lines={[t("10% dari", "10% of"), t("160.000", "160,000"), "= " + t("20.000", "20,000")]} />
            <Tag x={270} y={346} text={wrong} />
          </g>
          <g className="r-ab">
            <rect
              className="map-hub"
              x="56"
              y="396"
              width="124"
              height="28"
              rx="14"
            />
            <Label x={118} y={456} big lines={["Rp" + t("140.000", "140,000")]} />
            <Label x={118} y={478} lines={[same]} />
          </g>
          <g className="r-ok">
            <path className="route" pathLength="1" d="M24 540H316" />
            <Stop x={24} y={540} delay={550} />
            <Stop x={170} y={540} delay={800} />
            <Stop x={316} y={540} delay={1000} />
            <Label x={16} y={518} anchor="start" lines={[t("Rute tepat", "Correct route")]} />
            <Label x={16} y={572} anchor="start" lines={[t("160.000", "160,000")]} />
            <Label x={170} y={572} lines={[t("10% = 16.000", "10% = 16,000")]} />
            <Label x={324} y={572} anchor="end" lines={["Rp" + t("144.000", "144,000")]} />
          </g>
          <rect
            className="map-hub"
            x="16"
            y="66"
            width="204"
            height="28"
            rx="14"
          />
          <Label x={118} y={28} big lines={[bag[0]]} />
          <Label x={118} y={52} lines={[bag[1]]} />
        </svg>
      </div>
      <figcaption>
        <p className="map-story" aria-live="polite">
          {story}
          {focus === "a" && <b>{nextA}</b>}
          {focus === "b" && <b>{nextB}</b>}
        </p>
        <small>
          {t(
            "*Contoh ilustratif dari dua jawaban simulasi, bukan data siswa.",
            "*Illustrative example using two simulated answers, not student data.",
          )}
        </small>
      </figcaption>
      <ul className="vh">
        <li>
          {t(
            "Siswa A menjumlahkan 20% dan 10% menjadi 30%, lalu menjawab Rp140.000.",
            "Student A added 20% and 10% to make 30%, then answered Rp140,000.",
          )}
        </li>
        <li>
          {t(
            "Siswa B memakai Rp160.000, tetapi menghitung 10%-nya Rp20.000, lalu menjawab Rp140.000.",
            "Student B used Rp160,000 but took Rp20,000 as its 10%, then answered Rp140,000.",
          )}
        </li>
        <li>
          {t(
            "Rute tepat: 10% dari Rp160.000 adalah Rp16.000, jadi dibayar Rp144.000.",
            "Correct route: 10% of Rp160,000 is Rp16,000, so the price is Rp144,000.",
          )}
        </li>
      </ul>
    </figure>
  );
}
