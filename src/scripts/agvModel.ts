// 3D model of the Bekaert AGV, built from the workshop footage. Only the rover
// is drawn, on a transparent canvas, so it can sit on top of the page.
// Loaded on demand by AgvScene.astro. Units are decimetres; it faces +z.
import {
  BoxGeometry, CanvasTexture, CapsuleGeometry, CatmullRomCurve3, Color, CylinderGeometry,
  DirectionalLight, ExtrudeGeometry, Group, MathUtils, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, Path, PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, ShapeGeometry,
  Scene, ShadowMaterial, Shape, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector3, WebGLRenderer,
  ACESFilmicToneMapping,
} from 'three';
import type { BufferGeometry, Material, MeshStandardMaterialParameters } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type PartId = 'camera' | 'battery' | 'control' | 'drive';

export interface AgvModel {
  focus(part: PartId | null): void;
  driveIn(): void;
  /** Put the rover on its tape loop (true) or park it again (false). */
  drive(on: boolean): void;
  /** Throttle and steering, each -1 to 1. Both at 0 hands back to the line follower. */
  steer(throttle: number, turn: number): void;
  rotate(dYaw: number, dPitch: number): void;
  /** Lean the view towards the cursor; both values run from -0.5 to 0.5. */
  look(x: number, y: number): void;
}

const WHEEL_R = 0.76; // 152 mm wheels
const DECK = 1.42; // height of the deck
const START = -8; // where the drive-in begins; the rover fades in as it sets off
const DRIVE_MS = 1900;

// Driving. The loop is an ellipse of tape around the parked spot.
const LOOP = { x: 4.7, z: 4.4 };
const LIMIT = 6; // how far from the middle a visitor can drive
const TOP_SPEED = 4.2;
const TOP_TURN = 1.7; // radians a second
const HALF_TRACK = 2.72;
const HANDBACK_MS = 1500; // idle time before the line follower takes over

interface View { yaw: number; pitch: number; dist: number; y: number }
const HOME: View = { yaw: 0.78, pitch: 0.3, dist: 21, y: 3.3 };
const DRIVE_VIEW: View = { yaw: 0.35, pitch: 0.62, dist: 35, y: 2.1 };
const VIEWS: Record<PartId, View> = {
  camera: { yaw: 0.45, pitch: 0.12, dist: 16.5, y: 4.4 },
  battery: { yaw: 0.6, pitch: 0.62, dist: 16.5, y: 3.1 },
  control: { yaw: 2.55, pitch: 0.7, dist: 16.5, y: 3.1 },
  drive: { yaw: 1.25, pitch: 0.14, dist: 16.5, y: 3.3 },
};

function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const labelTexture = () => canvasTexture(512, 360, (g) => {
  g.fillStyle = '#17191d'; g.fillRect(0, 0, 512, 360);
  g.fillStyle = '#e6502c'; g.font = '700 44px sans-serif'; g.fillText('LiFePO4', 32, 72);
  g.fillStyle = '#f1efe9'; g.font = '800 116px sans-serif'; g.fillText('30 Ah', 28, 200);
  g.font = '500 40px sans-serif'; g.fillText('12.8 V battery', 32, 266);
  g.fillStyle = '#8b8f97'; g.fillRect(32, 300, 448, 4);
});

const blobTexture = () => canvasTexture(256, 256, (g) => {
  const r = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  r.addColorStop(0, 'rgba(0,0,0,.62)'); r.addColorStop(0.55, 'rgba(0,0,0,.34)'); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, 256, 256);
});

