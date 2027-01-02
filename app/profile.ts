export type Profile = {
  image: HTMLCanvasElement;
  radii: number[];
  offsets: number[];
  aspect: number;
  volumeRatio: number;
};

// A standing, approximately rotationally symmetric object on a plain background.
export function traceProfile(
  canvas: HTMLCanvasElement,
  box: number[],
): Profile | null {
  const { width, height } = canvas;
  const [x, y, w, h] = box;
  const left = Math.max(0, Math.floor((x - w * 0.25) * width));
  const right = Math.min(width, Math.ceil((x + w * 1.25) * width));
  const top = Math.max(0, Math.floor((y - h * 0.08) * height));
  const bottom = Math.min(height, Math.ceil((y + h * 1.08) * height));
  const span = right - left;
  if (span < 28 || bottom - top < 50 || h * height < w * width * 0.9)
    return null;
  const pixels = canvas
    .getContext("2d")
    .getImageData(left, top, span, bottom - top).data;
  const rows: { center: number; diameter: number; row: number }[] = [];
  for (let row = 0; row < bottom - top; row++) {
    const start = row * span * 4;
    const end = start + (span - 1) * 4;
    const contrast = (col: number) => {
      let delta = 0;
      for (let c = 0; c < 3; c++) {
        const background =
          pixels[start + c] +
          ((pixels[end + c] - pixels[start + c]) * col) / (span - 1);
        delta = Math.max(
          delta,
          Math.abs(pixels[start + col * 4 + c] - background),
        );
      }
      return delta > 32;
    };
    let lo = 1,
      hi = span - 2;
    while (lo < hi && !(contrast(lo) && contrast(lo + 1))) lo++;
    while (hi > lo && !(contrast(hi) && contrast(hi - 1))) hi--;
    const diameter = hi - lo + 1;
    if (diameter < span * 0.08 || diameter > span * 0.94) continue;
    rows.push({ row, center: (lo + hi + 1) / 2, diameter });
  }
  if (rows.length < h * height * 0.78) return null;
  const median = (values: number[]) =>
    values.sort((a, b) => a - b)[Math.floor(values.length / 2)];
  const axis = median(rows.map((r) => r.center));
  const aligned = rows.filter((r) => Math.abs(r.center - axis) < span * 0.06);
  if (
    aligned.length < rows.length * 0.92 ||
    Math.abs(left + axis - (x + w / 2) * width) > span * 0.12
  )
    return null;
  const count = aligned.at(-1).row - aligned[0].row + 1;
  if (count > aligned.length * 1.03) return null;
  const diameters = aligned.map((r, i) =>
    median(aligned.slice(Math.max(0, i - 1), i + 2).map((v) => v.diameter)),
  );
  const maxWidth = Math.max(...diameters);
  if (maxWidth < w * width * 0.65 || maxWidth > w * width * 1.25) return null;

  // Unwrap the visible strip at every height to avoid sampling background at the neck.
  const image = document.createElement("canvas");
  image.width = maxWidth;
  image.height = count;
  const ctx = image.getContext("2d");
  const radii: number[] = [];
  const offsets: number[] = [];
  let index = 0;
  for (let i = 0; i < count; i++) {
    if (
      index + 1 < aligned.length &&
      aligned[index + 1].row <= aligned[0].row + i
    )
      index++;
    const r = aligned[index];
    const strip = Math.max(1, Math.min(r.diameter, diameters[index]) - 2);
    ctx.drawImage(
      canvas,
      left + r.center - strip / 2,
      top + r.row,
      strip,
      1,
      0,
      i,
      maxWidth,
      1,
    );
    offsets.push((2 * (r.center - axis)) / maxWidth);
    radii.push(diameters[index] / maxWidth);
  }
  const volumeRatio = radii.reduce((sum, r) => sum + r * r, 0) / count;
  return { image, radii, offsets, aspect: count / maxWidth, volumeRatio };
}
