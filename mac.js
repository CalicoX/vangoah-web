import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export function mount(stage, boards) {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const canvas = renderer.domElement;
  stage.append(canvas);
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(20, 1, 0.1, 80);
  const body = new T.Group(),
    lid = new T.Group();
  scene.add(body);
  body.add(lid);
  lid.position.set(0, 0.13, -1.91);
  lid.rotation.x = -0.18;
  const silver = new T.MeshStandardMaterial({
    color: 0xccccce,
    roughness: 0.36,
    metalness: 0.32,
  });
  const black = new T.MeshStandardMaterial({ color: 0x141416 });
  function part(parent, mat, w, h, d, r, x, y, z) {
    const mesh = new T.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  part(body, silver, 6.4, 0.21, 4.03, 0.1, 0, 0, 0);
  part(body, black, 5.66, 0.05, 2.09, 0.025, 0, 0.1, -0.65);
  const key = new RoundedBoxGeometry(0.32, 0.045, 0.29, 2, 0.022);
  const keys = new T.InstancedMesh(key, black, 84);
  let n = 0;
  for (let row = 0; row < 6; row++)
    for (let j = 0; j < 14; j++) {
      if (row === 5 && j >= 5 && j < 9) continue;
      keys.setMatrixAt(
        n++,
        new T.Matrix4().makeTranslation(
          (j - 6.5) * 0.4,
          0.15,
          -1.49 + row * 0.335,
        ),
      );
    }
  const letters = document.createElement("canvas");
  letters.width = 1400;
  letters.height = 600;
  const ink = letters.getContext("2d");
  ink.fillStyle = "#ddd";
  ink.font = "30px Arial";
  ink.textAlign = "center";
  [
    "◀☀☼▣◉☽◀▶▷◁◀◉◉●",
    "~1234567890-=←",
    "⇥QWERTYUIOP[]|",
    "⇪ASDFGHJKL;↵↵",
    "⇧ZXCVBNM,./⇧↑⇧",
    "⊕⌃⌥⌘      ⌘←↓→",
  ].forEach((row, y) =>
    [...row].forEach((letter, x) =>
      ink.fillText(letter, x * 100 + 50, y * 100 + 60),
    ),
  );
  const lettering = new T.Mesh(
    new T.PlaneGeometry(5.6, 2.01),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(letters),
      transparent: true,
    }),
  );
  lettering.rotation.x = -Math.PI / 2;
  lettering.position.set(0, 0.174, -0.6525);
  body.add(lettering);
  keys.count = n;
  body.add(keys);
  part(body, black, 1.52, 0.045, 0.29, 0.022, 0, 0.15, 0.185);
  part(
    body,
    new T.MeshStandardMaterial({ color: 0x777779 }),
    2.62,
    0.012,
    1.42,
    0.006,
    0,
    0.105,
    1.18,
  );
  part(body, silver, 2.595, 0.013, 1.396, 0.006, 0, 0.106, 1.18);
  part(
    body,
    new T.MeshStandardMaterial({ color: 0x89898b }),
    1.12,
    0.065,
    0.065,
    0.03,
    0,
    0.067,
    1.992,
  );
  part(lid, silver, 6.4, 4.15, 0.112, 0.055, 0, 2.075, 0);
  part(lid, black, 6.376, 4.13, 0.085, 0.042, 0, 2.07, 0.026);
  const maps = boards.map((b) => {
    const t = new T.CanvasTexture(b);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  });
  const screen = new T.MeshBasicMaterial({ map: maps[0] });
  const display = new T.Mesh(new T.PlaneGeometry(6.205, 3.878), screen);
  display.position.set(0, 2.108, 0.071);
  lid.add(display);
  part(lid, black, 0.64, 0.107, 0.025, 0.012, 0, 4.006, 0.079);
  scene.add(new T.HemisphereLight(0xffffff, 0xdedee5, 1.75));
  const sun = new T.DirectionalLight(0xfffcf7, 2.1);
  sun.position.set(-5, 7, 3);
  scene.add(sun);
  const rim = new T.DirectionalLight(0xe5ecff, 2.4);
  rim.position.set(5, 2, -4);
  scene.add(rim);
  const shadow = document.createElement("canvas");
  shadow.width = shadow.height = 256;
  const ctx = shadow.getContext("2d"),
    g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "#2a231ba0");
  g.addColorStop(0.6, "#29242055");
  g.addColorStop(1, "#221f1b00");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const shade = new T.Mesh(
    new T.PlaneGeometry(9, 6),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(shadow),
      transparent: true,
      depthWrite: false,
    }),
  );
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = -0.27;
  scene.add(shade);
  let mode = 0,
    drag,
    angle = -0.29,
    goal = angle,
    pitch = 0.24;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  function draw() {
    cam.position.set(0, 1.74 + Math.sin(pitch) * 17, Math.cos(pitch) * 17);
    cam.lookAt(0, 1.74, 0);
    body.rotation.y = angle;
    renderer.render(scene, cam);
  }
  new ResizeObserver(() => {
    const w = stage.clientWidth,
      h = stage.clientHeight;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.fov =
      (2 * Math.atan(Math.max(6.13, 8.6 / cam.aspect) / 34) * 180) / Math.PI;
    cam.updateProjectionMatrix();
    draw();
  }).observe(stage);
  let frame;
  function settle() {
    cancelAnimationFrame(frame);
    angle += (goal - angle) * (reduce.matches ? 1 : 0.14);
    pitch += (0.24 - pitch) * (reduce.matches ? 1 : 0.14);
    draw();
    if (Math.abs(goal - angle) + Math.abs(0.24 - pitch) > 0.0005)
      frame = requestAnimationFrame(settle);
  }
  canvas.onpointerdown = (e) => {
    cancelAnimationFrame(frame);
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, a: angle, p: pitch };
  };
  canvas.onpointermove = (e) => {
    if (!drag) return;
    angle = drag.a + (e.clientX - drag.x) * 0.008;
    pitch = T.MathUtils.clamp(
      drag.p + (e.clientY - drag.y) * 0.004,
      0.04,
      0.85,
    );
    draw();
  };
  canvas.onlostpointercapture = () => {
    drag = null;
    goal += Math.round((angle - goal) / (2 * Math.PI)) * 2 * Math.PI;
    settle();
  };
  return (i) => {
    screen.map = maps[i];
    goal += [-0.29, 0.26, 0, -0.18][i] - [-0.29, 0.26, 0, -0.18][mode];
    mode = i;
    settle();
  };
}
