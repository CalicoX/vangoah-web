import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

export async function mount(stage, image) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene: device } = await loader.loadAsync("/macbook.glb");
  const renderer = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const canvas = renderer.domElement;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(16, 1, 0.1, 90);
  const mac = new T.Group();
  scene.add(mac);
  mac.add(device);
  // Convert the original enclosure size in cm to the 14-inch envelope, in 5cm units.
  device.scale.set(6.252 / 35.485, 4.424 / 24.81, 4.424 / 24.81);
  const hinge = device.getObjectByName("LidPivot");
  const screen = device.getObjectByName("Screen");
  // Map the window by panel position, independent of the source texture atlas.
  const g = screen.geometry,
    pos = g.attributes.position;
  const coords = [];
  for (let i = 0; i < pos.count; i++)
    coords.push((pos.getX(i) + 1) / 2, (pos.getY(i) / 0.60822 + 1) / 2);
  g.setAttribute("uv", new T.Float32BufferAttribute(coords, 2));
  const display = document.createElement("canvas");
  display.width = 2480;
  display.height = 1611;
  const c = display.getContext("2d");
  c.fillStyle = "#121214";
  c.fillRect(0, 0, 2480, 1611);
  c.drawImage(image, 0, 61, 2480, 1550);
  c.fillStyle = "#f4f4f6";
  c.font = "bold 27px Helvetica";
  c.fillText("    Vangoah", 32, 40);
  c.font = "26px Helvetica";
  c.fillText("File     Edit     View     Window     Help", 246, 40);
  c.fillText("100%   ▰      9:41 AM", 2186, 40);
  const map = new T.CanvasTexture(display);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  screen.material = new T.MeshBasicMaterial({ map, side: T.DoubleSide });
  const pmrem = new T.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = pmrem.fromScene(room, 0.035).texture;
  room.dispose();
  pmrem.dispose();
  scene.environmentIntensity = 0.68;
  device.traverse((node) => {
    const m = node.material;
    if (m?.isMeshStandardMaterial && !m.map && m.metalness > 0.9) {
      m.roughness = 0.32;
      m.color.setRGB(0.075, 0.081, 0.098);
    }
  });
  const light = (color, intensity, x, y, z) => {
    const l = new T.DirectionalLight(color, intensity);
    l.position.set(x, y, z);
    scene.add(l);
  };
  light(0xfafafa, 0.7, -3, 5, 3);
  light(0x469dff, 7, -5, 1, -3);
  light(0xff7d42, 6, 5, 2, -3);
  let progress = 0,
    yaw = 0,
    drag,
    raf;
  const reduced = matchMedia("(prefers-reduced-motion:reduce)");
  let start = null,
    opening = reduced.matches ? 0 : 1;
  function render() {
    const { aspect } = camera,
      p = progress;
    mac.rotation.y =
      -0.235 * (1 - p) + 0.63 * Math.sin(Math.PI * p) + yaw - 0.42 * opening;
    hinge.rotation.x = 0.198 + 0.15 * p + 1.32 * opening;
    screen.material.color.setScalar(1 - opening * 0.95);
    const tilt = 0.165 * (1 - p) + 0.125 * opening;
    const center = 1.91 + 0.18 * p - 1.12 * opening;
    camera.position.set(
      0,
      center + 25 * Math.sin(tilt),
      25 * Math.cos(tilt) - 2.2 * p,
    );
    camera.lookAt(0, center, -2.2 * p);
    const height =
      Math.max(5.5, 7.95 / aspect) * (1 - p) +
      Math.max(4.56, 6.56 / aspect) * p;
    camera.fov = (Math.atan(height / 50) * 360) / Math.PI;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  function reveal(now) {
    start ??= now;
    opening = (1 - Math.min(1, (now - start) / 1700)) ** 3;
    render();
    if (opening > 0) requestAnimationFrame(reveal);
  }
  if (opening) requestAnimationFrame(reveal);
  stage.replaceChildren(canvas);
  new ResizeObserver(() => {
    const w = stage.clientWidth,
      h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    render();
  }).observe(stage);
  canvas.onpointerdown = (e) => {
    cancelAnimationFrame(raf);
    drag = { x: e.clientX, yaw };
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (drag) {
      yaw = T.MathUtils.clamp(
        drag.yaw + (e.clientX - drag.x) * 0.006,
        -1.25,
        1.25,
      );
      render();
    }
  };
  canvas.onlostpointercapture = () => {
    drag = null;
    function restore() {
      yaw *= reduced.matches ? 0 : 0.85;
      render();
      if (Math.abs(yaw) > 0.0001) raf = requestAnimationFrame(restore);
    }
    restore();
  };
  return (value) => {
    if (value !== progress) {
      progress = value;
      render();
    }
  };
}
