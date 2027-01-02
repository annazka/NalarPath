export type Silhouette = {
  image: HTMLCanvasElement;
  mask: Uint8Array;
  width: number;
  height: number;
  box: number[];
};
let cancel: () => void;
function infer(input: Uint8ClampedArray) {
  return new Promise<Float32Array | null>((resolve) => {
    cancel?.();
    const instance = new Worker("/vision/segment.mjs", { type: "module" });
    cancel = () => finish(null);
    instance.postMessage(input);
    const timeout = setTimeout(() => finish(null), 20000);
    function finish(mask: Float32Array | null) {
      clearTimeout(timeout);
      instance.terminate();
      resolve(mask);
    }
    instance.onmessage = (event) => finish(event.data);
    instance.onerror = () => finish(null);
  });
}

export async function segment(
  source: HTMLCanvasElement,
): Promise<Silhouette | null> {
  const size = 320;
  const preview = document.createElement("canvas");
  preview.width = preview.height = size;
  const context = preview.getContext("2d");
  context.drawImage(source, 0, 0, size, size);
  const pixels = context.getImageData(0, 0, size, size).data;
  const prediction = await infer(pixels).catch(() => null);
  // Refine high-contrast boundaries on plain backgrounds, including holes.
  const border: number[][] = [[], [], []];
  for (let i = 0; i < size; i++)
    for (const index of [
      i,
      size * (size - 1) + i,
      i * size,
      i * size + size - 1,
    ]) {
      for (let c = 0; c < 3; c++) border[c].push(pixels[index * 4 + c]);
    }
  for (const channel of border) channel.sort((a, b) => a - b);
  const uniform = border.every((channel) => channel[1216] - channel[64] < 28);
  if (!prediction && !uniform) return null;
  const foreground = new Uint8Array(size * size);
  for (let i = 0; i < foreground.length; i++) {
    const contrast = Math.max(
      ...border.map((channel, c) => Math.abs(channel[640] - pixels[i * 4 + c])),
    );
    const score = prediction?.[i] ?? 0;
    foreground[i] = Number(
      uniform ? contrast > 36 || (contrast > 10 && score > 0.94) : score > 0.5,
    );
  }
  // Keep the dominant connected subject. Avoid a full-frame or empty mask.
  const queue = new Int32Array(size * size);
  let best = new Int32Array(0);
  for (let i = 0; i < foreground.length; i++) {
    if (!foreground[i]) continue;
    queue[0] = i;
    foreground[i] = 0;
    let length = 1;
    for (let j = 0; j < length; j++) {
      const p = queue[j];
      for (const q of [p - size, p + size, p - 1, p + 1]) {
        if (!foreground[q] || Math.abs((p % size) - (q % size)) > 1) continue;
        foreground[q] = 0;
        queue[length++] = q;
      }
    }
    if (length > best.length) best = queue.slice(0, length);
  }
  if (best.length < 450 || best.length > size * size * 0.96) return null;
  foreground.fill(0);
  for (const i of best) foreground[i] = 1;
  return fromMask(source, foreground);
}
export function fromMask(source: HTMLCanvasElement, foreground: Uint8Array) {
  const size = 320;
  let left = size,
    top = size,
    right = 0,
    bottom = 0;
  for (let i = 0; i < foreground.length; i++) {
    if (!foreground[i]) continue;
    const x = i % size,
      y = Math.floor(i / size);
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  const width = right - left + 1,
    height = bottom - top + 1;
  if (width < 4 || height < 4) return null;
  const mask = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    const offset = (top + y) * size + left;
    mask.set(foreground.subarray(offset, offset + width), y * width);
  }
  const image = document.createElement("canvas");
  image.width = Math.max(1, Math.round((source.width * width) / size));
  image.height = Math.max(1, Math.round((source.height * height) / size));
  image
    .getContext("2d")
    .drawImage(
      source,
      (source.width * left) / size,
      (source.height * top) / size,
      (source.width * width) / size,
      (source.height * height) / size,
      0,
      0,
      image.width,
      image.height,
    );
  return {
    image,
    mask,
    width,
    height,
    box: [left / size, top / size, width / size, height / size],
  };
}
