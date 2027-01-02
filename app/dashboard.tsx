import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, Layers } from "lucide-react";
import { Catalog } from "./board";
import { LensIntro } from "./lens";
import { Art } from "./visual";
import { Stations, stepLabels } from "./stations";
import { material, type T } from "./content";

export default function Dashboard({
  t,
  uid,
  name,
  current,
  start,
  open,
  pickTopic,
}: {
  t: T;
  uid: number;
  name: string;
  current: { i: number; step: number; active: boolean };
  start: (i: number) => void;
  open: (view: string) => void;
  pickTopic: (i: number) => void;
}) {
  const [saved, setSaved] = useState<{ quizzes: number; results: number }>(),
    [scans, setScans] = useState<number>();
  const all = material(t),
    steps = stepLabels(t),
    done = current.step === 7;
  useEffect(() => {
    try {
      const history = JSON.parse(
        localStorage.getItem("lens.history:" + uid) || "[]",
      );
      setScans(Array.isArray(history) ? history.length : 0);
    } catch {
      setScans(0);
    }
    const body = new FormData();
    body.set("action", "list");
    fetch("/api/school/", { method: "POST", body })
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (data) =>
          data &&
          setSaved({
            quizzes: data.quizzes.length,
            results: data.results.length,
          }),
      )
      .catch(() => {});
  }, [uid]);
  return (
    <>
      <div className="dash-head">
        <div>
          <h1>
            {t("Halo, ", "Hi, ")}
            {name}!
          </h1>
          <p>
            {t("Benda apa yang ingin kamu pelajari?", "What would you like to scan today?")}
          </p>
        </div>
        <dl className="dash-activity">
          {[
            [t("Kuis tersimpan", "Saved quizzes"), saved?.quizzes],
            [t("Kuis dikerjakan", "Quizzes taken"), saved?.results],
            [t("Soal pindai", "Scan questions"), scans],
          ].map(([label, value]) => (
            <div key={String(label)}>
              <dt>{label}</dt>
              <dd>{value ?? "–"}</dd>
            </div>
          ))}
        </dl>
      </div>
      <LensIntro t={t} open={open} />
      <Catalog t={t} pick={pickTopic} />
      {current.active && (
        <section className="resume">
          <div>
            <h2>
              {done
                ? t("Rute terakhirmu", "Your last route")
                : t("Lanjutkan rutemu", "Continue your route")}
            </h2>
            <p>
              {all[current.i].name} · {steps[current.step]}
            </p>
          </div>
          <button className="primary" onClick={() => start(current.i)}>
            {done
              ? t("Lihat ringkasan", "View report")
              : t("Lanjutkan", "Resume")}
            <ArrowRight />
          </button>
          <Stations t={t} current={current.step} />
        </section>
      )}
      <div className="heading">
        <h2>{t("Rute diagnosis", "Diagnosis routes")}</h2>
        <span>
          <Layers />3 {t("materi", "topics")}
        </span>
      </div>
      <div className="cards">
        {all.map((a, j) => {
          const here = current.active && current.i === j;
          return (
            <button key={j} className={"card c" + j} onClick={() => start(j)}>
              <div className="art">
                <Art i={j} />
                <b>{a.grade}</b>
              </div>
              <div className="caption">
                <div>
                  <strong>{a.name}</strong>
                  <small>
                    {here
                      ? t("Lanjutkan · ", "Resume · ") + steps[current.step]
                      : a.desc}
                  </small>
                  <span className="mini" aria-hidden="true">
                    {steps.map((step, k) => (
                      <i
                        key={step}
                        className={here && k <= current.step ? "on" : ""}
                      />
                    ))}
                  </span>
                </div>
                <span>
                  <ArrowUpRight />
                </span>
              </div>
            </button>
          );
        })}
      </div>
      <section className="invite">
        <div>
          <h2>
            {t(
              "Ubah catatanmu jadi latihan",
              "Turn your notes into practice",
            )}
          </h2>
          <p>
            {t(
              "Unggah PDF, DOCX, atau TXT. Buat soal isian dan pantau hasil latihanmu.",
              "Upload a PDF, DOCX or TXT. Create personal quizzes and review your results.",
            )}
          </p>
        </div>
        <button onClick={() => open("school")}>
          {t("Buka materiku", "Open my notes")}
          <ArrowUpRight />
        </button>
      </section>
    </>
  );
}
