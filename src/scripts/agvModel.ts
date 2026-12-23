// Interactive 3D model of the Bekaert AGV, simplified from the workshop footage.
// Loaded on demand by AgvModel.astro. Units are decimetres; the rover faces +z.
import {
  BoxGeometry, BufferAttribute, CanvasTexture, CapsuleGeometry, CircleGeometry, Color, ConeGeometry,
  CylinderGeometry, DirectionalLight, DoubleSide, ExtrudeGeometry, Group, HemisphereLight,
  MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, PCFSoftShadowMap, PerspectiveCamera,
  RepeatWrapping, Scene, Shape, SRGBColorSpace, TubeGeometry, CatmullRomCurve3, Vector3, WebGLRenderer,
} from 'three';
import type { BufferGeometry, Material } from 'three';

export type PartId = 'camera' | 'battery' | 'control' | 'drive';

export interface AgvModel {
  focus(part: PartId | null): void;
  setPlaying(on: boolean): void;
  rotate(dYaw: number, dPitch: number): void;
}

const FLOOR = 18; // floor diameter, and one full wave of the tape
const WAVE = 0.9; // how far the tape swings to each side
const WHEEL_R = 0.76; // 152 mm wheels
const SPEED = 2.4;

interface View { yaw: number; pitch: number; dist: number; target: Vector3 }
const HOME: View = { yaw: 0.72, pitch: 0.42, dist: 20.5, target: new Vector3(0, 2.75, 0.2) };
const VIEWS: Record<PartId, View> = {
  camera: { yaw: 0.95, pitch: 0.2, dist: 13, target: new Vector3(0, 5.3, 1.6) },
  battery: { yaw: 0.9, pitch: 0.5, dist: 11.5, target: new Vector3(0, 2.1, 0.7) },
  control: { yaw: 2.35, pitch: 0.75, dist: 11.5, target: new Vector3(0, 1.9, -1.4) },
  drive: { yaw: 1.15, pitch: 0.16, dist: 12, target: new Vector3(1.4, 1, 1.2) },
};

const pathX = (z: number) => WAVE * Math.sin((2 * Math.PI * z) / FLOOR);
const pathSlope = (z: number) => ((2 * Math.PI * WAVE) / FLOOR) * Math.cos((2 * Math.PI * z) / FLOOR);

function floorTexture() {
  const S = 1024;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  g.fillStyle = '#d9d2c4';
  g.fillRect(0, 0, S, S);
  g.strokeStyle = '#bdb4a3';
  g.lineWidth = 3;
  const tile = S / 4;
  for (let i = 0; i <= 4; i++) {
    g.beginPath();
    g.moveTo(i * tile, 0); g.lineTo(i * tile, S);
    g.moveTo(0, i * tile); g.lineTo(S, i * tile);
    g.stroke();
  }
  g.strokeStyle = '#f2c62e';
  g.lineWidth = (0.62 / FLOOR) * S;
  g.beginPath();
  for (let y = -20; y <= S + 20; y += 8) {
    const x = S / 2 + (pathX((y / S) * FLOOR) / FLOOR) * S;
    if (y === -20) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.stroke();
  const t = new CanvasTexture(c);
  t.flipY = false;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function labelTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 160;
  const g = c.getContext('2d')!;
  g.fillStyle = '#23262b'; g.fillRect(0, 0, 256, 160);
  g.fillStyle = '#e8e4da'; g.font = '700 54px sans-serif'; g.fillText('30 Ah', 24, 78);
  g.fillStyle = '#ff6b3d'; g.font = '600 28px sans-serif'; g.fillText('LiFePO4 12.8 V', 24, 122);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** Side plate of the wheel: a disc whose rim is cut into swept teeth. */
function wheelPlate() {
  const s = new Shape();
  const n = 12;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const w = (Math.PI * 2) / n;
    const p = (r: number, t: number): [number, number] => [Math.cos(a + w * t) * r, Math.sin(a + w * t) * r];
    if (i === 0) s.moveTo(...p(0.7, 0));
    s.lineTo(...p(0.7, 0.32));
    s.lineTo(...p(0.5, 0.62));
    s.lineTo(...p(0.52, 0.8));
    s.lineTo(...p(0.7, 1));
  }
  return new ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false });
}

