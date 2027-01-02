import { angles } from "./angles";
import { Cutout } from "./cutout";
import { segment, type Silhouette } from "./silhouette";
import { traceProfile, type Profile } from "./profile";
import { useState, useRef, useEffect } from "react";
import dynamic from "next/dynamic";
import {
  Camera,
  ScanLine,
  Upload,
  ArrowRight,
  Box,
  RotateCcw,
} from "lucide-react";
import { recognize } from "./recognize";
import type { T } from "./content";
const Solid = dynamic(() => import("./solid"), { ssr: false });
type Task = { prompt: string; answer: string; source: string };
type RecordItem = { shape: number; correct: boolean; time: number };
function Can() {
  return (
    <div className="can" aria-hidden>
      <i />
      <strong>Zest</strong>
      <span>ORANGE</span>
      <div>🍊</div>
      <small>SPARKLING</small>
    </div>
  );
}
export function LensIntro({ t, open }: { t: T; open: (mode: string) => void }) {
  return (
    <section className="intro lensIntro">
      <div>
        <b className="kicker">
          <ScanLine /> {t("Belajar dengan kamera", "Camera-based learning")}
        </b>
        <h1>
          {t("Temukan matematika", "Discover math")}{" "}
          <em>{t("di sekitarmu.", "all around you.")}</em>
        </h1>
        <p>
          {t(
            "Foto benda sehari-hari, pelajari bentuknya, lalu coba soal dari ukuran yang kamu masukkan.",
            "Photograph everyday objects, explore their shapes, and solve problems using your measurements.",
          )}
        </p>
        <div className="row">
          <button className="primary" onClick={() => open("scan")}>
            <Camera />
            {t("Pindai benda", "Scan object")}
          </button>
          <button onClick={() => open("example")}>
            {t("Coba contoh", "Try example")}
            <ArrowRight />
          </button>
        </div>
      </div>
      <button
        onClick={() => open("example")}
        className="lensArt"
        aria-label={t("Buka contoh tabung", "Open cylinder example")}
      >
        <span className="lensTag">
          <ScanLine />
          {t("Tabung", "Cylinder")}
        </span>
        <Can />
        <span className="dimension">12 cm</span>
        <span className="diameter">6 cm</span>
        <span className="lensFormula">V = πr²h</span>
      </button>
    </section>
  );
}
const round = (v: number) => Number(v.toFixed(2));
export function Scanner({
  t,
  mode,
  share,
}: {
  t: T;
  mode: string;
  share: (task: Task) => void;
}) {
  const [photo, setPhoto] = useState(""),
    [shape, setShape] = useState(0),
    [a, A] = useState(3),
    [b, B] = useState(12),
    [solid, show] = useState(false);
  const [state, setState] = useState(mode === "example" ? "example" : "ready");
  const [editing, setEditing] = useState(false);
  const [step, setStep] = useState(0);
  const [target, setTarget] = useState(0);
  const [frames, setFrames] = useState<
    { canvas: HTMLCanvasElement; mask: Silhouette; thumb: string }[]
  >([]);
  const [views, setViews] = useState<Silhouette[]>();
  const [slot, setSlot] = useState(0);
  const directions = [
    t("Depan", "Front"),
    t("Kanan", "Right"),
    t("Belakang", "Back"),
    t("Kiri", "Left"),
    t("Depan kanan", "Front right"),
    t("Belakang kanan", "Back right"),
    t("Belakang kiri", "Back left"),
    t("Depan kiri", "Front left"),
  ];
  const [depth, setDepth] = useState(100);
  const original = useRef<HTMLCanvasElement>(null);
  const [mask, setMask] = useState<Silhouette | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [useOutline, setUseOutline] = useState(true);
  const outline = shape === 0 && useOutline ? profile : null;
  const [crop, setCrop] = useState<HTMLCanvasElement>(null);
  const [box, setBox] = useState<number[]>(null),
    [label, setLabel] = useState("");
  const [question, setQuestion] = useState(false),
    [answer, setAnswer] = useState(""),
    [method, setMethod] = useState(-1),
    [result, setResult] = useState<boolean | null>(null);
  const [history, setHistory] = useState<RecordItem[]>([]);
  const generation = useRef(0),
    video = useRef<HTMLVideoElement>(null),
    stream = useRef<MediaStream>(null);
  const stop = () => {
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
  };
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("lens.history") || "[]");
      if (Array.isArray(saved)) setHistory(saved);
    } catch {}
    return () => {
      generation.current++;
      stop();
    };
  }, []);
  function reset() {
    setStep(0);
    setQuestion(false);
    setAnswer("");
    setMethod(-1);
    setResult(null);
  }
  function choose(n: number, source = crop) {
    reset();
    setShape(n);
    A([3, 6, 10, 8][n]);
    const aspect = source ? source.height / source.width : 0;
    const estimate = aspect * (n === 0 ? 6 : 8);
    B(
      aspect && (n === 0 || n === 3)
        ? Math.max(1, Math.min(50, Math.round(estimate * 10) / 10))
        : 12,
    );
  }
  function prepare(count: number, index = 0, keep = false) {
    generation.current++;
    stop();
    reset();
    setEditing(false);
    setPhoto("");
    show(false);
    setBox(null);
    setState("ready");
    setTarget(count);
    setSlot(index);
    setViews(undefined);
    setMask(null);
    if (!keep) {
      setFrames([]);
      setProfile(null);
      setCrop(null);
      original.current = null;
    }
  }
  function acceptView(canvas: HTMLCanvasElement, m: Silhouette) {
    const list = frames.slice();
    const thumb = document.createElement("canvas");
    thumb.width = thumb.height = 76;
    thumb.getContext("2d").drawImage(m.image, 0, 0, 76, 76);
    list[slot] = { canvas, mask: m, thumb: thumb.toDataURL() };
    setFrames(list);
    setEditing(false);
    if (list.length < target) {
      setSlot(list.length);
      setState("ready");
      setPhoto("");
      setMask(null);
      return;
    }
    const front = list[0];
    original.current = front.canvas;
    setUseOutline(true);
    setViews(list.map((f) => f.mask));
    setPhoto(front.canvas.toDataURL("image/jpeg", 0.86));
    setMask(front.mask);
    setCrop(front.mask.image);
    setBox(front.mask.box);
    choose(frames.length >= 4 ? shape : 3, front.mask.image);
    setState("manual");
    show(true);
  }
  async function camera() {
    stop();
    setState("opening");
    const ticket = ++generation.current;
    try {
      const feed = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      if (ticket !== generation.current) {
        feed.getTracks().forEach((track) => track.stop());
        return;
      }
      stream.current = feed;
      video.current.hidden = false;
      video.current.srcObject = feed;
      await video.current.play();
      if (ticket !== generation.current) return;
      setState("camera");
    } catch {
      if (ticket === generation.current) {
        stop();
        setState("denied");
      }
    }
  }
  async function capture(file?: File) {
    const ticket = ++generation.current;
    setState("reading");
    setDepth(100);
    setCrop(null);
    setProfile(null);
    setMask(null);
    setUseOutline(true);
    if (!target) choose(0, null);
    show(false);
    void import("./solid");
    setBox(null);
    setPhoto("");
    reset();
    try {
      if (file && file.size > 12000000) throw Error();
      const source = file ? await createImageBitmap(file) : video.current;
      if (!source || ticket !== generation.current) {
        if (file) (source as ImageBitmap)?.close();
        return;
      }
      const width = file
          ? (source as ImageBitmap).width
          : video.current.videoWidth,
        height = file
          ? (source as ImageBitmap).height
          : video.current.videoHeight;
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 1080 / Math.max(width, height));
      canvas.width = width * scale;
      canvas.height = height * scale;
      canvas
        .getContext("2d")
        .drawImage(source, 0, 0, canvas.width, canvas.height);
      if (file) (source as ImageBitmap).close();
      stop();
      original.current = canvas;
      setPhoto(canvas.toDataURL("image/jpeg", 0.86));
      try {
        if (target) {
          const m = await segment(canvas).catch(() => null);
          if (ticket !== generation.current) return;
          if (m) acceptView(canvas, m);
          else {
            setState("outline");
            setEditing(true);
          }
          return;
        }
        const found = await recognize(canvas).catch(() => undefined);
        if (ticket !== generation.current) return;
        const traced =
          found?.shape === 0 && found.label !== "cup"
            ? traceProfile(canvas, found.box)
            : null;
        const silhouette = traced ? null : await segment(canvas);
        if (ticket !== generation.current) return;
        if (silhouette) {
          setMask(silhouette);
          setCrop(silhouette.image);
          setBox(silhouette.box);
          choose(found?.shape ?? 3, silhouette.image);
          setLabel(found?.label ?? "");
          setState(found ? "found" : "manual");
          show(true);
          return;
        }
        if (ticket !== generation.current) return;
        if (found) {
          const [left, top, w, h] = found.box;
          const region = document.createElement("canvas");
          region.width = Math.max(1, Math.round(w * canvas.width));
          region.height = Math.max(1, Math.round(h * canvas.height));
          region
            .getContext("2d")
            .drawImage(canvas, -left * canvas.width, -top * canvas.height);
          setCrop(region);
          choose(found.shape, region);
          show(true);
          if (found.shape === 0) {
            setProfile(traced);
            if (traced)
              B(Math.min(50, Math.max(1, Math.round(traced.aspect * 60) / 10)));
          }
          setLabel(found.label);
          setBox(found.box);
          setState("found");
        } else {
          setCrop(canvas);
          setState("manual");
        }
      } catch {
        if (ticket === generation.current) {
          setCrop(canvas);
          setState("manual");
        }
      }
    } catch {
      if (ticket !== generation.current) return;
      stop();
      setState("bad");
    }
  }
  const names = [
    t("Tabung", "Cylinder"),
    t("Bola", "Sphere"),
    t("Lingkaran", "Circle"),
    t("Persegi panjang", "Rectangle"),
  ];
  const units = shape < 2 ? "cm³" : "cm²";
  const formulas = ["π × r² × h", "4/3 × π × r³", "π × r²", "p × l"];
  const value = (x: number, y: number) =>
    round(
      [Math.PI * x * x * y, (4 * Math.PI * x ** 3) / 3, Math.PI * x * x, x * y][
        shape
      ],
    );
  const radius = t("Jari-jari", "Radius"),
    height = t("Tinggi", "Height");
  const first = shape === 3 ? t("Panjang", "Length") : radius,
    second = shape === 3 ? t("Lebar", "Width") : height;
  const pair = shape === 0 || shape === 3;
  const [increment, setIncrement] = useState(1);
  function challenge() {
    setIncrement(
      history.find((entry) => entry.shape === shape)?.correct ? 2.5 : 1,
    );
    setStep(0);
    show(true);
    setQuestion(true);
  }
  const next = round(a + increment),
    key = value(next, b);
  const prompt =
    names[shape] +
    " · " +
    first +
    " " +
    next +
    " cm" +
    (pair ? ", " + second + " " + b + " cm" : "") +
    ". " +
    (shape < 2
      ? t("Berapa volumenya", "What is the volume")
      : t("Berapa luasnya", "What is the area")) +
    " (" +
    units +
    ")? " +
    t(
      "Bulatkan hingga dua desimal. Gunakan π pada kalkulator.",
      "Round to two decimal places. Use calculator π.",
    );
  const methods = [
    shape === 3 ? "2 × (p + l)" : "2 × π × r",
    formulas[shape],
    shape === 0 ? "π × r × h" : shape === 3 ? "p + l" : "π × r² × h",
  ];
  const worked = (x: number) =>
    [
      "π × " + x + "² × " + b,
      "4/3 × π × " + x + "³",
      "π × " + x + "²",
      x + " × " + b,
    ][shape] +
    " ≈ " +
    value(x, b) +
    " " +
    units;
  const valid = /^\d+([.,]\d+)?$/.test(answer.trim()),
    numeric = Number(answer.replace(",", "."));
  function grade() {
    const good = numeric === key && method === 1;
    setResult(good);
    show(true);
    setStep(0);
    const records = [
      { shape, correct: good, time: Date.now() },
      ...history,
    ].slice(0, 15);
    setHistory(records);
    try {
      localStorage.setItem("lens.history", JSON.stringify(records));
    } catch {}
  }
  const adjust = (title: string, v: number, set: (v: number) => void) => (
    <label>
      {title} · {v} cm
      <input
        type="range"
        min="1"
        max="50"
        step="0.1"
        value={v}
        onChange={(e) => set(+e.target.value)}
      />
    </label>
  );
  const usable = ["example", "manual", "found"].includes(state);
  const x = question ? next : a;
  const lesson = usable && solid && (!question || result !== null);
  const steps = [
    shape === 3
      ? [t("Ukur panjang", "Measure length"), "p = " + x + " cm"]
      : [
          t("Bagi diameter menjadi dua", "Halve the diameter"),
          "r = " + round(x * 2) + " ÷ 2 = " + x + " cm",
        ],
    [
      [
        t("Hitung luas alas", "Calculate base area"),
        "π × " + x + "² ≈ " + round(Math.PI * x * x) + " cm²",
      ],
      [
        t("Pangkatkan tiga jari-jari", "Cube the radius"),
        x + "³ = " + Number((x ** 3).toFixed(3)) + " cm³",
      ],
      [
        t("Kuadratkan jari-jari", "Square the radius"),
        x + "² = " + round(x * x) + " cm²",
      ],
      [
        t("Ukur lebar tegak lurus panjang", "Measure perpendicular width"),
        "l = " + b + " cm",
      ],
    ][shape],
    [
      [
        t("Kalikan luas alas dengan tinggi", "Multiply base area by height"),
        t("Kalikan dengan 4π/3", "Multiply by 4π/3"),
        t("Kalikan dengan π", "Multiply by π"),
        t("Kalikan panjang dan lebar", "Multiply length by width"),
      ][shape],
      worked(x),
    ],
  ];
  return (
    <div className="scanner">
      <div className="heading">
        <h2>{t("Lab kamera", "Camera lab")}</h2>
        <button
          onClick={() => {
            prepare(0);
            stop();
            setPhoto("");
            setBox(null);
            show(false);
            setCrop(null);
            setProfile(null);
            setMask(null);
            setUseOutline(true);
            choose(0, null);
            setState("example");
          }}
        >
          {t("Coba contoh", "Try example")}
        </button>
      </div>
      <div className="row">
        <button className={!target ? "sel" : ""} onClick={() => prepare(0)}>
          {t("Satu foto", "Single photo")}
        </button>
        <button className={target ? "sel" : ""} onClick={() => prepare(4)}>
          {target
            ? t("Ulangi dari awal", "Restart scan")
            : t("Pindai 360°", "Scan 360°")}
        </button>
      </div>
      <div className="compare">
        <div>
          {!!target && (
            <div className="angles">
              <b aria-live="polite">
                {views
                  ? t("Model dari ", "Model from ") +
                    frames.length +
                    t(" sudut", " views")
                  : slot +
                    1 +
                    " / " +
                    target +
                    " · " +
                    directions[slot] +
                    " · " +
                    angles[slot] +
                    "°"}
              </b>
              <div className="shots">
                {angles.slice(0, target).map((angle, i) => (
                  <button
                    key={angle}
                    aria-label={t("Ulangi ", "Retake ") + directions[i]}
                    disabled={!frames[i] || state === "reading"}
                    aria-current={!views && i === slot ? "step" : undefined}
                    onClick={() => prepare(target, i, true)}
                  >
                    {frames[i] && <img src={frames[i].thumb} alt="" />}
                    {angle}°
                  </button>
                ))}
              </div>
              {views ? (
                <>
                  {target === 4 && (
                    <button className="sel" onClick={() => prepare(8, 4, true)}>
                      {t("+ Tambah 4 sudut diagonal", "+ Add 4 diagonal views")}
                    </button>
                  )}
                  <small>
                    {t(
                      "Ketuk foto untuk mengambil ulang.",
                      "Tap a photo to retake it.",
                    )}
                  </small>
                </>
              ) : (
                <small>
                  {t(
                    "Bergerak ke kanan mengitari benda, mulai dari depan. Jaga kamera sejajar di tengah, jarak tetap dan latar polos. Pastikan seluruh benda terlihat.",
                    "Move right around the object from the front. Keep the camera level at mid-height, distance fixed and background plain. Include the whole object.",
                  )}
                </small>
              )}
            </div>
          )}
          {usable && !question && (
            <div className="topics">
              <b>{t("Pilih materi", "Choose a topic")}</b>
              <div className="row">
                {names.map((name, j) => (
                  <button
                    key={name}
                    className={j === shape ? "sel" : ""}
                    onClick={() => {
                      choose(j);
                      show(true);
                    }}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="stage">
            <video
              hidden={state !== "camera" && state !== "opening"}
              ref={video}
              muted
              playsInline
              autoPlay
            />
            {!!target && state === "camera" && (
              <div className="aim">
                <b>
                  {directions[slot]} · {angles[slot]}°
                </b>
              </div>
            )}
            {solid ? (
              <Solid
                views={useOutline ? views : undefined}
                step={lesson ? step : undefined}
                shape={shape}
                a={question ? next : a}
                b={b}
                image={crop}
                depthPercent={depth}
                silhouette={useOutline ? mask : null}
                profile={outline}
                t={t}
              />
            ) : photo ? (
              <div className="captured">
                <img src={photo} alt={t("Foto benda", "Object photo")} />
                {box && (
                  <div
                    className="bounds"
                    style={{
                      left: box[0] * 100 + "%",
                      top: box[1] * 100 + "%",
                      width: box[2] * 100 + "%",
                      height: box[3] * 100 + "%",
                    }}
                  />
                )}
              </div>
            ) : state === "example" ? (
              shape === 0 ? (
                <Can />
              ) : (
                <span style={{ fontSize: 112 }}>
                  {["", "🏀", "🕐", "📘"][shape]}
                </span>
              )
            ) : state === "opening" ? (
              <span role="status">
                {t("Membuka kamera…", "Opening camera…")}
              </span>
            ) : state !== "camera" ? (
              <ScanLine size={72} />
            ) : null}
            {usable && (
              <span className={solid ? "overlay modelLabel" : "overlay"}>
                {(outline || (mask && useOutline)) && !question
                  ? t("Profil 3D", "3D profile")
                  : names[shape]}{" "}
                · {shape === 3 ? "p" : outline && !question ? "rₘₐₓ" : "r"} ={" "}
                {question ? next : a} cm{" "}
                {pair
                  ? " · " + (shape === 3 ? "l" : "h") + " = " + b + " cm"
                  : ""}
              </span>
            )}
          </div>
          {lesson && (
            <div className="lesson">
              <small>
                {names[shape]} ·{" "}
                {shape < 2 ? t("Volume", "Volume") : t("Luas", "Area")} ·{" "}
                {t("Langkah", "Step")} {step + 1}/3
              </small>
              <div aria-live="polite">
                <b>{steps[step][0]}</b>
                <div>{steps[step][1]}</div>
              </div>
              <div className="row">
                <button disabled={!step} onClick={() => setStep(step - 1)}>
                  {t("Kembali", "Back")}
                </button>
                <button
                  className="primary"
                  onClick={() => setStep((step + 1) % 3)}
                >
                  {step === 2
                    ? t("Ulangi langkah", "Repeat steps")
                    : t("Lanjut", "Next")}
                </button>
              </div>
              <small>
                {t(
                  "Garis emas mengikuti ukuran contoh. Cocokkan dengan penggaris. Setiap tanda mewakili ",
                  "The gold line follows sample dimensions. Check with a ruler. Each tick represents ",
                )}
                {((shape === 3 && step === 1) || (shape === 0 && step === 2)
                  ? b
                  : step === 0 && shape !== 3
                    ? 2 * x
                    : x) > 25
                  ? 5
                  : 1}{" "}
                cm.
              </small>
              {(mask || outline) && (
                <small>
                  {t(
                    "Hitungan memakai bentuk pembanding yang dipilih.",
                    "Calculations use the selected comparison shape.",
                  )}
                </small>
              )}
            </div>
          )}
          {!!target && !views && frames[slot] && state === "ready" && (
            <button
              className="sel"
              onClick={() => {
                const old = frames[slot];
                original.current = old.canvas;
                setPhoto(old.canvas.toDataURL());
                setMask(old.mask);
                setState("outline");
                setEditing(true);
              }}
            >
              {t("Edit siluet tersimpan", "Edit saved outline")}
            </button>
          )}
          <div className="row">
            {!views && state !== "reading" && (
              <>
                {state === "opening" ? (
                  <button
                    onClick={() => {
                      generation.current++;
                      stop();
                      setState("ready");
                    }}
                  >
                    {t("Batal", "Cancel")}
                  </button>
                ) : state === "camera" ? (
                  <button className="primary" onClick={() => capture()}>
                    <Camera />
                    {t("Ambil foto", "Capture")}
                  </button>
                ) : (
                  <button
                    className="primary"
                    onClick={() => {
                      setPhoto("");
                      show(false);
                      reset();
                      setState("ready");
                      camera();
                    }}
                  >
                    <Camera />
                    {t("Buka kamera", "Open camera")}
                  </button>
                )}
                <label className="upload">
                  <Upload />
                  {t("Unggah foto", "Upload photo")}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) capture(f);
                      e.target.value = "";
                    }}
                  />
                </label>
              </>
            )}
            {state === "reading" && (
              <span>{t("Memproses foto…", "Processing photo…")}</span>
            )}
            {usable && (
              <button onClick={() => show(!solid)}>
                <Box />
                {solid
                  ? photo
                    ? t("Foto", "Photo")
                    : t("Ilustrasi", "Illustration")
                  : "3D"}
              </button>
            )}
          </div>
          {(usable || state === "outline") && photo && !question && !views && (
            <button className="sel" onClick={() => setEditing(true)}>
              {t("Perbaiki siluet", "Refine outline")}
            </button>
          )}
          {editing && (
            <Cutout
              source={original.current}
              current={mask}
              t={t}
              close={() => setEditing(false)}
              apply={(m) => {
                if (target) {
                  acceptView(original.current, m);
                  return;
                }
                setProfile(null);
                setMask(m);
                setCrop(m.image);
                setBox(m.box);
                choose(shape, m.image);
                setUseOutline(true);
                show(true);
                setEditing(false);
              }}
            />
          )}
          {solid && views && useOutline && (
            <small>
              {t(
                "Seret untuk memutar, cubit untuk memperbesar. Detail tersembunyi, bagian atas dan bawah diperkirakan.",
                "Drag to rotate, pinch to zoom. Hidden details, top and bottom are estimated.",
              )}
            </small>
          )}
          {solid && (!views || !useOutline) && (
            <small>
              {t(
                "Seret untuk memutar, cubit untuk memperbesar. Model geometri memakai tampilan depan untuk kedua sisi.",
                "Drag to rotate, pinch to zoom. The geometry uses the front view on both sides.",
              )}
            </small>
          )}
          <small>
            {t(
              "Foto diproses di perangkat. Maksimal 12 MB.",
              "Photos stay on your device. Maximum 12 MB.",
            )}
          </small>
        </div>
        <section className="panel">
          {state === "reading" ? (
            <p role="status">
              {t(
                "Mengenali objek dan membuat model 3D…",
                "Detecting the object and building a 3D model…",
              )}
            </p>
          ) : !usable ? (
            <>
              <h2>{t("Misi hari ini", "Today’s mission")}</h2>
              <p>
                {t(
                  "Temukan gelas, bola, jam dinding atau buku. Ambil foto dengan satu objek di tengah.",
                  "Find a cup, ball, clock or book. Center one object in your photo.",
                )}
              </p>
              {state === "denied" && (
                <p role="alert">
                  {t(
                    "Kamera tidak tersedia. Coba unggah foto.",
                    "Camera unavailable. Upload a photo instead.",
                  )}
                </p>
              )}
              {state === "bad" && (
                <p role="alert">
                  {t(
                    "Gambar gagal dibaca. Gunakan JPG atau PNG hingga 12 MB.",
                    "Use JPG or PNG up to 12 MB.",
                  )}
                </p>
              )}
            </>
          ) : !question ? (
            <>
              <b className="kicker">
                {outline || (mask && useOutline)
                  ? t("Profil dari foto", "Photo profile")
                  : state === "found"
                    ? t("Saran AI", "AI suggestion") + " · " + label
                    : state === "example"
                      ? t("Simulasi ukuran", "Example dimensions")
                      : t(
                          "Objek belum dikenali. Pilih bentuk.",
                          "Object unrecognized. Choose a shape.",
                        )}
              </b>
              <p>
                {t(
                  "Sesuaikan ukuran contoh dengan hasil pengukuranmu.",
                  "Adjust the sample dimensions to your measurements.",
                )}
              </p>
              {(mask || (shape === 0 && profile)) && (
                <div className="row">
                  <button
                    className={useOutline ? "sel" : ""}
                    onClick={() => setUseOutline(true)}
                  >
                    {t("Siluet asli", "Photo shape")}
                  </button>
                  <button
                    className={!useOutline ? "sel" : ""}
                    onClick={() => setUseOutline(false)}
                  >
                    {mask
                      ? t("Bentuk pembanding", "Compare shape")
                      : t("Tabung pembanding", "Compare cylinder")}
                  </button>
                </div>
              )}
              {mask && useOutline && (
                <label>
                  {t("Kedalaman visual", "Visual depth")} · {depth}%
                  <input
                    type="range"
                    min="15"
                    max="300"
                    value={depth}
                    onChange={(e) => setDepth(+e.target.value)}
                  />
                </label>
              )}
              {mask && useOutline && !views && (
                <p>
                  {t(
                    "Kedalaman dan sisi belakang diperkirakan. Pilih bentuk pembanding untuk rumus dan soal.",
                    "Depth and the back are estimated. Select a comparison shape for the formula and quiz.",
                  )}
                </p>
              )}
              {adjust(
                outline ? t("Jari-jari maksimum", "Maximum radius") : first,
                a,
                A,
              )}
              {pair && adjust(second, b, B)}
              {pair && mask && useOutline && (
                <button
                  className="sel"
                  onClick={() =>
                    B(
                      Math.max(
                        1,
                        Math.min(
                          50,
                          Math.round(
                            (((shape === 3 ? a : 2 * a) * mask.image.height) /
                              mask.image.width) *
                              10,
                          ) / 10,
                        ),
                      ),
                    )
                  }
                >
                  {shape === 3
                    ? t(
                        "Sesuaikan lebar dari proporsi foto",
                        "Fit width to photo proportions",
                      )
                    : t(
                        "Sesuaikan tinggi dari proporsi foto",
                        "Fit height to photo proportions",
                      )}
                </button>
              )}
              <div className="notice">
                {outline && (
                  <>
                    <b>
                      {t("Perkiraan volume luar", "Estimated exterior volume")}{" "}
                      ≈ {round(value(a, b) * outline.volumeRatio)} cm³
                    </b>
                    <p>
                      {t(
                        "Dihitung dari irisan melingkar sepanjang siluet. Soal memakai tabung pembanding.",
                        "Based on circular slices along the outline. The quiz uses the comparison cylinder.",
                      )}
                    </p>
                  </>
                )}
                {outline && (
                  <p>
                    {t(
                      "Volume tabung pembanding",
                      "Comparison cylinder volume",
                    )}
                  </p>
                )}
                {mask && (
                  <p>
                    {t("Bentuk pembanding", "Comparison shape")} ·{" "}
                    {names[shape]}
                  </p>
                )}
                <b>{formulas[shape]}</b>
                <br />
                {worked(a)}
              </div>
              <button
                className="primary"
                onClick={() => {
                  challenge();
                }}
              >
                {t("Coba soal", "Try a question")}
                <ArrowRight />
              </button>
            </>
          ) : (
            <>
              <h3>{prompt}</h3>
              <p>
                {t(
                  "Pilih rumus dan masukkan hasilnya.",
                  "Choose a formula and enter the result.",
                )}
              </p>
              <div className="options">
                {[0, 1, 2]
                  .map((j) => (j + Math.floor(a)) % 3)
                  .map((j) => (
                    <label key={j}>
                      <input
                        type="radio"
                        checked={method === j}
                        disabled={result !== null}
                        onChange={() => setMethod(j)}
                      />
                      {methods[j]}
                    </label>
                  ))}
              </div>
              <label className="field">
                <input
                  aria-label={t("Jawaban", "Answer")}
                  disabled={result !== null}
                  inputMode="decimal"
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                />
                {units}
              </label>
              {result === null ? (
                <button
                  className="primary"
                  disabled={!valid || method < 0}
                  onClick={grade}
                >
                  {t("Periksa", "Check")}
                </button>
              ) : (
                <div className="notice" role="status">
                  <b>
                    {result
                      ? t("Tepat!", "Correct!")
                      : method !== 1
                        ? t(
                            "Periksa rumus yang dipilih.",
                            "Review the formula.",
                          )
                        : t(
                            "Rumus tepat. Periksa perhitungan dan pembulatan.",
                            "Right formula. Check arithmetic and rounding.",
                          )}
                  </b>
                  <p>
                    {
                      [
                        t(
                          "Kalikan luas alas dengan tinggi.",
                          "Multiply base area by height.",
                        ),
                        t(
                          "Gunakan pangkat tiga untuk volume bola.",
                          "Cube the radius for sphere volume.",
                        ),
                        t(
                          "Luas memakai kuadrat jari-jari.",
                          "Square the radius for area.",
                        ),
                        t(
                          "Kalikan panjang dengan lebar.",
                          "Multiply length by width.",
                        ),
                      ][shape]
                    }
                  </p>
                  {worked(next)}
                  <button
                    className="sel"
                    onClick={() => {
                      show(true);
                      setStep(0);
                      document
                        .querySelector(".scanner .stage")
                        ?.scrollIntoView({ block: "start" });
                    }}
                  >
                    {t("Lihat langkah di 3D", "View steps in 3D")}
                  </button>
                  <div>
                    <button
                      onClick={() => {
                        A(next < 49 ? next : 3);
                        reset();
                      }}
                    >
                      {t("Latihan lanjutan", "Practice again")}
                    </button>
                  </div>
                </div>
              )}
              <button onClick={reset}>
                <RotateCcw />
                {t("Ubah ukuran", "Edit dimensions")}
              </button>
              <button
                onClick={() =>
                  share({ prompt, answer: String(key), source: worked(next) })
                }
              >
                {t("Buat latihan di kelas", "Create class exercise")}
              </button>
            </>
          )}
        </section>
      </div>
      {history.length > 0 && (
        <details>
          <summary>
            {t("Riwayat perangkat", "Device history")} · {history.length}
          </summary>
          {history.map((h) => (
            <p key={h.time}>
              {names[h.shape]} · {new Date(h.time).toLocaleString()} ·{" "}
              {h.correct ? "✓" : t("Ulangi", "Review")}
            </p>
          ))}
          <button
            onClick={() => {
              setHistory([]);
              localStorage.removeItem("lens.history");
            }}
          >
            {t("Hapus riwayat", "Clear history")}
          </button>
        </details>
      )}
    </div>
  );
}
