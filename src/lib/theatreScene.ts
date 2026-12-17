// Three.js auditorium built from the same physical model as the seat map
// (see hallGeometry.ts). Renders on demand: nothing draws unless the camera,
// the seats or the screen art change.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import type { Hall, HallSeat } from './hallGeometry';

export type CameraMode = 'seat' | 'overview';

export interface TheatreHandlers {
  onHover: (seat: HallSeat | null, x: number, y: number) => void;
  onPick: (seat: HallSeat) => void;
}

export interface Theatre {
  show: (mode: CameraMode, seat: HallSeat, animate: boolean) => void;
  setSeats: (selected: Set<string>, booked: Set<string>) => void;
  setArt: (url: string | undefined, title: string) => void;
  resetLook: () => void;
  resize: () => void;
  dispose: () => void;
}

const TIER_FABRIC: Record<HallSeat['tier'], string> = {
  gold: '#7a4f2b',
  platinum: '#33467a',
  silver: '#4b4a57',
};
const SELECTED = '#ff3d55';

// Some three.js geometries are indexed and some are not; merging needs one kind.
const merge = (parts: THREE.BufferGeometry[]) => mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)))!;

const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** A cinema chair facing -z, origin on the floor under the seat. */
function chairGeometry() {
  const part = (geo: THREE.BufferGeometry, shade: number, x: number, y: number, z: number, tilt = 0) => {
    if (tilt) geo.rotateX(tilt);
    geo.translate(x, y, z);
    const count = geo.getAttribute('position').count;
    geo.setAttribute('color', new THREE.Float32BufferAttribute(new Array(count * 3).fill(shade), 3));
    return geo;
  };
  return merge([
    part(new RoundedBoxGeometry(0.5, 0.13, 0.5, 2, 0.045), 1, 0, 0.44, -0.02),
    part(new RoundedBoxGeometry(0.52, 0.64, 0.13, 2, 0.055), 1, 0, 0.8, 0.26, 0.17),
    part(new RoundedBoxGeometry(0.08, 0.06, 0.52, 2, 0.025), 0.2, 0.29, 0.66, 0.02),
    part(new RoundedBoxGeometry(0.08, 0.06, 0.52, 2, 0.025), 0.2, -0.29, 0.66, 0.02),
    part(new RoundedBoxGeometry(0.05, 0.62, 0.42, 1, 0.02), 0.14, 0.29, 0.31, 0.06),
    part(new RoundedBoxGeometry(0.05, 0.62, 0.42, 1, 0.02), 0.14, -0.29, 0.31, 0.06),
  ]);
}

/** A seated person, for seats that are already booked. */
function personGeometry() {
  const torso = new RoundedBoxGeometry(0.4, 0.56, 0.24, 2, 0.1);
  torso.rotateX(0.14);
  torso.translate(0, 0.8, 0.14);
  const head = new THREE.SphereGeometry(0.105, 16, 12);
  head.scale(0.92, 1.1, 1);
  head.translate(0, 1.2, 0.08);
  const neck = new THREE.CylinderGeometry(0.05, 0.055, 0.12, 10);
  neck.translate(0, 1.07, 0.1);
  return merge([torso, head, neck]);
}

function labelTexture(text: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = '#e8c9a8';
  g.font = '600 40px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 32, 34);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function fallbackArt(title: string) {
  const c = document.createElement('canvas');
  c.width = 1280;
  c.height = 692;
  const g = c.getContext('2d')!;
  const sky = g.createLinearGradient(0, 0, 0, c.height);
  ['#120f22', '#632c3f', '#ed602d', '#ffbd68', '#1b1326'].forEach((v, i, a) => sky.addColorStop(i / (a.length - 1), v));
  g.fillStyle = sky;
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#fff';
  g.font = '700 64px system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText(title.toUpperCase(), c.width / 2, c.height * 0.42);
  return c;
}