export function createAgvModel(canvas: HTMLCanvasElement, opts: { playing: boolean }): AgvModel {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;

  const scene = new Scene();
  const cam = new PerspectiveCamera(30, 1, 0.5, 80);
  scene.add(new HemisphereLight('#fffaf0', '#c9bfad', 1.75));
  const sun = new DirectionalLight('#fff8ec', 1.95);
  sun.position.set(6, 13, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 8, bottom: -7, near: 1, far: 32 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);

  // Floor: the texture scrolls under the rover, so the tape never runs out.
  const floorGeo = new CircleGeometry(FLOOR / 2, 72);
  floorGeo.rotateX(-Math.PI / 2);
  const pos = floorGeo.getAttribute('position');
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = pos.getX(i) / FLOOR + 0.5;
    uv[i * 2 + 1] = pos.getZ(i) / FLOOR;
  }
  floorGeo.setAttribute('uv', new BufferAttribute(uv, 2));
  const floorMap = floorTexture();
  const floor = new Mesh(floorGeo, new MeshStandardMaterial({ map: floorMap, roughness: 0.9 }));
  floor.receiveShadow = true;
  scene.add(floor);

  // Every part owns its materials, so one part can light up on its own.
  const parts: Record<PartId, MeshStandardMaterial[]> = { camera: [], battery: [], control: [], drive: [] };
  const mat = (color: string, part?: PartId, o: { metalness?: number; roughness?: number } = {}) => {
    const m = new MeshStandardMaterial({ color, roughness: 0.6, ...o });
    if (part) parts[part].push(m);
    return m;
  };
  const rover = new Group();
  scene.add(rover);
  const add = (geo: BufferGeometry, m: Material | Material[], x: number, y: number, z: number, parent: Group = rover) => {
    const mesh = new Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // Chassis
  const alu = mat('#b9bdc0', undefined, { metalness: 0.15, roughness: 0.4 });
  const deckY = 1.42;
  for (const x of [-1.85, 1.85]) add(new BoxGeometry(0.28, 0.34, 5.6), alu, x, 1.17, 0);
  for (const z of [-2.65, 0, 2.65]) add(new BoxGeometry(3.6, 0.3, 0.28), alu, 0, 1.17, z);
  add(new BoxGeometry(4.1, 0.12, 5.8), mat('#f4f1ea', undefined, { roughness: 0.75 }), 0, deckY, 0);

  // Wheels and motors
  const silver = mat('#c9ccce', 'drive', { metalness: 0.15, roughness: 0.35 });
  const green = mat('#2f6b4f', 'drive', { roughness: 0.7 });
  const dark = mat('#4a4d50', 'drive', { metalness: 0.15, roughness: 0.5 });
  const plate = wheelPlate();
  const roller = new CapsuleGeometry(0.13, 0.42, 4, 10);
  const wheels: Group[] = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const w = new Group();
    w.position.set(sx * 2.62, WHEEL_R, sz * 2.05);
    for (const side of [-0.28, 0.23]) {
      const p = add(plate, silver, side, 0, 0, w);
      p.rotation.y = Math.PI / 2;
    }
    const hub = add(new CylinderGeometry(0.2, 0.2, 0.72, 20), dark, 0, 0, 0, w);
    hub.rotation.z = Math.PI / 2;
    for (let i = 0; i < 12; i++) {
      const arm = new Group();
      arm.rotation.x = (i / 12) * Math.PI * 2;
      const r = add(roller, green, 0, WHEEL_R - 0.13, 0, arm);
      r.rotation.set(0, (sx * sz * Math.PI) / 5, Math.PI / 2, 'YXZ');
      w.add(arm);
    }
    rover.add(w);
    wheels.push(w);
    const motor = add(new CylinderGeometry(0.29, 0.29, 1.2, 22), dark, sx * 1.55, WHEEL_R, sz * 2.05);
    motor.rotation.z = Math.PI / 2;
  }

  // Batteries
  const orange = mat('#e8502a', 'battery', { roughness: 0.5 });
  const label = new MeshStandardMaterial({ map: labelTexture(), roughness: 0.6 });
  parts.battery.push(label);
  for (const x of [-0.82, 0.82]) {
    add(new BoxGeometry(1.35, 1.35, 1.0), [orange, orange, orange, orange, label, label], x, deckY + 0.74, 0.75);
    add(new BoxGeometry(0.16, 0.14, 0.16), mat('#23262b', 'battery'), x - 0.3, deckY + 1.48, 0.75);
    add(new BoxGeometry(0.16, 0.14, 0.16), mat('#b3261e', 'battery'), x + 0.3, deckY + 1.48, 0.75);
  }

  // Control tray
  const tray = mat('#fbfaf6', 'control');
  const trayZ = -1.35;
  add(new BoxGeometry(2.9, 0.08, 2.1), tray, 0, deckY + 0.1, trayZ);
  for (const x of [-1.45, 1.45]) add(new BoxGeometry(0.08, 0.62, 2.18), tray, x, deckY + 0.37, trayZ);
  for (const z of [-1.05, 1.05]) add(new BoxGeometry(2.9, 0.62, 0.08), tray, 0, deckY + 0.37, trayZ + z);
  const pcb = mat('#1f6f5c', 'control');
  const chip = mat('#23262b', 'control');
  add(new BoxGeometry(1.0, 0.06, 0.75), pcb, -0.75, deckY + 0.22, trayZ - 0.45);
  add(new BoxGeometry(0.45, 0.16, 0.45), chip, -0.75, deckY + 0.32, trayZ - 0.45);
  const led = new MeshBasicMaterial({ color: '#7b6cff' });
  for (let i = 0; i < 4; i++) {
    const x = 0.15 + (i % 2) * 0.72, z = trayZ - 0.45 + Math.floor(i / 2) * 0.85;
    add(new BoxGeometry(0.56, 0.06, 0.62), mat('#2b3f8f', 'control'), x, deckY + 0.22, z);
    add(new BoxGeometry(0.24, 0.2, 0.3), chip, x, deckY + 0.33, z);
    add(new BoxGeometry(0.08, 0.05, 0.08), led, x + 0.2, deckY + 0.27, z + 0.22);
  }

  // Cables from the tray to the batteries
  const red = mat('#c22f22'), black = mat('#2a2a2a');
  [[-0.52, red], [-1.12, black], [1.12, red], [0.52, black]].forEach(([x, m]) => {
    const px = x as number;
    const curve = new CatmullRomCurve3([
      new Vector3(px, deckY + 1.5, 0.75), new Vector3(px, deckY + 1.95, 0.25),
      new Vector3(px * 0.8, deckY + 1.2, -0.35), new Vector3(px * 0.6, deckY + 0.3, -0.95),
    ]);
    add(new TubeGeometry(curve, 24, 0.05, 7), m as Material, 0, 0, 0);
  });

  // Mast and downward-looking camera
  const mastZ = 2.3, mastTop = 7.2;
  const rail = mat('#c4c7c9', 'camera', { metalness: 0.15, roughness: 0.38 });
  const blackM = mat('#26272a', 'camera', { roughness: 0.55 });
  add(new BoxGeometry(0.3, mastTop - deckY, 0.3), rail, 0, (mastTop + deckY) / 2, mastZ);
  for (const x of [-0.16, 0.16]) add(new BoxGeometry(0.02, mastTop - deckY, 0.08), blackM, x, (mastTop + deckY) / 2, mastZ);
  add(new BoxGeometry(0.62, 0.22, 0.62), blackM, 0, deckY + 0.16, mastZ);
  const head = new Group();
  head.position.set(0, mastTop + 0.1, mastZ + 0.35);
  head.rotation.x = Math.PI / 4; // looks 45 degrees down, as on the rover
  rover.add(head);
  add(new BoxGeometry(0.95, 0.95, 0.8), blackM, 0, 0, 0, head);
  const lens = add(new CylinderGeometry(0.27, 0.3, 0.26, 24), mat('#3b3e44', 'camera', { metalness: 0.15 }), 0, 0, 0.5, head);
  lens.rotation.x = Math.PI / 2;
  const glass = add(new CylinderGeometry(0.17, 0.17, 0.03, 24), mat('#4b86b8', 'camera', { roughness: 0.15 }), 0, 0, 0.64, head);
  glass.rotation.x = Math.PI / 2;
  add(new BoxGeometry(0.22, 0.12, 0.05), new MeshBasicMaterial({ color: '#ff9a2e' }), 0, -0.55, 0.3, head);

  // What the camera sees
  const beamLen = 8.6;
  const beamGeo = new ConeGeometry(1.7, beamLen, 4, 1, true);
  beamGeo.rotateY(Math.PI / 4);
  beamGeo.translate(0, -beamLen / 2, 0);
  const beamMat = new MeshBasicMaterial({ color: '#f2a72e', transparent: true, opacity: 0.1, side: DoubleSide, depthWrite: false });
  const beam = new Mesh(beamGeo, beamMat);
  beam.rotation.x = -Math.PI / 2;
  beam.position.z = 0.6;
  head.add(beam);

  // --- State ---------------------------------------------------------------
  let playing = opts.playing;
  let visible = false;
  let s = 2.2; // distance driven
  let frame = 0;
  let last = 0;
  let active: PartId | null = null;
  const now: View = { ...HOME, target: HOME.target.clone() };
  let goal: View = { ...HOME, target: HOME.target.clone() };
  const glow = new Color('#e55934');

  const pose = () => {
    const x = pathX(s);
    rover.position.x = x;
    rover.rotation.y = Math.atan(pathSlope(s));
    floorMap.offset.y = (s / FLOOR) % 1;
    for (const w of wheels) w.rotation.x = s / WHEEL_R;
    const c = Math.cos(now.pitch) * now.dist;
    cam.position.set(
      now.target.x + Math.sin(now.yaw) * c,
      now.target.y + Math.sin(now.pitch) * now.dist,
      now.target.z + Math.cos(now.yaw) * c,
    );
    cam.lookAt(now.target);
  };

  const tick = (t: number) => {
    frame = 0;
    const dt = Math.min((t - last) / 1000, 0.05);
    last = t;
    if (playing) s += SPEED * dt;
    const k = 1 - Math.exp(-6 * dt);
    now.yaw = MathUtils.lerp(now.yaw, goal.yaw, k);
    now.pitch = MathUtils.lerp(now.pitch, goal.pitch, k);
    now.dist = MathUtils.lerp(now.dist, goal.dist, k);
    now.target.lerp(goal.target, k);
    pose();
    renderer.render(scene, cam);
    const moving = Math.abs(now.yaw - goal.yaw) + Math.abs(now.pitch - goal.pitch) + Math.abs(now.dist - goal.dist) > 0.002;
    if (visible && (playing || moving)) frame = requestAnimationFrame(tick);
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
    // Keep the whole rover in frame when the canvas is narrow.
    cam.fov = w / h < 1 ? 30 / Math.max(w / h, 0.7) : 30;
    cam.updateProjectionMatrix();
    pose();
    renderer.render(scene, cam);
  };
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) wake();
    else { cancelAnimationFrame(frame); frame = 0; }
  }).observe(canvas);
  document.addEventListener('visibilitychange', wake);
  resize();

  return {
    focus(part) {
      active = part;
      const v = part ? VIEWS[part] : HOME;
      // Take the short way round from wherever the visitor has spun it to.
      const turns = Math.round((goal.yaw - v.yaw) / (Math.PI * 2)) * Math.PI * 2;
      goal = { ...v, yaw: v.yaw + turns, target: v.target.clone() };
      for (const id of Object.keys(parts) as PartId[])
        for (const m of parts[id]) { m.emissive = glow; m.emissiveIntensity = id === active ? 0.13 : 0; }
      beamMat.opacity = active === 'camera' ? 0.24 : 0.1;
      wake();
    },
    setPlaying(on) { playing = on; wake(); },
    rotate(dYaw, dPitch) {
      goal.yaw += dYaw;
      goal.pitch = MathUtils.clamp(goal.pitch + dPitch, 0.08, 1.35);
      wake();
    },
  };
}
