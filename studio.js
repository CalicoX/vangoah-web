import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";

// Long softboxes reflected in the machined edges, on a black cyclorama.
// Intensities here are linear radiance, not sRGB display values.
export function lightStudio(renderer, scene) {
  const env = new T.Scene();
  const plane = new T.PlaneGeometry();
  function panel(x, y, z, w, h, tint, power) {
    const material = new T.MeshBasicMaterial({
      color: new T.Color(tint).multiplyScalar(power),
      side: T.DoubleSide,
    });
    const card = new T.Mesh(plane, material);
    card.position.set(x, y, z);
    card.scale.set(w, h, 1);
    card.lookAt(0, 0, 0);
    env.add(card);
  }
  panel(-6, 7, 3, 5, 9, 0xe9f0ff, 3.8);
  panel(-8, 2, -3, 1.1, 10, 0xacc6ff, 21);
  panel(3, 6, -8, 8, 1.4, 0xd8e6ff, 6.5);
  panel(7, 1, -4, 1.1, 9, 0xffe2cb, 15);
  panel(6, 0.2, 6, 2, 7, 0xbbc9ff, 3.8);
  panel(-3, -1, 9, 1.4, 7, 0xe1edff, 3.2);
  panel(0, -6, 5, 12, 1.2, 0x7096e3, 1);
  panel(0, -0.25, 8, 10, 0.25, 0xeef5ff, 6);
  panel(-6, 0, 6, 1, 6.5, 0xf7f9ff, 5);
  panel(2, -4, 6, 6, 1.2, 0x828da7, 2);
  panel(-3, 0.5, -7, 4.5, 1.3, 0xd0e2ff, 0.95);
  const generator = new T.PMREMGenerator(renderer);
  scene.environment = generator.fromScene(env, 0, 0.1, 40, {
    size: 128,
  }).texture;
  const key = new T.SpotLight(0xf0f4ff, 0, 18, 0.81, 0.92, 2);
  key.position.set(-5.5, 7.6, -1.2);
  key.target.position.set(-0.45, 0, 0.25);
  scene.add(key, key.target);
  generator.dispose();
  plane.dispose();
  env.children.forEach((card) => card.material.dispose());
  return key;
}

// Trackpad, shell, recessed key well, keycaps and chamfers are separate
// surfaces in this GLB. Keep the baked key legends, vents and connectors.
const finishes = {
  lmWQsEjxpsebDlK: [0x595b60, 0.92, 0.335],
  iyDJFXmHelnMTbD: [0x45464d, 0.81, 0.46],
  eJObPwhgFzvfaoZ: [0x090a0c, 0.18, 0.85],
  nDsMUuDKliqGFdU: [0x09090b, 0.52, 0.55],
  CRQixVLpahJzhJc: [0x383d46, 0.88, 0.32],
  YYwBgwvcyZVOOAA: [0x797f8a, 0.93, 0.235],
  WnHKXHhScfUbJQi: [0x08080a, 0.05, 0.65],
  LpqXZqhaGCeSzdu: [0x505461, 0.85, 0.31],
  zhGRTuGrQoJflBD: [0x42464e, 0.9, 0.38],
};
// Simulate light from the display hitting the deck. Sample blurred levels
// of the actual screen texture so the spill follows the picture.
function deckFinish(material, light, strength) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.displayTex = light.texture;
    shader.uniforms.displayLevel = light.intensity;
    shader.uniforms.softboxSweep = light.sweep;
    shader.uniforms.gain = { value: strength };
    shader.vertexShader =
      "varying vec3 vLocal;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n vLocal = position;",
      );
    shader.fragmentShader =
      `
      varying vec3 vLocal;
      uniform sampler2D displayTex;
      uniform float displayLevel, softboxSweep, gain;
    ` +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
      float lift = smoothstep(.026,.034,vLocal.y);
      float along = clamp(vLocal.z*.72+.5,0.,1.);
      vec2 uv=vec2(vLocal.x*.455+.5,along*.58+.14);
      vec3 spill=textureLod(displayTex,uv,7.4+along).rgb;
      float edge=exp(-abs(vLocal.x+.71-.54*softboxSweep+vLocal.z*.29)*3.);
      float key=exp(-abs(vLocal.x-.81-.72*softboxSweep+vLocal.z*.25)*5.);
      vec3 accent=vec3(.605,.78,1.)*edge+vec3(1.,.87,.765)*key;
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))));

      vec3 light=spill*(.235-.21*along)*displayLevel+accent*.092;
      float chamfer = smoothstep(.981,.999,abs(vLocal.x));
      lift *= .6+.65*along;
      float rim=exp(-abs(vLocal.z-.706)*600.);
      outgoingLight *= 1.-.358*lift;
      outgoingLight += gain*(rim*.34 + chamfer*.47)*accent*lift;
      outgoingLight += gain*.05*exp(-abs(vLocal.x+.95-.8*softboxSweep)*4.)*vec3(.68,.8,1.)*(1.-lift);

      outgoingLight+=gain*lift*light;
      outgoingLight*=.95+.1*grain;
      #include <opaque_fragment>`,
      );
  };
}
export function finishDevice(device, map) {
  const lighting = {
    texture: { value: map },
    intensity: { value: 1 },
    sweep: { value: 0 },
  };
  const applied = new Set();
  const lid = device.getObjectByName("Lid");
  lid.traverse((node) => {
    if (node.material) node.material = node.material.clone();
  });
  device.traverse(({ material: m, parent }) => {
    if (!m || applied.has(m)) return;
    applied.add(m);
    if (m.name === "PaletteMaterial001" && parent !== lid) {
      m.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
          outgoingLight+=diffuseColor.rgb*smoothstep(.75,.99,diffuseColor.r)*.71;
          #include <opaque_fragment>`,
        );
      };
    }
    const finish = finishes[m.name];
    if (!finish) return;
    const [color, metalness, roughness] = finish;
    m.color.setHex(color);
    m.metalness = metalness;
    m.roughness = roughness;
    m.metalnessMap = null;
    m.roughnessMap = null;
    m.normalScale.setScalar(0.1);
    if (m.name === "WnHKXHhScfUbJQi") m.normalScale.setScalar(0.65);
    const strength = {
      lmWQsEjxpsebDlK: 1,
      iyDJFXmHelnMTbD: 0.35,
      WnHKXHhScfUbJQi: 0.085,
    }[m.name];
    if (parent === lid) {
      m.color.setHex(0x8a909c);
      m.roughness = 0.24;
      return;
    }
    if (strength) deckFinish(m, lighting, strength);
  });
  return lighting;
}