export function createTheatre(canvas: HTMLCanvasElement, hall: Hall, handlers: TheatreHandlers): Theatre {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  RectAreaLightUniformsLib.init();

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#050407');
  scene.fog = new THREE.FogExp2('#050407', 0.022);
  const camera = new THREE.PerspectiveCamera(55, 1, 0.05, 120);
  const disposables: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(v: T) => (disposables.push(v), v);

  const { screen, rows, halfWidth, depth, rowFloor, rowZ, curve, rowPitch } = hall;
  const screenCentre = new THREE.Vector3(0, screen.bottom + screen.height / 2, 0);
  const ceiling = Math.max(rowFloor(rows - 1) + 3.6, screen.bottom + screen.height + 1.6);
  const floorAt = (z: number) => {
    for (let r = rows - 1; r >= 0; r--) if (z >= rowZ(r) - rowPitch / 2) return rowFloor(r);
    return 0;
  };

  // --- Room -----------------------------------------------------------------
  const carpet = keep(new THREE.MeshStandardMaterial({ color: '#2b1519', roughness: 1 }));
  const riserFace = keep(new THREE.MeshStandardMaterial({ color: '#1a0e12', roughness: 1 }));
  const wallMat = keep(new THREE.MeshStandardMaterial({ color: '#1d1418', roughness: 0.95 }));
  const panelMat = keep(new THREE.MeshStandardMaterial({ color: '#2a1d24', roughness: 0.9 }));
  const black = keep(new THREE.MeshStandardMaterial({ color: '#070609', roughness: 1 }));

  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => {
    keep(geo);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    scene.add(m);
    return m;
  };

  // Flat floor in front of the rows, then one curved riser per row.
  const front = new THREE.PlaneGeometry(halfWidth * 2, rowZ(0) + 1);
  front.rotateX(-Math.PI / 2);
  add(front, carpet, 0, 0, (rowZ(0) + 1) / 2 - 1);

  const pos: number[] = [];
  const nor: number[] = [];
  const faces: number[] = [];
  const quad = (a: number[], b: number[], c: number[], d: number[], n: number[], into: number[]) => {
    const base = pos.length / 3;
    pos.push(...a, ...b, ...c, ...d);
    for (let i = 0; i < 4; i++) nor.push(...n);
    into.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  const topIdx: number[] = [];
  const SEGMENTS = 28;
  for (let r = 0; r < rows; r++) {
    const y = rowFloor(r);
    const prev = r ? rowFloor(r - 1) : 0;
    const back = r === rows - 1 ? depth : null;
    for (let i = 0; i < SEGMENTS; i++) {
      const x0 = -halfWidth + (2 * halfWidth * i) / SEGMENTS;
      const x1 = -halfWidth + (2 * halfWidth * (i + 1)) / SEGMENTS;
      const f0 = rowZ(r) - rowPitch / 2 + curve(x0);
      const f1 = rowZ(r) - rowPitch / 2 + curve(x1);
      const b0 = back ?? f0 + rowPitch;
      const b1 = back ?? f1 + rowPitch;
      quad([x0, y, f0], [x0, y, b0], [x1, y, b1], [x1, y, f1], [0, 1, 0], topIdx);
      if (y > prev) quad([x0, prev, f0], [x0, y, f0], [x1, y, f1], [x1, prev, f1], [0, 0, -1], faces);
    }
  }
  const steps = keep(new THREE.BufferGeometry());
  steps.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  steps.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  steps.setIndex([...topIdx, ...faces]);
  steps.addGroup(0, topIdx.length, 0);
  steps.addGroup(topIdx.length, faces.length, 1);
  scene.add(new THREE.Mesh(steps, [carpet, riserFace]));

  // Walls, ceiling and the black masking around the screen.
  for (const side of [-1, 1]) {
    const wall = new THREE.PlaneGeometry(depth + 1, ceiling);
    wall.rotateY((-side * Math.PI) / 2);
    add(wall, wallMat, side * halfWidth, ceiling / 2, (depth - 1) / 2);
  }
  const backWall = new THREE.PlaneGeometry(halfWidth * 2, ceiling);
  backWall.rotateY(Math.PI);
  add(backWall, wallMat, 0, ceiling / 2, depth);
  const roof = new THREE.PlaneGeometry(halfWidth * 2, depth + 1);
  roof.rotateX(Math.PI / 2);
  add(roof, black, 0, ceiling, (depth - 1) / 2);
  add(new THREE.PlaneGeometry(halfWidth * 2, ceiling), black, 0, ceiling / 2, -0.03);

  // Acoustic panels and warm sconces along the side walls.
  const panelGeo = keep(new THREE.BoxGeometry(0.06, 1, 1.25));
  const panelSpots: THREE.Matrix4[] = [];
  const sconceSpots: THREE.Matrix4[] = [];
  for (let z = 1.2; z < depth - 0.8; z += 1.6) {
    const floor = floorAt(z);
    for (const side of [-1, 1]) {
      const h = ceiling - floor - 1.4;
      panelSpots.push(new THREE.Matrix4().compose(new THREE.Vector3(side * (halfWidth - 0.03), floor + 0.9 + h / 2, z), new THREE.Quaternion(), new THREE.Vector3(1, h, 1)));
      if (Math.round(z / 1.6) % 2) sconceSpots.push(new THREE.Matrix4().setPosition(side * (halfWidth - 0.07), floor + 2.15, z + 0.8));
    }
  }
  const panels = new THREE.InstancedMesh(panelGeo, panelMat, panelSpots.length);
  panelSpots.forEach((m, i) => panels.setMatrixAt(i, m));
  scene.add(panels);
  const sconceMat = keep(new THREE.MeshBasicMaterial({ color: '#ffb069', toneMapped: false }));
  const sconces = new THREE.InstancedMesh(keep(new THREE.BoxGeometry(0.04, 0.32, 0.1)), sconceMat, sconceSpots.length);
  sconceSpots.forEach((m, i) => sconces.setMatrixAt(i, m));
  scene.add(sconces);
  for (const z of [depth * 0.3, depth * 0.75]) {
    for (const side of [-1, 1]) {
      const lamp = new THREE.PointLight('#ff9a52', 1.6, 7, 2);
      lamp.position.set(side * (halfWidth - 0.4), floorAt(z) + 2.2, z);
      scene.add(lamp);
    }
  }

  // Aisle step lights on every riser.
  const aisles = [...hall.aisleX, -halfWidth + 0.55, halfWidth - 0.55];
  const stepSpots: THREE.Vector3[] = [];
  for (let r = 1; r < rows; r++)
    for (const x of aisles) stepSpots.push(new THREE.Vector3(x, rowFloor(r) - 0.05, rowZ(r) - rowPitch / 2 + curve(x) - 0.005));
  const stepLights = new THREE.InstancedMesh(keep(new THREE.BoxGeometry(0.3, 0.025, 0.01)), keep(new THREE.MeshBasicMaterial({ color: '#ffcf8a', toneMapped: false })), stepSpots.length);
  stepSpots.forEach((v, i) => stepLights.setMatrixAt(i, new THREE.Matrix4().setPosition(v)));
  scene.add(stepLights);

  // Row letters at both ends of each row.
  for (let r = 0; r < rows; r++) {
    const letter = String.fromCharCode(65 + r);
    const tex = keep(labelTexture(letter));
    for (const s of [hall.seats[r * 10], hall.seats[r * 10 + 9]]) {
      const sprite = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.85 })));
      sprite.scale.setScalar(0.24);
      sprite.position.set(s.x + Math.sign(s.x) * 0.42, s.floor + 0.78, s.z + 0.05);
      scene.add(sprite);
    }
  }

  // --- Screen and its light --------------------------------------------------
  const screenMat = keep(new THREE.MeshBasicMaterial({ color: '#3a2c30', toneMapped: false, fog: false }));
  add(new THREE.PlaneGeometry(screen.width, screen.height), screenMat, 0, screenCentre.y, 0);
  const spill = new THREE.RectAreaLight('#ffd2b0', 5, screen.width, screen.height);
  spill.position.copy(screenCentre).setZ(0.05);
  spill.lookAt(screenCentre.x, screenCentre.y, 10);
  scene.add(spill);
  scene.add(new THREE.HemisphereLight('#4a3d58', '#120a0c', 0.9));
  // Faint spill from the projection booth, so seat backs read in the dark.
  const boothLight = new THREE.DirectionalLight('#ffc9a0', 0.55);
  boothLight.position.set(0, ceiling, depth + 4);
  scene.add(boothLight);

  // Projector beam from the booth window to the screen corners.
  const booth = new THREE.Vector3(0, ceiling - 0.6, depth - 0.02);
  add(new THREE.PlaneGeometry(0.5, 0.28), keep(new THREE.MeshBasicMaterial({ color: '#fff3dd', toneMapped: false })), booth.x, booth.y, booth.z - 0.01).rotateY(Math.PI);
  const hw = screen.width / 2;
  const corners = [
    [-hw, screen.bottom, 0],
    [hw, screen.bottom, 0],
    [hw, screen.bottom + screen.height, 0],
    [-hw, screen.bottom + screen.height, 0],
  ];
  const beamPos: number[] = [];
  for (let i = 0; i < 4; i++) beamPos.push(booth.x, booth.y, booth.z, ...corners[i], ...corners[(i + 1) % 4]);
  const beamGeo = keep(new THREE.BufferGeometry());
  beamGeo.setAttribute('position', new THREE.Float32BufferAttribute(beamPos, 3));
  const beamMat = keep(new THREE.MeshBasicMaterial({ color: '#ffd9b5', transparent: true, opacity: 0.035, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  scene.add(new THREE.Mesh(beamGeo, beamMat));

  // --- Seats and audience ------------------------------------------------------
  const chairs = new THREE.InstancedMesh(keep(chairGeometry()), keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 })), hall.seats.length);
  const people = new THREE.InstancedMesh(keep(personGeometry()), keep(new THREE.MeshStandardMaterial({ color: '#141017', roughness: 0.9 })), hall.seats.length);
  const markers = new THREE.InstancedMesh(keep(new THREE.TorusGeometry(0.17, 0.022, 8, 32)), keep(new THREE.MeshBasicMaterial({ color: SELECTED, toneMapped: false })), hall.seats.length);
  chairs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  people.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  markers.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(chairs, people, markers);

  const seatMatrix = hall.seats.map((s) => new THREE.Matrix4().compose(new THREE.Vector3(s.x, s.floor, s.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -s.yaw), new THREE.Vector3(1, 1, 1)));
  const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
  // Not everyone sits the same way.
  const personMatrix = hall.seats.map((s, i) => {
    const wobble = Math.sin(i * 12.9898) * 43758.5453;
    const f = wobble - Math.floor(wobble);
    const scale = new THREE.Vector3(0.92 + f * 0.16, 0.9 + ((f * 7) % 1) * 0.18, 1);
    const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -s.yaw + (f - 0.5) * 0.25);
    return new THREE.Matrix4().compose(new THREE.Vector3(s.x + (f - 0.5) * 0.05, s.floor, s.z), turn, scale);
  });
  const markerMatrix = hall.seats.map((s) => new THREE.Matrix4().compose(new THREE.Vector3(s.x, s.floor + 1.3, s.z + 0.3), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2), new THREE.Vector3(1, 1, 1)));

  let selected = new Set<string>();
  let booked = new Set<string>();
  let hovered = -1;
  let eyeIndex = -1;
  let mode: CameraMode = 'overview';
  const tint = new THREE.Color();

  function paintSeats() {
    hall.seats.forEach((s, i) => {
      const isBooked = booked.has(s.id);
      const inside = mode === 'seat' && i === eyeIndex;
      chairs.setMatrixAt(i, inside ? hidden : seatMatrix[i]);
      people.setMatrixAt(i, isBooked && !inside ? personMatrix[i] : hidden);
      markers.setMatrixAt(i, selected.has(s.id) && !inside ? markerMatrix[i] : hidden);
      tint.set(selected.has(s.id) ? SELECTED : TIER_FABRIC[s.tier]);
      if (isBooked) tint.multiplyScalar(0.55);
      if (i === hovered && !isBooked) tint.offsetHSL(0, 0, 0.12);
      chairs.setColorAt(i, tint);
    });
    chairs.instanceMatrix.needsUpdate = true;
    chairs.instanceColor!.needsUpdate = true;
    people.instanceMatrix.needsUpdate = true;
    markers.instanceMatrix.needsUpdate = true;
    chairs.computeBoundingSphere();
    invalidate();
  }

  // --- Camera ------------------------------------------------------------------
  const camPos = new THREE.Vector3();
  let baseYaw = 0;
  let basePitch = 0;
  let lookYaw = 0;
  let lookPitch = 0;
  let tween: { from: [THREE.Vector3, number, number]; to: [THREE.Vector3, number, number]; start: number; time: number; lift: number } | null = null;

  const anglesTo = (from: THREE.Vector3, to: THREE.Vector3): [number, number] => {
    const d = to.clone().sub(from).normalize();
    return [Math.atan2(d.x, -d.z), Math.asin(d.y)];
  };
  const pose = (m: CameraMode, seat: HallSeat): [THREE.Vector3, number, number] => {
    if (m === 'seat') {
      const p = new THREE.Vector3(...seat.eye);
      return [p, ...anglesTo(p, screenCentre)];
    }
    const p = new THREE.Vector3(0, Math.min(ceiling - 0.5, rowFloor(rows - 1) + 3.1), depth - 0.5);
    return [p, ...anglesTo(p, new THREE.Vector3(0, screen.bottom + screen.height * 0.25, rowZ(0) - 1))];
  };
  function applyCamera() {
    const yaw = baseYaw + lookYaw;
    const pitch = clamp(basePitch + lookPitch, -0.7, 0.9);
    camera.position.copy(camPos);
    camera.lookAt(camPos.x + Math.sin(yaw) * Math.cos(pitch), camPos.y + Math.sin(pitch), camPos.z - Math.cos(yaw) * Math.cos(pitch));
  }

  function show(next: CameraMode, seat: HallSeat, animate: boolean) {
    const target = pose(next, seat);
    const distance = camPos.distanceTo(target[0]);
    mode = next;
    eyeIndex = hall.seats.indexOf(seat);
    hovered = -1;
    if (!animate || distance < 1e-3) {
      tween = null;
      camPos.copy(target[0]);
      [baseYaw, basePitch, lookYaw, lookPitch] = [target[1], target[2], 0, 0];
      paintSeats();
      return;
    }
    const time = clamp(500 + distance * 90, 650, 1300);
    // Rise a little when moving seat to seat, as if stepping over the row.
    const lift = next === 'seat' && distance > 0.3 ? Math.min(0.7, distance * 0.12) : 0;
    tween = { from: [camPos.clone(), baseYaw + lookYaw, basePitch + lookPitch], to: target, start: performance.now(), time, lift };
    // Keep the chair you are flying into visible until you arrive.
    const keepEye = eyeIndex;
    eyeIndex = -1;
    paintSeats();
    eyeIndex = keepEye;
  }

  function step(now: number) {
    if (!tween) return false;
    const k = clamp((now - tween.start) / tween.time, 0, 1);
    const q = smooth(k);
    camPos.lerpVectors(tween.from[0], tween.to[0], q);
    camPos.y += Math.sin(Math.PI * q) * tween.lift;
    let dy = tween.to[1] - tween.from[1];
    dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    baseYaw = tween.from[1] + dy * q;
    basePitch = tween.from[2] + (tween.to[2] - tween.from[2]) * q;
    lookYaw = lookPitch = 0;
    if (k >= 1) {
      tween = null;
      paintSeats();
    }
    return true;
  }

  // --- Render loop (on demand) -------------------------------------------------
  let frame = 0;
  function loop(now: number) {
    frame = 0;
    const moving = step(now);
    applyCamera();
    renderer.render(scene, camera);
    if (moving) frame = requestAnimationFrame(loop);
  }
  function invalidate() {
    if (!frame) frame = requestAnimationFrame(loop);
  }

  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Roughly the 70° a seated viewer takes in without turning their head.
    camera.fov = clamp((2 * Math.atan(Math.tan((70 * Math.PI) / 360) / camera.aspect) * 180) / Math.PI, 38, 72);
    camera.updateProjectionMatrix();
    invalidate();
  }

  // --- Screen art ---------------------------------------------------------------
  let artToken = 0;
  function applyArt(image: HTMLImageElement | HTMLCanvasElement, canRead: boolean) {
    const tex = keep(image instanceof HTMLCanvasElement ? new THREE.CanvasTexture(image) : new THREE.Texture(image));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    tex.needsUpdate = true;
    // Crop like CSS object-fit: cover.
    const imageAspect = image.width / image.height;
    const screenAspect = screen.width / screen.height;
    if (imageAspect > screenAspect) tex.repeat.set(screenAspect / imageAspect, 1);
    else tex.repeat.set(1, imageAspect / screenAspect);
    tex.offset.set((1 - tex.repeat.x) / 2, (1 - tex.repeat.y) / 2);
    screenMat.map = tex;
    screenMat.color.set('#ffffff');
    screenMat.needsUpdate = true;
    // Light the room with the film's own colours.
    if (canRead) {
      try {
        const probe = document.createElement('canvas');
        probe.width = probe.height = 8;
        const g = probe.getContext('2d')!;
        g.drawImage(image, 0, 0, 8, 8);
        const px = g.getImageData(0, 0, 8, 8).data;
        let r = 0, gr = 0, b = 0;
        for (let i = 0; i < px.length; i += 4) [r, gr, b] = [r + px[i], gr + px[i + 1], b + px[i + 2]];
        const avg = new THREE.Color(r / 64 / 255, gr / 64 / 255, b / 64 / 255).convertSRGBToLinear();
        const hsl = { h: 0, s: 0, l: 0 };
        avg.getHSL(hsl);
        spill.color.setHSL(hsl.h, Math.min(1, hsl.s * 1.2), 0.6);
        beamMat.color.copy(spill.color).lerp(new THREE.Color('#ffffff'), 0.5);
      } catch {
        /* cross-origin image without CORS: keep the default warm light */
      }
    }
    invalidate();
  }
  function setArt(url: string | undefined, title: string) {
    const token = ++artToken;
    if (!url) return applyArt(fallbackArt(title), true);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => token === artToken && applyArt(img, true);
    img.onerror = () => token === artToken && applyArt(fallbackArt(title), true);
    // TMDB "original" backdrops can be 4K; 1280 px is plenty for the screen.
    img.src = url.replace('/t/p/original/', '/t/p/w1280/');
  }

  // --- Pointer: drag to look around, click a seat to sit there ------------------
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let drag: { x: number; y: number; yaw: number; pitch: number; moved: boolean; id: number } | null = null;

  function seatAt(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObject(chairs)[0];
    return hit?.instanceId ?? -1;
  }
  function onDown(e: PointerEvent) {
    if (tween) return;
    drag = { x: e.clientX, y: e.clientY, yaw: lookYaw, pitch: lookPitch, moved: false, id: e.pointerId };
  }
  function onMove(e: PointerEvent) {
    if (drag && drag.id === e.pointerId) {
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) > 4) {
        drag.moved = true;
        canvas.setPointerCapture(e.pointerId);
        handlers.onHover(null, 0, 0);
      }
      if (drag.moved) {
        const fov = (camera.fov * Math.PI) / 180;
        lookYaw = clamp(drag.yaw - (dx / canvas.clientHeight) * fov, -1.1, 1.1);
        lookPitch = clamp(drag.pitch + (dy / canvas.clientHeight) * fov, -0.5, 0.5);
        invalidate();
      }
      return;
    }
    if (tween || e.pointerType === 'touch') return;
    const i = seatAt(e);
    if (i !== hovered) {
      hovered = i;
      paintSeats();
    }
    const seat = hall.seats[i];
    canvas.style.cursor = seat && !booked.has(seat.id) ? 'pointer' : 'grab';
    handlers.onHover(seat ?? null, e.clientX, e.clientY);
  }
  function onUp(e: PointerEvent) {
    const wasDrag = drag?.moved;
    drag = null;
    if (wasDrag || tween) return;
    const seat = hall.seats[seatAt(e)];
    if (seat && !booked.has(seat.id)) handlers.onPick(seat);
  }
  function onLeave() {
    if (hovered !== -1) {
      hovered = -1;
      paintSeats();
    }
    handlers.onHover(null, 0, 0);
  }
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', () => (drag = null));
  canvas.addEventListener('pointerleave', onLeave);

  resize();

  return {
    show,
    setSeats(nextSelected, nextBooked) {
      selected = nextSelected;
      booked = nextBooked;
      paintSeats();
    },
    setArt,
    resetLook() {
      lookYaw = lookPitch = 0;
      invalidate();
    },
    resize,
    dispose() {
      cancelAnimationFrame(frame);
      artToken++;
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointerleave', onLeave);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    },
  };
}
