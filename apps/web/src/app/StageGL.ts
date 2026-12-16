import {
  CanvasTexture,
  Color,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Scene,
  ShadowMaterial,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  NeutralToneMapping,
  WebGLRenderer,
  type BufferGeometry,
  type Texture,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { SimFrame } from '../sim/model.js';

/**
 * The home page's run, drawn in WebGL: one lit, glossy block for each number in the list, on a
 * floor that reflects them.
 *
 * It draws what the simulation's own model says and nothing else: where each block stands is the
 * element's position in the recorded frame, the pair in the signal colour is the pair the running
 * line is looking at, and a block turns to black lacquer when the code will not look at it again. Idle blocks are
 * porcelain: light on the dark floor, so the row reads at a glance.
 *
 * Kept light on purpose: the device pixel ratio is capped, the loop stops when nothing is moving,
 * and the caller stops it altogether while the stage is off screen or the tab is hidden.
 */

export interface GLStage {
  /** Shows a frame. With `move` the blocks travel to their places; without, they are put there. */
  show(frame: SimFrame, move: boolean): void;
  /** Off screen or hidden: stop drawing. */
  setAwake(on: boolean): void;
  destroy(): void;
}

const DPR_CAP = 1.5;
const PITCH = 1.5;
const BLOCK = 1.08;
const FOV = 30;
/** How fast a block closes on its place, per second. */
const SPEED = 7;

interface Bar {
  readonly id: number;
  readonly height: number;
  readonly mesh: Mesh<BufferGeometry, MeshPhysicalMaterial>;
  readonly twin: Mesh<BufferGeometry, MeshPhysicalMaterial>;
  readonly label: Sprite;
  x: number;
  tx: number;
  y: number;
  ty: number;
  /** The place it set off from, for the arc of a swap. */
  from: number;
  tone: Color;
}

function token(el: Element, name: string, fallback: string): Color {
  const v = getComputedStyle(el).getPropertyValue(name).trim();
  try {
    return new Color(v === '' ? fallback : v);
  } catch {
    return new Color(fallback);
  }
}

function numeral(value: number, ink: string): { texture: CanvasTexture; draw: () => void } {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 96;
  const texture = new CanvasTexture(c);
  texture.colorSpace = SRGBColorSpace;
  const draw = () => {
    const g = c.getContext('2d');
    if (g === null) return;
    g.clearRect(0, 0, c.width, c.height);
    g.font = "600 64px 'Archivo', ui-sans-serif, system-ui, sans-serif";
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = ink;
    g.fillText(String(value), c.width / 2, c.height / 2 + 4);
    texture.needsUpdate = true;
  };
  draw();
  return { texture, draw };
}

/** Throws when this browser cannot give a WebGL context; the caller then draws the 2D scene. */
export function createStage(canvas: HTMLCanvasElement, first: SimFrame, onLost: () => void): GLStage {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR_CAP));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  // Neutral: it keeps the signal colour itself where a filmic curve would wash it out.
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setClearColor(0, 0);

  // The colours are the palette's own, read from the page.
  const ground = token(canvas, '--stage-ground', 'black');
  const bone = token(canvas, '--p-bone-100', 'white');
  const signal = token(canvas, '--p-signal-600', 'gold');
  const lacquer = token(canvas, '--p-ink-950', 'black');
  const porcelain = token(canvas, '--p-bone-50', 'white');
  const inkLabel = getComputedStyle(canvas).getPropertyValue('--p-bone-100').trim() || 'white';

  const scene = new Scene();
  scene.fog = new Fog(ground, 16, 46);
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env: Texture = pmrem.fromScene(room, 0.04).texture;
  scene.environment = env;
  scene.environmentIntensity = 0.6;

  const key = new DirectionalLight(porcelain, 2.5);
  key.position.set(-5, 9, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 5;
  key.shadow.bias = -0.0006;
  const sc = key.shadow.camera;
  sc.left = -9;
  sc.right = 9;
  sc.top = 9;
  sc.bottom = -4;
  sc.near = 1;
  sc.far = 30;
  scene.add(key);
  scene.add(new HemisphereLight(bone, ground, 0.3));
  const rim = new PointLight(signal, 40, 30, 2);
  rim.position.set(7, 1.1, -4.5);
  scene.add(rim);

  // The floor: the blocks are drawn again upside down beneath a sheet of the ground colour that
  // lets a fifth of them through, and a second sheet takes their shadows.
  const floorGeo = new PlaneGeometry(160, 160);
  const sheet = new Mesh(floorGeo, new MeshBasicMaterial({ color: ground, transparent: true, opacity: 0.66, depthWrite: false }));
  sheet.rotation.x = -Math.PI / 2;
  sheet.renderOrder = 1;
  scene.add(sheet);
  const shade = new Mesh(floorGeo, new ShadowMaterial({ opacity: 0.62 }));
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = 0.002;
  shade.receiveShadow = true;
  shade.renderOrder = 2;
  scene.add(shade);

  const row = new Group();
  const mirror = new Group();
  mirror.scale.y = -1;
  scene.add(mirror, row);

  const live = first.items.filter((it) => !it.ghost);
  const count = live.length;
  const top = Math.max(1, ...live.map((it) => Math.abs(it.value)));
  const span = (count - 1) * PITCH;
  const place = (index: number) => index * PITCH - span / 2;
  const disposables: Array<{ dispose(): void }> = [floorGeo, sheet.material, shade.material, env, pmrem, room];
  const redraw: Array<() => void> = [];

  const bars: Bar[] = live.map((it, index) => {
    const height = 0.7 + (Math.abs(it.value) / top) * 3.3;
    const geo = new RoundedBoxGeometry(BLOCK, height, BLOCK, 5, 0.11);
    const mat = new MeshPhysicalMaterial({ color: porcelain.clone(), roughness: 0.2, metalness: 0.02, clearcoat: 1, clearcoatRoughness: 0.06 });
    const mesh = new Mesh(geo, mat);
    mesh.castShadow = true;
    const twin = new Mesh(geo, mat);
    const n = numeral(it.value, inkLabel);
    redraw.push(n.draw);
    const labelMat = new SpriteMaterial({ map: n.texture, transparent: true, depthWrite: false, fog: false });
    const label = new Sprite(labelMat);
    label.scale.set(1.0, 0.6, 1);
    label.renderOrder = 3;
    row.add(mesh, label);
    mirror.add(twin);
    disposables.push(geo, mat, n.texture, labelMat);
    const x = place(index);
    return { id: it.id, height, mesh, twin, label, x, tx: x, y: 0, ty: 0, from: x, tone: porcelain.clone() };
  });
  // The numerals are drawn again once the interface's own typeface has arrived.
  void document.fonts?.ready.then(() => {
    if (!dead) for (const d of redraw) d();
    kick();
  });

  const camera = new PerspectiveCamera(FOV, 1, 0.1, 120);
  const look = { az: -0.34, el: 0.2, taz: -0.34, tel: 0.2 };
  let dist = 14;
  const fit = () => {
    const box = canvas.parentElement ?? canvas;
    const w = Math.max(1, box.clientWidth);
    const h = Math.max(1, box.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const half = Math.tan((FOV * Math.PI) / 360);
    // Far enough back for the whole row, and for the tallest block.
    dist = Math.max((span / 2 + 1.7) / (half * camera.aspect), 3.25 / half) * 1.02;
    camera.updateProjectionMatrix();
    kick();
  };

  let dead = false;
  let awake = true;
  let raf = 0;
  let before = 0;
  /** Drawing goes on a little after the last change, so the eases finish, then stops. */
  let until = 0;
  let cost = 0;
  let drawn = 0;

  const paint = (now: number) => {
    raf = 0;
    if (dead || !awake) return;
    const dt = Math.min(0.05, before === 0 ? 0.016 : (now - before) / 1000);
    before = now;
    const k = 1 - Math.exp(-dt * SPEED);
    let moving = false;
    for (const b of bars) {
      b.x += (b.tx - b.x) * k;
      b.y += (b.ty - b.y) * k;
      if (Math.abs(b.tx - b.x) > 0.002 || Math.abs(b.ty - b.y) > 0.002) moving = true;
      // Two blocks trading places pass one in front of the other.
      const whole = Math.abs(b.tx - b.from);
      const left = whole < 0.01 ? 0 : Math.min(1, Math.abs(b.tx - b.x) / whole);
      const z = whole < 0.01 ? 0 : Math.sin(Math.PI * left) * 0.95 * Math.sign(b.tx - b.from);
      b.mesh.position.set(b.x, b.height / 2 + b.y, z);
      b.twin.position.copy(b.mesh.position);
      b.label.position.set(b.x, b.height + b.y + 0.48, z);
      b.mesh.material.color.lerp(b.tone, k);
    }
    look.az += (look.taz - look.az) * k * 0.5;
    look.el += (look.tel - look.el) * k * 0.5;
    if (Math.abs(look.taz - look.az) > 0.0005 || Math.abs(look.tel - look.el) > 0.0005) moving = true;
    camera.position.set(Math.sin(look.az) * Math.cos(look.el) * dist, 2.0 + Math.sin(look.el) * dist, Math.cos(look.az) * Math.cos(look.el) * dist);
    camera.lookAt(0, 2.0, 0);
    const t0 = performance.now();
    renderer.render(scene, camera);
    cost += performance.now() - t0;
    drawn += 1;
    if (drawn % 30 === 0) {
      // The mean cost of a frame on this machine, left where it can be read back.
      canvas.dataset['frameMs'] = (cost / 30).toFixed(2);
      cost = 0;
    }
    if (moving) until = now + 400;
    if (now < until) raf = requestAnimationFrame(paint);
  };
  function kick() {
    if (dead || !awake) return;
    until = performance.now() + 600;
    if (raf === 0) {
      before = 0;
      raf = requestAnimationFrame(paint);
    }
  }

  const onPointer = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    const r = canvas.getBoundingClientRect();
    const px = (e.clientX - r.left) / Math.max(1, r.width) - 0.5;
    const py = (e.clientY - r.top) / Math.max(1, r.height) - 0.5;
    look.taz = -0.34 + px * 0.32;
    look.tel = 0.2 - py * 0.1;
    kick();
  };
  const onLeave = () => {
    look.taz = -0.34;
    look.tel = 0.2;
    kick();
  };
  const onGone = (e: Event) => {
    e.preventDefault();
    onLost();
  };
  canvas.addEventListener('pointermove', onPointer);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('webglcontextlost', onGone);
  const sized = new ResizeObserver(fit);
  sized.observe(canvas.parentElement ?? canvas);
  fit();

  const stage: GLStage = {
    show(frame, move) {
      const order = frame.items.filter((it) => !it.ghost);
      const active = new Set((frame.active?.indices ?? []).map((i) => frame.items[i]?.id));
      order.forEach((it, index) => {
        const b = bars.find((x) => x.id === it.id);
        if (b === undefined) return;
        const tx = place(index);
        if (Math.abs(tx - b.tx) > 0.01) {
          b.from = move ? b.x : tx;
          b.tx = tx;
        }
        const pos = frame.items.indexOf(it);
        const on = active.has(it.id);
        const held = frame.held !== null && frame.held.id === it.id && !frame.held.inArray;
        b.ty = held ? 1.1 : on ? 0.22 : 0;
        b.tone = on ? signal : frame.fixed[pos] === true ? lacquer : porcelain;
        if (!move) {
          b.x = b.tx;
          b.y = b.ty;
          b.mesh.material.color.copy(b.tone);
        }
      });
      kick();
    },
    setAwake(on) {
      awake = on;
      if (on) kick();
      else if (raf !== 0) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },
    destroy() {
      dead = true;
      if (raf !== 0) cancelAnimationFrame(raf);
      sized.disconnect();
      canvas.removeEventListener('pointermove', onPointer);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('webglcontextlost', onGone);
      for (const d of disposables) d.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
  stage.show(first, false);
  return stage;
}
