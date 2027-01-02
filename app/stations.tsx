import { stages, type Answers, type T } from "./content";

export function stepLabels(t: T) {
  return [
    t("Soal awal", "First problem"),
    t("Cara berpikir", "Your method"),
    t("Pemahaman", "Understanding"),
    t("Perhitungan", "Calculation"),
    t("Peta langkah", "Reasoning map"),
    t("Latihan visual", "Visual practice"),
    t("Soal baru", "New problem"),
    t("Ringkasan", "Report"),
  ];
}

export function Stations({
  t,
  current = -1,
}: {
  t: T;
  current?: number;
}) {
  const steps = stepLabels(t);
  return (
    <ol
      className="stations"
      aria-label={t("Perhentian latihan", "Practice stops")}
    >
      {steps.map((name, k) => (
        <li
          key={name}
          className={k < current ? "done" : k === current ? "now" : ""}
          aria-current={k === current ? "step" : undefined}
        >
          <span>{name}</span>
        </li>
      ))}
    </ol>
  );
}

export function StageList({
  t,
  i,
  answers,
  path,
}: {
  t: T;
  i: number;
  answers: Answers;
  path: number;
}) {
  const names = [
    t("Mengenali informasi", "Reading"),
    t("Memahami tujuan", "Understanding"),
    t("Membuat model", "Modeling"),
    t("Menghitung", "Calculating"),
    t("Jawaban akhir", "Conclusion"),
  ];
  const status = [
    t("Belum diuji", "Untested"),
    t("Periksa", "Review"),
    t("Sesuai", "Supported"),
    t("Belum jelas", "Unclear"),
  ];
  return (
    <div className="stageList">
      {stages(i, answers, path).map((k, j) => (
        <div key={names[j]} className="between line">
          {names[j]}
          <b className={"status s" + k}>{status[k]}</b>
        </div>
      ))}
    </div>
  );
}