// A little atmospheric scatter makes the direction of the soft key legible
// against the black backdrop. The end of the beam tracks the deck in screen
// space; layer 1 stays out of the floor's reflected view.
export function studioHaze(scene, camera) {
  const uniforms = {
    level: { value: 0 },
    aim: { value: new T.Vector2() },
    aspect: { value: 1 },
  };
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: `
      varying vec2 vPoint;
      void main() {
        vPoint=vec2(uv.x,1.-uv.y);
        gl_Position=vec4(position.xy,1.,1.);
      }`,
      fragmentShader: `
      varying vec2 vPoint;
      uniform float level,aspect;
      uniform vec2 aim;
      void main(){
        vec2 stretch=vec2(aspect,1.);
        vec2 lamp=vec2(.052,-.11);
        vec2 u=(vPoint-lamp)*stretch;
        vec2 v=(aim-lamp)*stretch;
        float depth=clamp(dot(u,v)/dot(v,v),0.,1.);
        float lateral=length(u-depth*v);
        float width=.038+.186*depth;
        float beam=exp(-pow(lateral/width,2.0))*exp(-depth*2.6);
        float halo=exp(-length(u*vec2(.96,1.28))*4.1);
        float veil=1.-smoothstep(.63,1.,depth);
        vec3 light=(.079*beam+.029*halo)*vec3(.60,.755,1.);
        gl_FragColor=vec4(light*veil*level*level,1.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = -100;
  sky.layers.set(1);
  camera.layers.enable(1);
  scene.add(sky);
  const at = new T.Vector3();
  return (spot, power, ratio) => {
    at.copy(spot.target.position).project(camera);
    uniforms.aim.value.set(0.5 + 0.5 * at.x, 0.5 - 0.5 * at.y);
    uniforms.level.value = power;
    uniforms.aspect.value = ratio;
  };
}

// A low-resolution planar reflection is enough for smoked, satin glass.
// Mip levels broaden the reflection away from the footprint. The shadow
// and pool are evaluated in deck coordinates so neither floats during drag.
export function floorLight() {
  const shader = {
    name: "SatinFloor",
    uniforms: {
      tDiffuse: { value: null },
      color: { value: null },
      textureMatrix: { value: null },
      power: { value: 0 },
    },
    vertexShader: `
      varying vec2 xy;
      varying vec4 reflection;
      uniform mat4 textureMatrix;
      void main() {
        xy=position.xy;
        reflection=textureMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 xy;
      varying vec4 reflection;
      uniform sampler2D tDiffuse;
      uniform float power;
      void main() {
        vec2 d=abs(xy)-vec2(2.92,1.96);
        float sd=length(max(d,vec2(0.))) + min(max(d.x,d.y),0.) - .17;
        float shadow=smoothstep(.02,.65,sd);
        vec2 p=(xy+vec2(.28,-.18))*vec2(.223,.29);
        float pool=exp(-dot(p,p));
        vec3 tint=mix(vec3(.022,.031,.052),vec3(.027,.024,.026),smoothstep(-4.,4.,xy.x));
        float radius=1.95+smoothstep(.08,1.6,sd)*3.2;
        vec3 mirror=textureLod(tDiffuse,reflection.xy/reflection.w,radius).rgb;
        mirror=min(vec3(.14),mirror)*exp(-2.7*abs(sd))*.20;
        vec3 light=tint*pool*shadow+mirror;
        gl_FragColor=vec4(light,smoothstep(.018,.35,pool)*power);
        #include <colorspace_fragment>
      }`,
  };
  const plane = new Reflector(new T.PlaneGeometry(27, 21), {
    shader,
    textureWidth: 512,
    textureHeight: 320,
    multisample: 0,
  });
  const rt = plane.getRenderTarget();
  rt.texture.generateMipmaps = true;
  rt.texture.minFilter = T.LinearMipmapLinearFilter;
  plane.material.transparent = true;
  plane.material.depthWrite = false;
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = -0.192;
  return plane;
}
