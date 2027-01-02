import * as THREE from "three";
import type { Silhouette } from "./silhouette";

// Approximate rounded depth from distance to the outline. Flat objects use
// a slab with a narrow bevel. The photo supplies the visible surface color.
export function relief({ mask, width, height }: Silhouette, shape: number) {
  const stride = width + 2;
  const distance = new Float32Array(stride * (height + 2));
  for (let y = 1; y <= height; y++)
    for (let x = 1; x <= width; x++) {
      const p = y * stride + x;
      if (mask[(y - 1) * width + x - 1])
        distance[p] = Math.min(
          distance[p - 1] + 1,
          distance[p - stride] + 1,
          distance[p - stride - 1] + 1.414,
          distance[p - stride + 1] + 1.414,
        );
    }
  let max = 1;
  for (let y = height; y >= 1; y--)
    for (let x = width; x >= 1; x--) {
      const p = y * stride + x;
      distance[p] = Math.min(
        distance[p],
        distance[p + 1] + 1,
        distance[p + stride] + 1,
        distance[p + stride + 1] + 1.414,
        distance[p + stride - 1] + 1.414,
      );
      max = Math.max(max, distance[p]);
    }
  const vertices: number[] = [],
    uv: number[] = [],
    indices: number[] = [];
  const cache = new Int32Array((width + 1) * (height + 1)).fill(-1);
  function vertex(x: number, y: number) {
    const key = y * (width + 1) + x;
    if (cache[key] >= 0) return cache[key];
    const p = y * stride + x;
    const d = Math.min(
      distance[p],
      distance[p + 1],
      distance[p + stride],
      distance[p + stride + 1],
    );
    const ratio = d / max;
    const depth =
      shape === 2 || shape === 3
        ? 0.65 + 0.35 * Math.min(d / 3, 1)
        : Math.max(0.025, Math.sqrt(ratio * (2 - ratio)));
    const index = vertices.length / 3;
    for (const sign of [1, -1]) {
      vertices.push(x / width - 0.5, 0.5 - y / height, sign * depth);
      uv.push(x / width, 1 - y / height);
    }
    cache[key] = index;
    return index;
  }
  function wall(i: number, j: number) {
    indices.push(i, j, j + 1, i, j + 1, i + 1);
  }
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const p = y * width + x;
      if (!mask[p]) continue;
      const a = vertex(x, y),
        b = vertex(x + 1, y),
        c = vertex(x + 1, y + 1),
        d = vertex(x, y + 1);
      indices.push(a, d, c, a, c, b, a + 1, b + 1, c + 1, a + 1, c + 1, d + 1);
      if (!mask[p - width]) wall(a, b);
      if (x === width - 1 || !mask[p + 1]) wall(b, c);
      if (!mask[p + width]) wall(c, d);
      if (!x || !mask[p - 1]) wall(d, a);
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(vertices, 3),
  );
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
