import { relief } from "./relief";
import type { Silhouette } from "./silhouette";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { T } from "./content";

import type { Profile } from "./profile";
type ModelProps = {
  step?: number;
  depthPercent: number;
  silhouette: Silhouette | null;
  profile: Profile | null;
  shape: number;
  a: number;
  b: number;
  image: HTMLCanvasElement | null;
  t: T;
};

function dimensions(shape: number, a: number, b: number) {
  switch (shape) {
    case 0:
      return new THREE.Vector3(a, b, a);
    case 1:
      return new THREE.Vector3(a, a, a);
    case 2:
      return new THREE.Vector3(a, a, a * 0.08);
    default:
      return new THREE.Vector3(a, b, Math.min(a, b) * 0.06);
  }
}

function buildGeometry(shape: number) {
  if (shape === 0) return new THREE.CylinderGeometry(1, 1, 1, 64);
  if (shape === 1) return new THREE.SphereGeometry(1, 64, 40);
  if (shape === 2)
    return new THREE.CylinderGeometry(1, 1, 1, 80).rotateX(Math.PI / 2);
  return new THREE.BoxGeometry();
}

// Project the visible face onto the shape. The rear uses the same image.
function projectImage(geometry: THREE.BufferGeometry, shape: number) {
  const { position, uv } = geometry.attributes;
  const width = shape === 3 ? 1 : 2;
  const height = shape === 1 || shape === 2 ? 2 : 1;
  for (let i = 0; i < position.count; i++) {
    uv.setXY(
      i,
      0.5 + position.getX(i) / width,
      0.5 + position.getY(i) / height,
    );
  }
}

function revolve(profile: Profile) {
  const points = [new THREE.Vector2(0, -0.5)];
  const { radii } = profile;
  for (let i = radii.length - 1; i >= 0; i--) {
    points.push(new THREE.Vector2(radii[i], 0.5 - (i + 0.5) / radii.length));
  }
  points.push(new THREE.Vector2(0, 0.5));
  const geometry = new THREE.LatheGeometry(points, 80);
  const { uv, position } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const angle = uv.getX(i) * Math.PI * 2;
    const row = Math.min(
      radii.length - 1,
      Math.max(0, radii.length - (i % points.length)),
    );
    position.setX(i, position.getX(i) + profile.offsets[row]);
    // Avoid stretching a single dark boundary pixel across the entire side.
    const u = 0.5 + 0.5 * Math.sin(angle);
    uv.setXY(i, Math.max(0.055, Math.min(0.945, u)), 0.5 + position.getY(i));
  }
  return geometry;
}

