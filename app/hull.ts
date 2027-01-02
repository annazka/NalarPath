import * as THREE from "three";
import { MarchingCubes } from "three/examples/jsm/objects/MarchingCubes.js";
import type { Silhouette } from "./silhouette";

import { angles } from "./angles";
const ratio = (s: Silhouette) => s.image.width / s.image.height;

// Orthographic visual hull. Each cropped image spans the same physical height.
export function reconstruct(views: Silhouette[]) {
  const n = 64,
    span = n - 4;
  const width = (ratio(views[0]) + ratio(views[2])) / 2;
  const depth = (ratio(views[1]) + ratio(views[3])) / 2;
  const atlas = document.createElement("canvas");
  atlas.width = 2048;
  atlas.height = views.length === 4 ? 512 : 1024;
  const ctx = atlas.getContext("2d");
  const cameras = views.map((s, i) => {
    ctx.drawImage(s.image, (i % 4) * 512, Math.floor(i / 4) * 512, 512, 512);
    const theta = (angles[i] * Math.PI) / 180,
      sin = Math.sin(theta),
      cos = Math.cos(theta);
    const extent = i < 4 ? (i % 2 ? depth : width) : ratio(s);
    const project = (x: number, z: number) =>
      0.5 + (cos * x * width - sin * z * depth) / extent;
    return { sin, cos, project, s };
  });
  const material = new THREE.MeshBasicMaterial();
  const mc = new MarchingCubes(n, material, false, false, 110000);
  mc.isolation = 0.5;
  // Precompute horizontal projections for each vertical column.
  for (let z = 2; z < n - 2; z++)
    for (let x = 2; x < n - 2; x++) {
      const cols = cameras.map(({ project, s }) =>
        Math.floor(
          s.width * project((x + 0.5 - n / 2) / span, (z + 0.5 - n / 2) / span),
        ),
      );
      for (let y = 2; y < n - 2; y++) {
        let hits = 0;
        for (let k = 0; k < cameras.length; k++) {
          const { s } = cameras[k],
            col = cols[k];
          const row = Math.floor(((n - 2 - y - 0.5) * s.height) / span);
          if (col >= 0 && col < s.width && s.mask[row * s.width + col])
            hits |= 1 << k;
        }
        // Allow one missed observation in an opposing pair near imperfect outlines.
        if (
          hits & 5 &&
          hits & 10 &&
          (views.length === 4 || (hits & 80 && hits & 160))
        ) {
          mc.field[x + n * (y + n * z)] = 1;
        }
      }
    }
  mc.blur(0.48);
  mc.update();
  const src = mc.geometry,
    count = src.drawRange.count;
  material.dispose();
  if (!count || count >= 329997) {
    src.dispose();
    return null;
  }
  const points = new Float32Array(count * 3),
    uv = new Float32Array(count * 2);
  const { position, normal } = src.attributes;
  const inset = (v: number) => Math.max(0.009, Math.min(0.991, v));
  for (let i = 0; i < count; i += 3) {
    let nx = 0,
      nz = 0;
    for (let j = i; j < i + 3; j++) {
      const p = src.index.getX(j);
      nx += normal.getX(p);
      nz += normal.getZ(p);
      points[j * 3] = (position.getX(p) * n + 1) / (2 * span);
      points[j * 3 + 1] = (position.getY(p) * n + 1) / (2 * span);
      points[j * 3 + 2] = (position.getZ(p) * n + 1) / span;
    }
    let best = -Infinity,
      k = 0;
    cameras.forEach(({ sin, cos }, index) => {
      const score = (nx * sin) / width + (nz * cos) / depth;
      if (score > best) {
        best = score;
        k = index;
      }
    });
    for (let j = i; j < i + 3; j++) {
      const u = cameras[k].project(points[j * 3], points[j * 3 + 2] / 2);
      uv[j * 2] = ((k % 4) + inset(u)) / 4;
      uv[j * 2 + 1] =
        1 -
        ((Math.floor(k / 4) + inset(0.5 - points[j * 3 + 1])) * 512) /
          atlas.height;
    }
  }
  src.dispose();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(points, 3));
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return { geometry, atlas, depth };
}