/** Side plate of the wheel: swept teeth around the rim and bolt holes inside. */
function wheelPlate() {
  const s = new Shape();
  const n = 12, w = (Math.PI * 2) / n;
  const p = (r: number, a: number): [number, number] => [Math.cos(a) * r, Math.sin(a) * r];
  s.moveTo(...p(0.7, 0));
  for (let i = 0; i < n; i++) {
    const a = i * w;
    s.lineTo(...p(0.71, a + w * 0.34));
    s.quadraticCurveTo(...p(0.6, a + w * 0.5), ...p(0.5, a + w * 0.6));
    s.quadraticCurveTo(...p(0.5, a + w * 0.78), ...p(0.7, a + w));
  }
  for (let i = 0; i < 6; i++) {
    const h = new Path();
    const [x, y] = p(0.36, (i / 6) * Math.PI * 2);
    h.absarc(x, y, 0.035, 0, Math.PI * 2);
    s.holes.push(h);
  }
  return new ExtrudeGeometry(s, { depth: 0.045, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1, curveSegments: 6 });
}

/** A tray wall with the long ventilation slot cut through it. */
function slottedWall(len: number, height: number) {
  const s = new Shape();
  s.moveTo(-len / 2, 0); s.lineTo(len / 2, 0); s.lineTo(len / 2, height); s.lineTo(-len / 2, height);
  const h = new Path();
  h.moveTo(-len * 0.36, height * 0.42); h.lineTo(len * 0.36, height * 0.42);
  h.lineTo(len * 0.36, height * 0.62); h.lineTo(-len * 0.36, height * 0.62);
  s.holes.push(h);
  const g = new ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: false });
  g.translate(0, 0, -0.035);
  return g;
}

