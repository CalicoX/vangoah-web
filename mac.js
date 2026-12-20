import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { finishDevice, floorLight, lightStudio, studioHaze } from "./studio";

const { lerp, smoothstep, clamp } = T.MathUtils;
const pivotAngle = Math.atan(7.602 / 20.915);

function fitScreen(screen, poster) {
  const g = screen.geometry;
  const pos = g.attributes.position;
  const coords = [];
  for (let i = 0; i < pos.count; i++) {
    coords.push((pos.getX(i) + 1) / 2, (pos.getY(i) / 0.60822 + 1) / 2);
  }
  g.setAttribute("uv", new T.Float32BufferAttribute(coords, 2));
  const display = document.createElement("canvas");
  display.width = poster.naturalWidth;
  display.height = Math.round(display.width * 0.6472);
  const c = display.getContext("2d");
  c.fillStyle = "#101012";
  c.fillRect(0, 0, display.width, display.height);
  c.drawImage(poster, 0, display.height - poster.naturalHeight);
  const map = new T.CanvasTexture(display);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  screen.material = new T.MeshBasicMaterial({ map, side: T.DoubleSide });
  const gloss = { value: 0 };
  screen.material.onBeforeCompile = (shader) => {
    shader.uniforms.gloss = gloss;
    shader.fragmentShader =
      "uniform float gloss;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
        float diagonal = vMapUv.x + .21 * (1.-vMapUv.y);
        float strip = 1.0 - smoothstep(0.,.38,abs(diagonal - gloss));
        float window = .3 + .7*pow(vMapUv.y,2.);
        outgoingLight += vec3(.035,.048,.066)*strip*window;
        #include <opaque_fragment>
      `,
      );
  };
  return gloss;
}

export async function mount(stage, poster) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene: device } = await loader.loadAsync("/macbook.glb");
  const renderer = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(18, 1, 0.1, 70);
  const canvas = renderer.domElement;
  const mac = new T.Group();
  scene.add(mac);
  const floor = floorLight();
  mac.add(device, floor);
  device.scale.setScalar(6.252 / 35.485);
  const hinge = device.getObjectByName("LidPivot");
  const screen = device.getObjectByName("Screen");
  const spot = lightStudio(renderer, scene);
  const haze = studioHaze(scene, camera);
  // Measure the true panel in its upright pose. The final camera uses
  // these world-space dimensions to line up the native window with the film.
  hinge.rotation.x = pivotAngle;
  // Move the pivot onto the axle without moving the upright display.
  // The exported pivot otherwise lets the closed lid sink into the deck.
  const axle = new T.Vector3(0, 0.44, 0.2);
  hinge.position.add(axle);
  hinge
    .getObjectByName("LidHolder")
    .position.sub(axle.applyQuaternion(hinge.quaternion.clone().invert()));
  device.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(screen, true);
  const panel = box.getCenter(new T.Vector3());
  const panelWidth = box.max.x - box.min.x;
  panel.y = box.min.y + panelWidth * 0.3125;
  const gloss = fitScreen(screen, poster);
  const lighting = finishDevice(device, screen.material.map);

  // Enclose the two solids in their own coordinate systems. A single
  // world-space box would badly overestimate the height of a tilted lid.
  const hull = [];
  function corners(name, parent) {
    const bounds = new T.Box3().setFromObject(
      device.getObjectByName(name),
      true,
    );
    const { min, max } = bounds;
    for (const x of [min.x, max.x])
      for (const y of [min.y, max.y])
        for (const z of [min.z, max.z]) {
          hull.push({
            parent,
            local: parent.worldToLocal(new T.Vector3(x, y, z)),
          });
        }
  }
  corners("Base", mac);
  corners("Lid", hinge);
  const point = new T.Vector3();
  const demo = document.querySelector(".demo");
  const frame = demo.querySelector(".showcase");
  const title = document.querySelector(".title");
  const cta = document.querySelector(".hero-actions");
  const replay = document.querySelector(".replay");
  const nav = document.querySelector("header");

  let yaw = 0,
    pitch = 0,
    drag,
    raf;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let opening = reduce.matches || scrollY > 2 ? 0 : 1,
    progress = 0;
  let lamp = 1 - opening;
  const rest = 0.183,
    closed = pivotAngle + Math.PI / 2;
  let width, height, layout;
  function render() {
    if (!width || !height) return;
    const p = progress;
    const enter = smoothstep(p, 0, 0.407);
    const settle = smoothstep(p, 0.364, 0.73);
    // One turn from the opening angle to face-on. The hinge moves independently.
    const turn = smoothstep(p, 0, 0.715);
    const rotation = (1 - settle) * yaw;
    const fold = opening * (1 - smoothstep(p, 0, 0.32));
    const wake = smoothstep(1 - fold, 0.27, 0.82);
    const power = Math.max(lamp, smoothstep(p, 0, 0.15));
    scene.environmentIntensity = 0.008 + 0.792 * power;
    spot.intensity = power * (66 + 65 * fold);
    floor.material.uniforms.power.value = power;
    canvas.style.opacity = 0.05 + 0.95 * Math.sqrt(power);
    mac.rotation.y = -0.54 * (1 - turn) + rotation;
    hinge.rotation.x = lerp(lerp(rest, pivotAngle, settle), closed, fold);
    screen.material.color.setScalar(wake);
    gloss.value = -0.09 + turn * 1.7 + rotation * 0.74 - fold * 0.55;
    lighting.intensity.value = wake * (1 - 0.4 * settle);
    lighting.sweep.value = enter * 1.4 - fold * 0.5 + rotation;
    scene.environmentRotation.y =
      -0.16 + 0.64 * enter - 0.15 * settle + 0.55 * fold;
    const tilt = (0.145 + pitch) * (1 - settle) + 0.2 * fold;
    const focusZ = panel.z * settle;
    const focusY = lerp(1.89, panel.y, settle) - 1.82 * fold;
    const distance = lerp(18, 12, enter);
    camera.position.set(
      0,
      focusY + distance * Math.sin(tilt),
      focusZ + distance * Math.cos(tilt),
    );
    camera.lookAt(0, focusY, focusZ);
    camera.updateMatrixWorld();
    mac.updateMatrixWorld();

    // Project the corners before choosing a lens. Divide by each corner's
    // own depth, including the front lip nearest the viewer during a drag.
    let left = Infinity,
      right = -Infinity,
      bottom = Infinity,
      top = -Infinity;
    for (const corner of hull) {
      point
        .copy(corner.local)
        .applyMatrix4(corner.parent.matrixWorld)
        .applyMatrix4(camera.matrixWorldInverse);
      const scale = -distance / point.z;
      left = Math.min(left, point.x * scale);
      right = Math.max(right, point.x * scale);
      top = Math.max(top, point.y * scale);
      bottom = Math.min(bottom, point.y * scale);
    }
    const lift = smoothstep(p, 0, 0.24);
    const safeTop =
      lerp(layout.titleBottom, layout.navBottom, lift) + layout.pad;
    const safeBottom =
      lerp(layout.buttonTop, height, smoothstep(p, 0, 0.14)) - layout.pad;
    const available = Math.max(1, safeBottom - safeTop);
    const pixels = Math.min(
      (width - 2 * layout.pad) / (right - left),
      available / (top - bottom),
      height / lerp(7.86, 4.65, enter),
      width / lerp(7.5, 6.35, enter),
    );
    const cx = (left + right) / 2,
      cy = (top + bottom) / 2;
    camera.fov =
      (2 * Math.atan(height / (2 * distance * pixels)) * 180) / Math.PI;
    const offsetY = (height - safeTop - safeBottom) / 2 - cy * pixels;
    camera.setViewOffset(width, height, cx * pixels, offsetY, width, height);
    haze(spot, power * (1 - 0.78 * enter), width / height);
    renderer.render(scene, camera);

    // At the head-on pose the live window and the native poster share the
    // same rect. Dissolve the enclosure first, then enlarge only the film.
    const expand = smoothstep(p, 0.8, 0.978);
    const factor = lerp((panelWidth * pixels) / layout.filmWidth, 1, expand);
    const dy = (height / 2 - offsetY - layout.filmY) * (1 - expand);
    frame.style.transform =
      p >= 0.978 || reduce.matches
        ? ""
        : `translateY(${dy}px) scale(${factor})`;
  }
  function resize() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    if (!width || !height) return;
    layout = {
      filmWidth: frame.offsetWidth,
      filmY:
        demo.querySelector(".cinema").getBoundingClientRect().top -
        stage.getBoundingClientRect().top +
        frame.offsetHeight / 2,
      titleBottom: title.offsetTop + title.offsetHeight,
      buttonTop: cta.offsetTop,
      navBottom: nav.offsetHeight,
      pad: clamp(Math.min(width, height) * 0.032, 10, 32),
    };
    renderer.setPixelRatio(
      Math.min(
        Math.max(1.4, devicePixelRatio),
        2,
        Math.sqrt(4200000 / (width * height)),
      ),
    );
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    render();
  }
  resize();
  stage.replaceChildren(canvas);
  const observer = new ResizeObserver(resize);
  for (const el of [
    stage,
    frame,
    title,
    cta,
    nav,
    demo.querySelector(".caption"),
  ])
    observer.observe(el);
  // Start the clock only after the first closed frame has been rendered.
  // Limit the time step so texture upload or a sleeping tab cannot skip the lift.
  let animation;
  function openLid(rewind = false) {
    cancelAnimationFrame(animation);
    replay.disabled = true;
    // The closed silhouette sits in darkness before one soft key and
    // its reflection fade up together. The hinge waits for the light.
    let elapsed = rewind ? -1160 : 0,
      then;
    function reveal(now) {
      elapsed += Math.min(now - (then ?? now), 92);
      then = now;
      const skip = reduce.matches || progress >= 0.32;
      lamp = skip
        ? 1
        : elapsed < 0
          ? 1 - smoothstep(elapsed, -610, 0)
          : smoothstep(elapsed, 160, 1690);
      opening = skip
        ? 0
        : elapsed < 0
          ? smoothstep(elapsed, -1160, -260)
          : 1 - smoothstep(elapsed, 1820, 3900);
      render();
      if (!skip && elapsed < 3900) {
        animation = requestAnimationFrame(reveal);
      } else {
        replay.disabled = false;
      }
    }
    animation = requestAnimationFrame(reveal);
  }
  replay.hidden = false;
  replay.onclick = () => openLid(true);
  if (opening) openLid();
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    cancelAnimationFrame(raf);
    drag = { x: e.clientX, y: e.clientY, yaw, pitch };
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (drag && e.isPrimary) {
      yaw = clamp(drag.yaw + (e.clientX - drag.x) * 0.006, -1.22, 1.55);
      pitch = clamp(drag.pitch + (e.clientY - drag.y) * 0.003, -0.08, 0.41);
      render();
    }
  };
  canvas.onlostpointercapture = () => {
    drag = null;
    function restore() {
      yaw *= reduce.matches ? 0 : 0.86;
      pitch *= reduce.matches ? 0 : 0.86;
      render();
      if (Math.abs(yaw) + Math.abs(pitch) > 0.0001)
        raf = requestAnimationFrame(restore);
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