export default function Solid({
  step,
  depthPercent,
  silhouette,
  shape,
  a,
  b,
  image,
  t,
  profile,
}: ModelProps) {
  const guide = useRef<SVGSVGElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<{
    resize: (x: number, y: number, depthPercent: number, step?: number) => void;
    reset: () => void;
    toggle: () => void;
    spin: () => void;
  }>(null);
  const [failed, setFailed] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [grid, setGrid] = useState(false);
  useEffect(() => {
    const container = host.current;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      setFailed(true);
      return;
    }
    setFailed(false);
    setGrid(false);
    setSpinning(false);
    const scene = new THREE.Scene();
    const custom = profile || silhouette;
    const camera = custom
      ? new THREE.OrthographicCamera(-1.9, 1.9, 1.9, -1.9, 0.01, 200)
      : new THREE.PerspectiveCamera(40, 1, 0.01, 200);
    camera.position.set(custom ? 0 : 0.85, custom ? 0 : 1.3, 6.5);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    container.append(renderer.domElement);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.minDistance = 2;
    controls.maxDistance = 30;
    controls.minZoom = 0.5;
    controls.maxZoom = 5;
    controls.saveState();
    const geometry = silhouette
      ? relief(silhouette, shape)
      : profile
        ? revolve(profile)
        : buildGeometry(shape);
    if (!custom) projectImage(geometry, shape);
    const texture = image
      ? new THREE.CanvasTexture(silhouette?.image ?? profile?.image ?? image)
      : null;
    if (texture) texture.colorSpace = THREE.SRGBColorSpace;
    const surface = custom
      ? new THREE.MeshBasicMaterial({ map: texture })
      : new THREE.MeshStandardMaterial({
          map: texture,
          color: image ? 0xffffff : 0xff912e,
          roughness: 0.75,
        });
    const mesh = new THREE.Mesh(geometry, surface);
    const edges = custom
      ? new THREE.BufferGeometry()
      : new THREE.EdgesGeometry(geometry, 25);
    const lines = new THREE.LineBasicMaterial({ color: 0x074b41 });
    if (!custom) mesh.add(new THREE.LineSegments(edges, lines));
    const wireMaterial = new THREE.MeshBasicMaterial({
      wireframe: true,
      color: 0x006c55,
      transparent: true,
      opacity: 0.42,
    });
    const wire = new THREE.Mesh(geometry, wireMaterial);
    wire.visible = false;
    mesh.add(wire);
    const light = new THREE.DirectionalLight(0xffffff, 1.8);
    light.position.set(-3, 5, 5);
    scene.add(mesh, light, new THREE.HemisphereLight(0xffffff, 0xdaf3e9, 1.9));
    let lesson: number | undefined,
      horizontal = 0,
      vertical = 0;
    const render = () => {
      renderer.render(scene, camera);
      const svg = guide.current;
      if (!svg || lesson === undefined) return;
      const rect = shape === 3,
        cylinder = shape === 0;
      const w = mesh.scale.x * (silhouette || rect ? 0.5 : 1);
      const h = mesh.scale.y * (silhouette || rect || cylinder ? 0.5 : 1);
      const project = (x: number, y: number, z = 0) => {
        const p = new THREE.Vector3(x, y, z).project(camera);
        return [160 + 160 * p.x, 160 - 160 * p.y];
      };
      const path = (pts: number[][]) =>
        "M" + pts.map((p) => p.join(",")).join("L");
      const circle = (y: number, flat: boolean) =>
        Array.from({ length: 65 }, (_, i) => {
          const angle = (i * Math.PI) / 32;
          return project(
            w * Math.cos(angle),
            y + (flat ? w * Math.sin(angle) : 0),
            flat ? 0 : w * Math.sin(angle),
          );
        });
      const [area, ruler, tag, label] = Array.from(svg.children);
      const upright = (rect && lesson === 1) || (cylinder && lesson === 2);
      const full = lesson === 0;
      const y = cylinder && lesson === 1 ? -h : 0;
      const start = upright
        ? project(w, -h)
        : project(full || rect ? -w : 0, y);
      const end = upright ? project(w, h) : project(w, y);
      const length = upright ? vertical : horizontal * (full && !rect ? 2 : 1);
      let outline = "";
      if (lesson > 0) {
        if (rect)
          outline =
            path([
              project(-w, h),
              project(w, h),
              project(w, -h),
              project(-w, -h),
            ]) + "Z";
        else if (cylinder)
          outline =
            path(circle(-h, false)) +
            (lesson === 2
              ? path(circle(h, false)) +
                path([project(-w, -h), project(-w, h)]) +
                path([project(w, -h), project(w, h)])
              : "");
        else
          outline =
            path(circle(0, true)) +
            (shape === 1 && lesson === 2 ? path(circle(0, false)) : "");
      }
      area.setAttribute("d", outline);
      let d = path([start, end]);
      const dx = end[0] - start[0],
        dy = end[1] - start[1],
        dist = Math.hypot(dx, dy) || 1;
      const interval = length > 25 ? 5 : 1;
      for (let i = 0; i <= length; i += interval) {
        const x = start[0] + (dx * i) / length,
          y = start[1] + (dy * i) / length;
        d += path([
          [x - (4 * dy) / dist, y + (4 * dx) / dist],
          [x + (4 * dy) / dist, y - (4 * dx) / dist],
        ]);
      }
      ruler.setAttribute("d", d);
      const tx = Math.max(57, Math.min(263, (start[0] + end[0]) / 2)),
        ty = Math.max(18, Math.min(302, (start[1] + end[1]) / 2 - 20));
      tag.setAttribute("x", String(tx - 55));
      tag.setAttribute("y", String(ty - 13));
      label.setAttribute("x", String(tx));
      label.setAttribute("y", String(ty + 5));
      label.textContent =
        (rect ? (upright ? "l" : "p") : upright ? "h" : full ? "d" : "r") +
        " = " +
        Number(length.toFixed(2)) +
        " cm";
    };
    controls.addEventListener("change", render);
    function size() {
      const side = Math.max(1, container.clientWidth);
      renderer.setSize(side, side, false);
      render();
    }
    const observer = new ResizeObserver(size);
    observer.observe(container);
    size();
    let base = 0;
    let frame = 0;
    function pause() {
      cancelAnimationFrame(frame);
      controls.autoRotate = false;
      setSpinning(false);
    }
    controls.addEventListener("start", pause);
    view.current = {
      spin() {
        if (controls.autoRotate) {
          pause();
          return;
        }
        controls.autoRotate = true;
        controls.autoRotateSpeed = 4;
        setSpinning(true);
        let previous = performance.now();
        function animate(now: number) {
          controls.update(Math.min(0.05, (now - previous) / 1000));
          previous = now;
          frame = requestAnimationFrame(animate);
        }
        frame = requestAnimationFrame(animate);
      },
      resize(x, y, depthPercent, step) {
        // Reveal the circular base when the front projection is edge-on.
        if (
          shape === 0 &&
          step === 1 &&
          lesson !== 1 &&
          Math.abs(camera.position.y) < 0.1
        ) {
          camera.position.y = 2.6;
          controls.update();
        }
        lesson = step;
        horizontal = x;
        vertical = y;
        const scale = dimensions(shape, x, y);
        if (silhouette) {
          const aspect = silhouette.image.height / silhouette.image.width;
          const width = shape === 3 ? x : 2 * x;
          const height = shape === 0 || shape === 3 ? y : width * aspect;
          const depth =
            Math.min(width, height) *
            (shape === 1 ? 0.5 : shape === 0 ? 0.42 : 0.07);
          scale.set(width, height, (depth * depthPercent) / 100);
        }
        const extent = silhouette
          ? Math.hypot(scale.x, scale.y, scale.z * 2) / 2
          : shape === 1
            ? x
            : shape === 2
              ? x
              : shape === 0
                ? Math.hypot(x, y / 2)
                : Math.hypot(x, y) / 2;
        // Keep a fixed scale for small changes, then fit large objects into view.
        if (!base) base = extent;
        mesh.scale
          .copy(scale)
          .multiplyScalar(
            (silhouette ? 1.81 : 1.58) /
              (base * Math.pow(extent / base, extent > base ? 1 : 0.62)),
          );
        render();
      },
      reset() {
        pause();
        controls.reset();
        render();
      },
      toggle() {
        wire.visible = !wire.visible;
        setGrid(wire.visible);
        render();
      },
    };
    return () => {
      view.current = null;
      observer.disconnect();
      cancelAnimationFrame(frame);
      controls.dispose();
      geometry.dispose();
      edges.dispose();
      lines.dispose();
      surface.dispose();
      wireMaterial.dispose();
      texture?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [shape, image, profile, silhouette]);
  useEffect(() => {
    view.current?.resize(a, b, depthPercent, step);
  }, [a, b, shape, image, profile, silhouette, depthPercent, step]);
  return (
    <div className="modelView">
      <div
        className="solid"
        ref={host}
        aria-label={t("Model 3D interaktif", "Interactive 3D model")}
      >
        <svg
          ref={guide}
          viewBox="0 0 320 320"
          className="measure"
          aria-hidden="true"
          style={{ display: step === undefined || failed ? "none" : "block" }}
        >
          <path
            stroke="#005743"
            strokeWidth="2"
            fill="#4afad744"
            strokeDasharray="5 3"
          />
          <path
            stroke="#ffb431"
            strokeWidth="3"
            fill="none"
            style={{ filter: "drop-shadow(0 1px 1px #332200)" }}
          />
          <rect width="110" height="26" rx="9" fill="#063f39" />
          <text
            textAnchor="middle"
            fill="white"
            fontSize="13"
            fontWeight="700"
          />
        </svg>
      </div>
      {failed ? (
        <p role="alert">
          {t(
            "WebGL tidak tersedia. Gunakan tampilan foto dan kontrol ukuran.",
            "WebGL unavailable. Use photo view and size controls.",
          )}
        </p>
      ) : (
        <div className="tools">
          <button aria-pressed={spinning} onClick={() => view.current?.spin()}>
            {spinning ? t("Jeda", "Pause") : t("Putar 360°", "Spin 360°")}
          </button>
          <button aria-pressed={grid} onClick={() => view.current?.toggle()}>
            {t("Kerangka", "Wireframe")}
          </button>
          <button onClick={() => view.current?.reset()}>
            {t("Atur ulang", "Reset view")}
          </button>
        </div>
      )}
    </div>
  );
}