function buildRover() {
  const rover = new Group();
  // Every part owns its materials, so one part can light up on its own.
  const parts: Record<PartId, MeshStandardMaterial[]> = { camera: [], battery: [], control: [], drive: [] };
  const mat = (color: string, part?: PartId, o: MeshStandardMaterialParameters = {}) => {
    const m = new MeshStandardMaterial({ color, roughness: 0.55, ...o });
    if (part) parts[part].push(m);
    return m;
  };
  const metal = { metalness: 0.9, roughness: 0.32 };
  const add = (geo: BufferGeometry, m: Material | Material[], x = 0, y = 0, z = 0, parent: Group = rover) => {
    const mesh = new Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const box = (w: number, h: number, d: number, r = 0.03) => new RoundedBoxGeometry(w, h, d, 3, r);
  const cable = (pts: number[][], m: Material, r = 0.035, parent = rover) =>
    add(new TubeGeometry(new CatmullRomCurve3(pts.map(([x, y, z]) => new Vector3(x, y, z))), 40, r, 8), m, 0, 0, 0, parent);

  // --- Chassis: aluminium channel, white deck, cross-head bolts
  const alu = mat('#c3c7ca', undefined, metal);
  for (const x of [-1.95, 1.95]) add(box(0.2, 0.42, 5.7), alu, x, 1.14, 0);
  for (const z of [-2.75, 2.75]) add(box(4.1, 0.42, 0.2), alu, 0, 1.14, z);
  for (const z of [-0.9, 0.9]) add(box(3.8, 0.2, 0.24), alu, 0, 1.12, z);
  add(box(4.05, 0.1, 5.85, 0.04), mat('#f3f1ec', undefined, { roughness: 0.7 }), 0, DECK, 0);
  const bolt = mat('#8b8f93', undefined, metal);
  for (const x of [-1.85, 1.85]) for (const z of [-2.7, -0.9, 0.9, 2.7]) {
    add(new CylinderGeometry(0.07, 0.07, 0.05, 6), bolt, x, DECK + 0.07, z);
    add(new CylinderGeometry(0.03, 0.03, 0.16, 8), bolt, x, DECK + 0.13, z);
  }

  // --- Wheels, axles, motors
  const silver = mat('#d3d6d8', 'drive', { metalness: 0.85, roughness: 0.36 });
  const green = mat('#1f5a45', 'drive', { roughness: 0.8 });
  const dark = mat('#3c3f43', 'drive', { metalness: 0.7, roughness: 0.42 });
  const steel = mat('#aeb3b7', 'drive', metal);
  const plate = wheelPlate();
  const roller = new CapsuleGeometry(0.115, 0.4, 5, 12);
  const wheels: Group[] = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const w = new Group();
    w.position.set(sx * 2.72, WHEEL_R, sz * 2.15);
    for (const side of [-0.27, 0.22]) add(plate, silver, side, 0, 0, w).rotation.y = Math.PI / 2;
    add(new CylinderGeometry(0.5, 0.5, 0.42, 28), dark, 0, 0, 0, w).rotation.z = Math.PI / 2;
    add(new CylinderGeometry(0.17, 0.2, 0.68, 24), steel, 0, 0, 0, w).rotation.z = Math.PI / 2;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.52;
      add(new CylinderGeometry(0.035, 0.035, 0.62, 8), steel, 0, Math.sin(a) * 0.29, Math.cos(a) * 0.29, w).rotation.z = Math.PI / 2;
    }
    for (let i = 0; i < 14; i++) {
      const arm = new Group();
      arm.rotation.x = (i / 14) * Math.PI * 2;
      add(roller, green, 0, WHEEL_R - 0.115, 0, arm).rotation.set(0, sx * sz * 0.5, Math.PI / 2, 'YXZ');
      w.add(arm);
    }
    rover.add(w);
    wheels.push(w);
    add(new CylinderGeometry(0.1, 0.1, 0.9, 16), steel, sx * 2.2, WHEEL_R, sz * 2.15).rotation.z = Math.PI / 2;
    add(new CylinderGeometry(0.29, 0.29, 0.5, 28), steel, sx * 1.6, WHEEL_R, sz * 2.15).rotation.z = Math.PI / 2;
    add(new CylinderGeometry(0.33, 0.33, 0.85, 28), dark, sx * 0.95, WHEEL_R, sz * 2.15).rotation.z = Math.PI / 2;
    add(box(0.12, 0.62, 0.72), alu, sx * 1.88, 0.92, sz * 2.15);
  }

  // --- Batteries: one along the deck, one across it
  const orange = mat('#e2461f', 'battery', { roughness: 0.42 });
  const label = mat('#ffffff', 'battery', { map: labelTexture(), roughness: 0.5 });
  const yellow = mat('#f0b81e', 'battery');
  const wireR = mat('#c0241b', 'battery', { roughness: 0.45 });
  const wireK = mat('#1c1c1e', 'battery', { roughness: 0.45 });
  const battery = (x: number, z: number, turn: number) => {
    const b = new Group();
    b.position.set(x, DECK + 0.05, z);
    b.rotation.y = turn;
    add(box(1.9, 1.42, 0.92, 0.06), orange, 0, 0.71, 0, b);
    for (const f of [1, -1]) {
      const l = add(new PlaneGeometry(1.5, 1.06), label, 0, 0.72, f * 0.463, b);
      l.rotation.y = f > 0 ? 0 : Math.PI;
      l.castShadow = false;
    }
    cable([[-0.5, 1.42, 0], [-0.42, 1.62, 0.1], [0.1, 1.66, 0.3], [0.42, 1.3, 0.56], [0.45, 0.95, 0.56]], wireR, 0.04, b);
    cable([[-0.3, 1.42, 0], [-0.2, 1.56, 0.12], [0.2, 1.6, 0.32], [0.5, 1.28, 0.56], [0.52, 0.95, 0.56]], wireK, 0.04, b);
    add(box(0.24, 0.26, 0.13, 0.02), yellow, 0.485, 0.84, 0.56, b);
    rover.add(b);
  };
  battery(-1.0, 0.72, -Math.PI / 2);
  battery(0.72, 0.42, 0);

  // --- Control tray: controller plus one driver per motor
  const tray = mat('#f8f7f3', 'control', { roughness: 0.62 });
  const T = -1.65, H = 0.78;
  add(box(2.9, 0.07, 1.95, 0.02), tray, 0, DECK + 0.09, T);
  for (const z of [-0.95, 0.95]) add(slottedWall(2.9, H), tray, 0, DECK + 0.05, T + z);
  for (const x of [-1.42, 1.42]) add(slottedWall(1.9, H), tray, x, DECK + 0.05, T).rotation.y = Math.PI / 2;
  const chip = mat('#1d1f23', 'control', { roughness: 0.4 });
  const y0 = DECK + 0.2;
  add(box(1.0, 0.05, 0.72, 0.015), mat('#0f6d5a', 'control', { roughness: 0.4 }), -0.78, y0, T - 0.42);
  add(box(0.34, 0.09, 0.34, 0.01), chip, -0.78, y0 + 0.07, T - 0.42);
  for (const z of [-0.72, -0.12]) add(new BoxGeometry(0.86, 0.13, 0.07), chip, -0.78, y0 + 0.08, T + z);
  add(box(0.26, 0.2, 0.22, 0.01), mat('#c9ccce', 'control', metal), -1.2, y0 + 0.12, T - 0.42);
  const ledBlue = new MeshBasicMaterial({ color: '#8f7bff' });
  const drv = mat('#24398c', 'control', { roughness: 0.4 });
  const fin = mat('#54585e', 'control', metal);
  for (let i = 0; i < 4; i++) {
    const x = 0.15 + (i % 2) * 0.72, z = T - 0.45 + Math.floor(i / 2) * 0.88;
    add(box(0.58, 0.05, 0.68, 0.015), drv, x, y0, z);
    for (let f = 0; f < 5; f++) add(new BoxGeometry(0.03, 0.2, 0.34), fin, x - 0.14 + f * 0.07, y0 + 0.12, z - 0.08);
    add(new CylinderGeometry(0.055, 0.055, 0.2, 14), chip, x + 0.19, y0 + 0.12, z + 0.2);
    add(new BoxGeometry(0.06, 0.04, 0.06), ledBlue, x - 0.18, y0 + 0.05, z + 0.24);
  }
  const loomR = mat('#b5261d', 'control', { roughness: 0.45 }), loomW = mat('#e9e6df', 'control', { roughness: 0.5 });
  for (let i = 0; i < 7; i++) {
    const a = -1.1 + i * 0.3;
    cable([[a, y0 + 0.08, T + 0.5], [a + 0.12, y0 + 0.55 + (i % 3) * 0.12, T + 0.15], [a + 0.42, y0 + 0.5, T - 0.2], [a + 0.55, y0 + 0.12, T - 0.5]], i % 3 ? loomR : loomW, 0.022);
  }
  cable([[0.4, y0 + 0.2, T + 0.6], [0.5, y0 + 1.0, T + 1.05], [0.3, DECK + 1.85, 0.0], [0.25, DECK + 1.5, 0.35]], loomR);
  cable([[-0.6, y0 + 0.2, T + 0.6], [-0.8, y0 + 1.05, T + 1.0], [-0.95, DECK + 1.9, 0.0], [-1.0, DECK + 1.5, 0.3]], wireK);

  // --- Mast: slotted aluminium extrusion with the hooded camera on top
  const M = 2.5, top = 6.9;
  const rail = mat('#c6cacd', 'camera', metal);
  const blk = mat('#1e1f22', 'camera', { roughness: 0.5 });
  const groove = mat('#5c6064', 'camera', metal);
  const len = top - DECK;
  add(box(0.3, len, 0.3, 0.02), rail, 0, DECK + len / 2, M);
  for (const [x, z] of [[0.146, 0], [-0.146, 0], [0, 0.146], [0, -0.146]])
    add(new BoxGeometry(x ? 0.012 : 0.07, len, z ? 0.012 : 0.07), groove, x * 1.01, DECK + len / 2, M + z * 1.01);
  for (const x of [-0.27, 0.27]) add(box(0.24, 0.3, 0.3, 0.02), blk, x, DECK + 0.2, M);

  const head = new Group();
  head.position.set(0, top, M + 0.12);
  rover.add(head);
  // Hood: a tall square housing, open at the top
  const hood = new Shape();
  hood.moveTo(-0.52, -0.52); hood.lineTo(0.52, -0.52); hood.lineTo(0.52, 0.52); hood.lineTo(-0.52, 0.52);
  const bore = new Path();
  bore.absarc(0, 0, 0.41, 0, Math.PI * 2);
  hood.holes.push(bore);
  add(new ExtrudeGeometry(hood, { depth: 1.55, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 28 }), blk, 0, 0.1, 0, head).rotation.x = -Math.PI / 2;
  add(new CylinderGeometry(0.4, 0.4, 0.06, 28), blk, 0, 0.16, 0, head);
  const eye = new Group(); // the camera itself looks 45 degrees down
  eye.position.set(0, 0.08, 0.5);
  eye.rotation.x = Math.PI / 4;
  head.add(eye);
  add(box(0.56, 0.5, 0.24), blk, 0, 0, 0, eye);
  add(new CylinderGeometry(0.17, 0.19, 0.2, 28), groove, 0, 0, 0.2, eye).rotation.x = Math.PI / 2;
  add(new TorusGeometry(0.15, 0.025, 10, 28), rail, 0, 0, 0.3, eye);
  add(new CylinderGeometry(0.13, 0.13, 0.02, 28), mat('#16324a', 'camera', { roughness: 0.05, metalness: 0.6 }), 0, 0, 0.3, eye).rotation.x = Math.PI / 2;
  add(box(0.2, 0.34, 0.02, 0.005), mat('#f08a1d', 'camera', { roughness: 0.4 }), 0, -0.3, 0.3, head);
  cable([[-0.3, 0.1, -0.2], [-0.5, -0.7, -0.15], [-0.42, -1.9, -0.1], [-0.4, -2.7, -0.1]], blk, 0.035, head);
  add(box(0.3, 0.5, 0.14), blk, -0.4, -2.9, -0.1, head);
  cable([[-0.4, top - 3.1, M], [-0.62, 3.1, M - 0.1], [-0.95, DECK + 0.4, M - 0.1], [-1.5, DECK + 0.1, 1.9], [-1.65, DECK + 0.1, 0], [-1.2, DECK + 0.3, T + 1.1]], loomW, 0.03);

  return { rover, wheels, parts };
}

