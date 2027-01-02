import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { T } from "./content";

import type { Profile } from "./profile";
type ModelProps = {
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

export default function Solid({ shape, a, b, image, t, profile }: ModelProps) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<{
    resize: (x: number, y: number) => void;
    reset: () => void;
    toggle: () => void;
  }>(null);
  const [failed, setFailed] = useState(false);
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
    const scene = new THREE.Scene();
    const camera = profile
      ? new THREE.OrthographicCamera(-1.9, 1.9, 1.9, -1.9, 0.01, 200)
      : new THREE.PerspectiveCamera(40, 1, 0.01, 200);
    camera.position.set(profile ? 0 : 0.85, profile ? 0 : 1.3, 6.5);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    container.append(renderer.domElement);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.minDistance = 2;
    controls.maxDistance = 30;
    controls.minZoom = 0.5;
    controls.maxZoom = 5;
    controls.saveState();
    const geometry = profile ? revolve(profile) : buildGeometry(shape);
    if (!profile) projectImage(geometry, shape);
    const texture = image
      ? new THREE.CanvasTexture(profile?.image ?? image)
      : null;
    if (texture) texture.colorSpace = THREE.SRGBColorSpace;
    const surface = profile
      ? new THREE.MeshBasicMaterial({ map: texture })
      : new THREE.MeshStandardMaterial({
          map: texture,
          color: image ? 0xffffff : 0xff912e,
          roughness: 0.75,
        });
    const mesh = new THREE.Mesh(geometry, surface);
    const edges = profile
      ? new THREE.BufferGeometry()
      : new THREE.EdgesGeometry(geometry, 25);
    const lines = new THREE.LineBasicMaterial({ color: 0x074b41 });
    if (!profile) mesh.add(new THREE.LineSegments(edges, lines));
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
    const render = () => renderer.render(scene, camera);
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
    view.current = {
      resize(x, y) {
        const scale = dimensions(shape, x, y);
        const extent =
          shape === 1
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
            1.58 /
              (base * Math.pow(extent / base, extent > base ? 0.88 : 0.62)),
          );
        render();
      },
      reset() {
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
  }, [shape, image, profile]);
  useEffect(() => {
    view.current?.resize(a, b);
  }, [a, b, shape, image, profile]);
  return (
    <div className="modelView">
      <div
        className="solid"
        ref={host}
        aria-label={t("Model 3D interaktif", "Interactive 3D model")}
      />
      {failed ? (
        <p role="alert">
          {t(
            "WebGL tidak tersedia. Gunakan tampilan foto dan kontrol ukuran.",
            "WebGL unavailable. Use photo view and size controls.",
          )}
        </p>
      ) : (
        <div className="tools">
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
