import { useEffect, useLayoutEffect, useRef, useState, useMemo } from "react";
import { RotateCcw, SkipForward } from "lucide-react";
import { glyph } from "./glyphs";
import type { T } from "./content";

function advance(ch: string) {
  if ("ilj.,:·".includes(ch)) return ch === "j" ? 7 : 5;
  if ("()²³ ".includes(ch)) return 8;
  if ("wmMW√→".includes(ch)) return 16;
  if ("rtsf".includes(ch)) return 10;
  return /[a-z]/.test(ch) ? 11.5 : 13;
}
function strokes(text: string, width: number, final: boolean) {
  const paths: {
    d: string;
    transform: string;
    color: string;
    weight: number;
  }[] = [];
  let x = 5,
    y = 6,
    idx = 0;
  const newline = () => {
    x = 5;
    y += 27;
  };
  const blue = "#124983",
    teal = "#007355",
    red = "#cb4929";
  const rows = text.split("\n");
  rows.forEach((line, row) => {
    if (row) newline();
    const color = final ? teal : row ? teal : blue;
    for (const word of line.split(" ")) {
      const size = Array.from(word).reduce((sum, ch) => sum + advance(ch), 0);
      if (x > 5 && x + size > width - 4) newline();
      for (const ch of word) {
        if (x + advance(ch) > width - 3) newline();
        const tilt = Math.sin(idx++ * 23) * 2;
        const transform =
          "translate(" +
          x +
          " " +
          (y + tilt * 0.28) +
          ") rotate(" +
          tilt +
          " 4 8) skewX(-5)";
        const mark = glyph[ch];
        if (!mark) return;
        for (const d of mark.split(/(?=M)/))
          paths.push({ d, transform, color, weight: 1.55 + tilt * 0.045 });
        x += advance(ch);
      }
      x += 7;
    }
  });
  const end = x - 9;
  if (final || rows.length > 1) {
    const start = Math.max(3, end - 120);
    paths.push({
      d:
        "M" +
        start +
        " 0 Q" +
        (start + end) / 2 +
        " -2 " +
        end +
        " 0" +
        (final ? " Q" + (start + end) / 2 + " 0 " + (start + 4) + " 3" : ""),
      transform: "translate(0 " + (y + 21) + ")",
      color: red,
      weight: 1.45,
    });
  }
  return { paths, height: y + 28 };
}
export function Handwriting({
  text,
  active = true,
  final = false,
  t,
}: {
  text: string;
  active?: boolean;
  final?: boolean;
  t: T;
}) {
  const box = useRef<HTMLDivElement>(null),
    svg = useRef<SVGSVGElement>(null),
    pen = useRef<SVGGElement>(null);
  const [width, setWidth] = useState(0),
    [replay, again] = useState(0),
    [running, run] = useState(false);
  const skip = useRef(() => {});
  const supported = Array.from(text).every(
    (ch) => ch === " " || ch === "\n" || glyph[ch],
  );
  useLayoutEffect(() => {
    const el = box.current;
    const resize = () => {
      if (el.clientWidth)
        setWidth(Math.max(100, Math.floor(el.clientWidth / 1.32)));
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const { paths, height } = useMemo(
    () => strokes(text, width || 300, final),
    [text, width, final],
  );
  useLayoutEffect(() => {
    const sheet = svg.current;
    if (!sheet) return;
    const nib = pen.current;
    const elements = Array.from(
      sheet.querySelectorAll<SVGPathElement>("path[data-stroke]"),
    );
    let frame = 0,
      done = false;
    const finish = () => {
      done = true;
      cancelAnimationFrame(frame);
      for (const p of elements) {
        p.style.strokeDasharray = "none";
        p.style.strokeDashoffset = "0";
      }
      nib.style.visibility = "hidden";
      run(false);
    };
    skip.current = finish;
    if (
      !active ||
      (!replay && matchMedia("(prefers-reduced-motion: reduce)").matches)
    ) {
      finish();
      return;
    }
    const lengths = elements.map((p) => p.getTotalLength());
    const total = lengths.reduce((v, n) => v + n, 0);
    elements.forEach((p, k) => {
      p.style.strokeDasharray = String(lengths[k] + 1);
      p.style.strokeDashoffset = String(lengths[k] + 1);
    });
    run(true);
    let index = 0,
      passed = 0,
      start = 0;
    const duration = Math.min(6800, Math.max(1050, total * 6));
    function draw(now: number) {
      if (!start) start = now;
      const distance = (total * (now - start)) / duration;
      while (index < elements.length && distance >= passed + lengths[index]) {
        elements[index].style.strokeDashoffset = "0";
        passed += lengths[index++];
      }
      if (index === elements.length) {
        finish();
        return;
      }
      const path = elements[index],
        offset = distance - passed;
      path.style.strokeDashoffset = String(lengths[index] + 1 - offset);
      const tip = path.getPointAtLength(offset);
      nib.style.visibility = "visible";
      nib.setAttribute(
        "transform",
        path.getAttribute("transform") +
          " translate(" +
          tip.x +
          " " +
          tip.y +
          ")",
      );
      frame = requestAnimationFrame(draw);
    }
    // Wait until the pupil can actually see the new work.
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !done) {
        observer.disconnect();
        frame = requestAnimationFrame(draw);
      }
    });
    observer.observe(sheet);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [text, width, active, final, replay, supported]);
  useEffect(() => {
    again(0);
  }, [text]);
  return (
    <div ref={box} className="handwriting">
      <span className={width && supported ? "inkText" : ""}>{text}</span>
      {width > 0 && supported && (
        <>
          <svg
            aria-hidden="true"
            ref={svg}
            viewBox={"0 0 " + width + " " + height}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {paths.map((p, k) => (
              <path
                data-stroke=""
                key={k}
                d={p.d}
                stroke={p.color}
                strokeWidth={p.weight}
                transform={p.transform}
              />
            ))}
            <g ref={pen} visibility="hidden">
              <g transform="rotate(32)">
                <path
                  fill="#173750"
                  d="M0 0L-3 -7V-22Q-3 -25 0 -25Q3 -25 3 -22V-7Z"
                />
                <path fill="#ffba42" d="M-3 -8V-20H3V-8Z" />
                <path stroke="white" strokeWidth="1" d="M-1 -18V-10" />
              </g>
            </g>
          </svg>
          {active && (
            <div className="penTools">
              <button onClick={() => again((v) => v + 1)}>
                <RotateCcw />
                {t("Tulis ulang", "Replay")}
              </button>
              <button disabled={!running} onClick={() => skip.current()}>
                <SkipForward />
                {t("Tampilkan semua", "Show all")}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