export function createAgvModel(canvas: HTMLCanvasElement, opts: { still: boolean }): AgvModel {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.75;
  pmrem.dispose();
  const key = new DirectionalLight('#fff4e4', 2.6);
  key.position.set(5, 12, 9);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 7, bottom: -6, near: 1, far: 30 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 4;
  const rim = new DirectionalLight('#ffd9b8', 1.6);
  rim.position.set(-8, 6, -7);
  const cam = new PerspectiveCamera(30, 1, 1, 90);
  scene.add(rim);

  const { rover, wheels, parts } = buildRover();
  // Lights and shadow travel with the rover, so it looks the same all the way in.
  const rig = new Group();
  rig.add(rover, key, key.target);
  const blob = new Mesh(new PlaneGeometry(7.2, 7.4), new MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.01;
  const cast = new Mesh(new PlaneGeometry(12, 12), new ShadowMaterial({ opacity: 0.28 }));
  cast.rotation.x = -Math.PI / 2;
  cast.position.y = 0.02;
  cast.receiveShadow = true;
  rig.add(blob, cast);
  scene.add(rig);
  rover.rotation.order = 'YXZ';

  const ring = new Shape();
  ring.absellipse(0, 0, LOOP.x + 0.28, LOOP.z + 0.28, 0, Math.PI * 2);
  const inner = new Path();
  inner.absellipse(0, 0, LOOP.x - 0.28, LOOP.z - 0.28, 0, Math.PI * 2);
  ring.holes.push(inner);
  const tapeMat = new MeshStandardMaterial({ color: '#e3a500', roughness: 0.85, transparent: true, opacity: 0, depthWrite: false });
  const tape = new Mesh(new ShapeGeometry(ring, 96), tapeMat);
  tape.rotation.x = -Math.PI / 2;
  tape.position.y = 0.005;
  tape.renderOrder = -1; // under the rover's shadow
  tape.visible = false;
  scene.add(tape);

  let visible = false;
  let frame = 0;
  let last = 0;
  let driveT = opts.still ? 1 : 0;
  let glowNow = 0;
  let active: PartId | null = null;
  let driving = false;
  let lap = 1; // direction round the loop
  let idle = 0;
  const pose = { x: 0, z: 0, h: 0, v: 0, w: 0 };
  const stick = { throttle: 0, turn: 0 };
  const now: View = { ...HOME };
  let goal: View = { ...HOME };
  const lean = { x: 0, y: 0 };
  const leanTo = { x: 0, y: 0 };
  const glow = new Color('#e55934');
  for (const id of Object.keys(parts) as PartId[]) for (const m of parts[id]) { m.emissive = glow; m.emissiveIntensity = 0; }

  const spin = [0, 0]; // how far the wheels on each side have turned
  const move = (dt: number) => {
    let v = stick.throttle * TOP_SPEED;
    let w = stick.turn * TOP_TURN;
    idle = v || w ? 0 : idle + dt * 1000;
    if (!opts.still && idle > HANDBACK_MS) {
      // Line follower: aim for a point on the tape a little way ahead.
      const at = Math.atan2(pose.z / LOOP.z, pose.x / LOOP.x);
      if (idle - dt * 1000 <= HANDBACK_MS) {
        const along = -LOOP.x * Math.sin(at) * Math.sin(pose.h) + LOOP.z * Math.cos(at) * Math.cos(pose.h);
        lap = along < 0 ? -1 : 1;
      }
      const ahead = at + lap * 0.5;
      const want = Math.atan2(LOOP.x * Math.cos(ahead) - pose.x, LOOP.z * Math.sin(ahead) - pose.z);
      const err = Math.atan2(Math.sin(want - pose.h), Math.cos(want - pose.h));
      w = MathUtils.clamp(err * 2.4, -TOP_TURN, TOP_TURN);
      v = TOP_SPEED * 0.75 * Math.max(0.15, Math.cos(err));
    }
    // The motors take a moment to reach the speed asked of them.
    const k = 1 - Math.exp(-5 * dt);
    pose.v += (v - pose.v) * k;
    pose.w += (w - pose.w) * k;
    pose.h += pose.w * dt;
    pose.x += Math.sin(pose.h) * pose.v * dt;
    pose.z += Math.cos(pose.h) * pose.v * dt;
    const far = Math.hypot(pose.x, pose.z);
    if (far > LIMIT) { pose.x *= LIMIT / far; pose.z *= LIMIT / far; }
    // Turning on the spot runs the two sides in opposite directions.
    spin[0] += ((pose.v + pose.w * HALF_TRACK) * dt) / WHEEL_R;
    spin[1] += ((pose.v - pose.w * HALF_TRACK) * dt) / WHEEL_R;
  };

  const draw = () => {
    const e = 1 - (1 - driveT) ** 3;
    const z = START * (1 - e);
    rig.position.set(pose.x, 0, pose.z + z);
    rover.rotation.y = blob.rotation.z = pose.h;
    canvas.style.opacity = String(Math.min(1, driveT * 5));
    wheels.forEach((w, i) => { w.rotation.x = z / WHEEL_R + spin[i < 2 ? 0 : 1]; });
    // The nose dips slightly as it brakes to a stop.
    rover.rotation.x = driveT > 0.72 && driveT < 1 ? Math.sin(((driveT - 0.72) / 0.28) * Math.PI) * 0.012 : 0;
    const yaw = now.yaw - lean.x * 0.9;
    const pitch = MathUtils.clamp(now.pitch + lean.y * 0.25, 0.04, 1.4);
    const c = Math.cos(pitch) * now.dist;
    cam.position.set(Math.sin(yaw) * c, now.y + Math.sin(pitch) * now.dist, Math.cos(yaw) * c);
    cam.lookAt(0, now.y, 0);
    renderer.render(scene, cam);
  };

  const tick = (t: number) => {
    frame = 0;
    const dt = MathUtils.clamp((t - last) / 1000, 0, 0.05);
    last = t;
    if (driveT < 1) driveT = Math.min(1, driveT + (dt * 1000) / DRIVE_MS);
    const k = 1 - Math.exp(-6 * dt);
    let rest = 0;
    if (driving) move(dt);
    const ink = driving ? 1 : 0;
    tapeMat.opacity = MathUtils.lerp(tapeMat.opacity, ink, k);
    tape.visible = tapeMat.opacity > 0.01;
    rest += Math.abs(tapeMat.opacity - ink);
    for (const key of ['yaw', 'pitch', 'dist', 'y'] as const) {
      now[key] = MathUtils.lerp(now[key], goal[key], k);
      rest += Math.abs(goal[key] - now[key]);
    }
    for (const a of ['x', 'y'] as const) {
      lean[a] = MathUtils.lerp(lean[a], leanTo[a], k * 0.7);
      rest += Math.abs(leanTo[a] - lean[a]);
    }
    const g = active ? 0.16 : 0;
    glowNow = MathUtils.lerp(glowNow, g, k);
    rest += Math.abs(glowNow - g);
    for (const id of Object.keys(parts) as PartId[]) for (const m of parts[id]) m.emissiveIntensity = id === active ? glowNow : 0;
    draw();
    if (visible && (driving || driveT < 1 || rest > 0.002)) frame = requestAnimationFrame(tick);
  };
  const wake = () => {
    if (frame || !visible || document.hidden) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    // Wide scene: text on the left, rover on the right. Narrow scene: centred.
    cam.fov = 30;
    if (w >= 700) {
      cam.fov = 30 * Math.max(1, (1.35 * h) / w); // step back on tablets
      cam.setViewOffset(w, h, -w * 0.23, 0, w, h);
    } else {
      cam.clearViewOffset();
      cam.fov = 30 / Math.min(1, (w / h) * 1.12);
    }
    cam.updateProjectionMatrix();
    draw();
  };
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) wake();
    else { cancelAnimationFrame(frame); frame = 0; }
  }, { threshold: 0.3 }).observe(canvas);
  document.addEventListener('visibilitychange', wake);
  resize();

  return {
    focus(part) {
      active = part;
      glowNow = 0;
      const v = part ? VIEWS[part] : HOME;
      // Take the short way round from wherever the visitor has spun it to.
      goal = { ...v, yaw: v.yaw + Math.round((goal.yaw - v.yaw) / (Math.PI * 2)) * Math.PI * 2 };
      wake();
    },
    drive(on) {
      if (on === driving) return;
      driving = on;
      stick.throttle = stick.turn = 0;
      if (on) {
        this.look(0, 0);
        driveT = 1;
        idle = HANDBACK_MS - 400; // sets off by itself almost at once
        goal = { ...DRIVE_VIEW, yaw: DRIVE_VIEW.yaw + Math.round((goal.yaw - DRIVE_VIEW.yaw) / (Math.PI * 2)) * Math.PI * 2 };
        wake();
      } else {
        Object.assign(pose, { x: 0, z: 0, h: 0, v: 0, w: 0 });
        spin[0] = spin[1] = 0;
        if (opts.still) this.focus(null);
        else this.driveIn();
      }
    },
    steer(throttle, turn) {
      stick.throttle = throttle;
      stick.turn = turn;
      wake();
    },
    driveIn() {
      this.focus(null);
      driveT = 0;
      wake();
    },
    look(x, y) {
      leanTo.x = driving ? 0 : x;
      leanTo.y = driving ? 0 : y;
      wake();
    },
    rotate(dYaw, dPitch) {
      goal.yaw += dYaw;
      goal.pitch = MathUtils.clamp(goal.pitch + dPitch, 0.04, 1.35);
      wake();
    },
  };
}
