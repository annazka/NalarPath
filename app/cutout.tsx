import { useEffect, useRef, useState, type PointerEvent } from "react";
import { fromMask, type Silhouette } from "./silhouette";
import type { T } from "./content";

export function Cutout({
  source,
  current,
  t,
  apply,
  close,
}: {
  source: HTMLCanvasElement;
  current: Silhouette | null;
  t: T;
  apply: (m: Silhouette) => void;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const ref = useRef<HTMLCanvasElement>(null);
  const [add, setAdd] = useState(!current);
  const [radius, setRadius] = useState(10);
  const [error, setError] = useState(false);
  const previous = useRef<[number, number] | null>(null);
  const history = useRef<Uint8Array[]>([]);
  const mask = useRef<Uint8Array>(new Uint8Array(320 * 320));
  function draw() {
    const ctx = ref.current.getContext("2d");
    ctx.drawImage(source, 0, 0, 320, 320);
    const pixels = ctx.getImageData(0, 0, 320, 320);
    for (let i = 0; i < mask.current.length; i++)
      if (!mask.current[i]) {
        for (let c = 0; c < 3; c++) pixels.data[4 * i + c] *= 0.32;
      }
    ctx.putImageData(pixels, 0, 0);
  }
  useEffect(() => {
    if (current) {
      const x = Math.round(current.box[0] * 320),
        y = Math.round(current.box[1] * 320);
      for (let j = 0; j < current.height; j++)
        mask.current.set(
          current.mask.subarray(j * current.width, (j + 1) * current.width),
          (j + y) * 320 + x,
        );
    }
    draw();
    dialog.current.showModal();
  }, []);
  function paint(e: PointerEvent<HTMLCanvasElement>) {
    const canvas = e.currentTarget;
    if (!canvas.hasPointerCapture(e.pointerId)) return;
    const bounds = canvas.getBoundingClientRect();
    const x = ((e.clientX - bounds.left) * 320) / bounds.width,
      y = ((e.clientY - bounds.top) * 320) / bounds.height;
    const [ox, oy] = previous.current ?? [x, y];
    const steps = Math.max(
      1,
      Math.ceil((Math.hypot(x - ox, y - oy) / radius) * 2),
    );
    for (let step = 1; step <= steps; step++) {
      const cx = ox + ((x - ox) * step) / steps,
        cy = oy + ((y - oy) * step) / steps;
      for (
        let j = Math.max(0, Math.floor(cy - radius));
        j < Math.min(320, cy + radius);
        j++
      )
        for (
          let i = Math.max(0, Math.floor(cx - radius));
          i < Math.min(320, cx + radius);
          i++
        )
          if ((i - cx) ** 2 + (j - cy) ** 2 <= radius ** 2)
            mask.current[j * 320 + i] = Number(add);
    }
    previous.current = [x, y];
    draw();
    setError(false);
  }
  return (
    <dialog className="cutout" ref={dialog} onCancel={close}>
      <h3>{t("Perbaiki siluet", "Refine outline")}</h3>
      <p>
        {t(
          "Usap untuk mengubah area terang yang akan menjadi model.",
          "Paint to adjust the bright area used for the model.",
        )}
      </p>
      <canvas
        width={320}
        height={320}
        style={{ aspectRatio: source.width / source.height }}
        ref={ref}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          previous.current = null;
          history.current.push(mask.current.slice());
          if (history.current.length > 16) history.current.shift();
          paint(e);
        }}
        onPointerMove={paint}
      />
      <div className="row">
        <button className={add ? "sel" : ""} onClick={() => setAdd(true)}>
          {t("Tambah", "Add")}
        </button>
        <button className={!add ? "sel" : ""} onClick={() => setAdd(false)}>
          {t("Hapus", "Erase")}
        </button>
        <button
          onClick={() => {
            mask.current = history.current.pop() ?? mask.current;
            draw();
          }}
        >
          {t("Urungkan", "Undo")}
        </button>
      </div>
      <label>
        {t("Ukuran kuas", "Brush size")}
        <input
          type="range"
          min="1"
          max="48"
          value={radius}
          onChange={(e) => setRadius(+e.target.value)}
        />
      </label>
      {error && (
        <p role="alert">
          {t("Tandai area objek lebih luas.", "Mark a larger area.")}
        </p>
      )}
      <div className="row">
        <button onClick={close}>{t("Batal", "Cancel")}</button>
        <button
          className="primary"
          onClick={() => {
            const selected = fromMask(source, mask.current);
            if (!selected) setError(true);
            else apply(selected);
          }}
        >
          {t("Buat ulang 3D", "Rebuild 3D")}
        </button>
      </div>
    </dialog>
  );
}

