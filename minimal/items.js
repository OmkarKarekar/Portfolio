// The 3D objects on the page. Each function returns a group centred near its
// origin, roughly one to two units big. Items with moving parts expose them in
// userData so the page can animate them.
import * as THREE from "../vendor/three.min.js";
import { add, ball, box, group, mesh, outline, paint, pill, ring, slab, tube, turned } from "./shapes.js";

const { white, light, mid, ink, accent, steel, glass } = paint;

function canvasTexture(width, height, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d"));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function roundedShape(w, h, r) {
  const shape = new THREE.Shape();
  const x = w / 2;
  const y = h / 2;
  shape.moveTo(-x + r, -y);
  shape.lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r);
  shape.lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y);
  shape.lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r);
  shape.lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y);
  return shape;
}

function checkMark(size, material) {
  const mark = group();
  add(mark, pill(size * 0.13, size * 0.35, material), [-size * 0.28, -size * 0.08, 0], [0, 0, Math.PI / 4]);
  add(mark, pill(size * 0.13, size * 0.8, material), [size * 0.13, size * 0.08, 0], [0, 0, -Math.PI / 4]);
  return mark;
}

// The screen faces -z, so the character behind the desk can use it.
export function laptop() {
  const item = group();
  add(item, box(1.45, 0.06, 0.95, light, 0.03));
  const lid = add(item, group(), [0, 0.03, 0.46], [0.22, 0, 0]);
  add(lid, box(1.45, 0.95, 0.05, light, 0.03), [0, 0.47, 0]);
  add(lid, box(1.33, 0.82, 0.01, glass, 0.004), [0, 0.48, -0.028]);
  add(lid, tube(0.1, 0.1, 0.02, accent), [0, 0.48, 0.03], [Math.PI / 2, 0, 0]);
  return item;
}

export function mug() {
  const item = group();
  add(item, turned([[0, 0], [0.18, 0], [0.2, 0.03], [0.21, 0.42], [0.19, 0.43], [0.175, 0.4], [0.17, 0.06], [0, 0.05]], white));
  add(item, tube(0.175, 0.175, 0.01, ink), [0, 0.35, 0]);
  add(item, ring(0.12, 0.03, white), [0.24, 0.22, 0]);
  return item;
}

export function plant() {
  const item = group();
  add(item, tube(0.3, 0.22, 0.42, white), [0, 0.21, 0]);
  add(item, tube(0.27, 0.27, 0.02, ink), [0, 0.42, 0]);
  for (let i = 0; i < 9; i++) {
    const stem = add(item, group(), [0, 0.42, 0], [0, i * 2.4, 0]);
    const tilt = add(stem, group(), [0, 0, 0], [0.2 + (i % 3) * 0.3, 0, 0]);
    const leaf = add(tilt, ball(0.3, i % 2 ? mid : light), [0, 0.42, 0]);
    leaf.scale.set(0.42, 1.35, 0.12);
  }
  return item;
}

export function lamp() {
  const item = group();
  add(item, tube(0.26, 0.28, 0.06, ink), [0, 0.03, 0]);
  add(item, pill(0.025, 0.7, steel), [-0.1, 0.42, 0], [0, 0, 0.28]);
  add(item, ball(0.05, ink), [-0.2, 0.78, 0]);
  add(item, pill(0.025, 0.55, steel), [0.03, 0.97, 0], [0, 0, -0.9]);
  add(item, tube(0.09, 0.27, 0.3, accent), [0.32, 1.08, 0], [0, 0, 0.6]);
  add(item, ball(0.1, white), [0.4, 0.98, 0]);
  return item;
}

export function popcorn() {
  const stripes = canvasTexture(512, 64, (context) => {
    for (let i = 0; i < 16; i++) {
      context.fillStyle = i % 2 ? "#fafafa" : "#ffb703";
      context.fillRect(i * 32, 0, 32, 64);
    }
  });
  const item = group();
  add(item, tube(0.36, 0.26, 0.72, new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.6 })), [0, 0.36, 0]);
  for (let i = 0; i < 26; i++) {
    const r = i < 14 ? 0.27 : i < 22 ? 0.17 : 0.05;
    const y = i < 14 ? 0.74 : i < 22 ? 0.85 : 0.94;
    const kernel = add(item, ball(0.09 + (i % 3) * 0.012, white), [Math.cos(i * 2.4) * r, y, Math.sin(i * 2.4) * r]);
    kernel.scale.set(1, 0.85 + (i % 4) * 0.08, 1);
  }
  return item;
}

export function camera() {
  const item = group();
  add(item, box(1.3, 0.8, 0.42, ink, 0.1));
  add(item, box(1.31, 0.3, 0.43, light, 0.05), [0, 0.2, 0]);
  add(item, box(0.46, 0.2, 0.34, light, 0.06), [0, 0.45, 0]);
  add(item, tube(0.34, 0.34, 0.2, steel), [0, -0.04, 0.28], [Math.PI / 2, 0, 0]);
  const lens = add(item, group(), [0, -0.04, 0.44]);
  add(lens, tube(0.3, 0.31, 0.22, ink), [], [Math.PI / 2, 0, 0]);
  add(lens, ring(0.29, 0.025, accent), [0, 0, 0.08]);
  const front = add(lens, ball(0.24, glass), [0, 0, 0.06]);
  front.scale.z = 0.35;
  add(lens, ball(0.035, white), [-0.08, 0.09, 0.135]);
  add(item, tube(0.08, 0.08, 0.08, accent), [-0.45, 0.42, 0]);
  add(item, box(0.2, 0.12, 0.02, white, 0.01), [0.46, 0.24, 0.22]);
  return item;
}

export function photo(url) {
  const item = group();
  add(item, box(2.5, 2.95, 0.05, white, 0.02));
  const texture = new THREE.TextureLoader().load(url);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const print = add(item, mesh(new THREE.PlaneGeometry(2.24, 2.24), new THREE.MeshStandardMaterial({ map: texture, roughness: 0.55 })), [0, 0.2, 0.028]);
  print.castShadow = false;
  return item;
}

export function headphones() {
  const item = group();
  add(item, ring(0.55, 0.05, ink, Math.PI));
  for (const side of [-1, 1]) {
    add(item, tube(0.24, 0.24, 0.14, white), [side * 0.53, -0.1, 0], [0, 0, Math.PI / 2]);
    add(item, tube(0.2, 0.22, 0.12, ink), [side * 0.43, -0.1, 0], [0, 0, side * Math.PI / 2]);
    add(item, tube(0.1, 0.1, 0.02, accent), [side * 0.605, -0.1, 0], [0, 0, Math.PI / 2]);
  }
  return item;
}

export function chatBubble() {
  const item = group();
  add(item, slab(roundedShape(1.15, 0.72, 0.26), 0.16, white, 0.05));
  add(item, slab(outline([[-0.36, -0.2], [-0.36, -0.58], [0.04, -0.3]]), 0.1, white, 0.04));
  item.userData.dots = [-0.27, 0, 0.27].map((x, i) => add(item, ball(0.075, i === 1 ? accent : ink), [x, 0.02, 0.15]));
  return item;
}

export function gear(teeth = 10, radius = 0.5, material = light) {
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    for (const [offset, r] of [[-0.3, 0.8], [-0.2, 1], [0.2, 1], [0.3, 0.8]]) {
      const angle = (i + offset) * step;
      const point = [Math.cos(angle) * radius * r, Math.sin(angle) * radius * r];
      if (i === 0 && offset === -0.3) shape.moveTo(...point);
      else shape.lineTo(...point);
    }
  }
  shape.closePath();
  const hole = new THREE.Shape();
  hole.absarc(0, 0, radius * 0.32, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const item = group();
  add(item, slab(shape, radius * 0.34, material, radius * 0.05));
  return item;
}

export function bell() {
  const item = group();
  add(item, turned([[0, -0.44], [0.55, -0.44], [0.55, -0.38], [0.42, -0.24], [0.36, 0], [0.32, 0.3], [0.24, 0.5], [0.12, 0.6], [0, 0.62]], white));
  add(item, ball(0.13, ink), [0, -0.5, 0]);
  add(item, ring(0.1, 0.035, ink), [0, 0.7, 0]);
  add(item, ball(0.2, accent), [0.36, 0.42, 0.24]);
  return item;
}

export function shoppingBag() {
  const item = group();
  add(item, box(1.15, 1.15, 0.55, white, 0.06), [0, -0.12, 0]);
  add(item, box(1.17, 0.14, 0.57, ink, 0.04), [0, 0.4, 0]);
  for (const z of [-0.2, 0.2]) add(item, ring(0.26, 0.032, ink, Math.PI), [0, 0.46, z]);
  add(item, checkMark(0.55, accent), [0, -0.16, 0.28]);
  return item;
}

export function gears() {
  const item = group();
  const large = add(item, gear(12, 0.72, light), [-0.3, -0.12, 0]);
  const small = add(item, gear(8, 0.48, accent), [0.68, 0.36, 0]);
  const tiny = add(item, gear(7, 0.4, ink), [0.52, -0.58, 0]);
  item.userData.wheels = [[large, 1], [small, -1.5], [tiny, -12 / 7]];
  return item;
}

export function database() {
  const item = group();
  item.userData.disks = [light, accent, white].map((material, i) => {
    const disk = add(item, group(), [0, (i - 1) * 0.46, 0]);
    add(disk, turned([[0, -0.19], [0.62, -0.19], [0.66, -0.15], [0.66, 0.15], [0.62, 0.19], [0, 0.19]], material));
    for (const x of [-0.12, 0.02]) add(disk, ball(0.035, ink), [x, 0, 0.65]);
    return disk;
  });
  return item;
}

export function truck() {
  const item = group();
  add(item, box(1.7, 0.1, 0.66, ink, 0.04), [0, -0.36, 0]);
  add(item, box(1.12, 0.84, 0.72, white, 0.06), [-0.32, 0.12, 0]);
  add(item, box(0.52, 0.6, 0.68, accent, 0.1), [0.58, 0, 0]);
  add(item, box(0.06, 0.24, 0.52, glass, 0.02), [0.83, 0.1, 0]);
  for (const z of [-0.345, 0.345]) add(item, box(0.24, 0.22, 0.02, glass, 0.01), [0.64, 0.12, z]);
  add(item, pill(0.035, 0.4, ink), [-0.38, 0.12, 0.37], [0, 0, Math.PI / 2]);
  add(item, slab(outline([[0, 0.13], [0.2, 0], [0, -0.13]]), 0.03, ink, 0.02), [-0.16, 0.12, 0.37]);
  item.userData.wheels = [-0.55, 0.5].flatMap((x) => [-0.32, 0.32].map((z) => {
    const wheel = add(item, group(), [x, -0.45, z]);
    add(wheel, tube(0.2, 0.2, 0.15, ink), [], [Math.PI / 2, 0, 0]);
    add(wheel, tube(0.09, 0.09, 0.17, light), [], [Math.PI / 2, 0, 0]);
    add(wheel, box(0.05, 0.14, 0.18, white, 0.01));
    return wheel;
  }));
  return item;
}

export function clipboard() {
  const item = group();
  add(item, box(1.1, 1.45, 0.08, ink, 0.05));
  add(item, box(0.94, 1.22, 0.03, white, 0.01), [0, -0.05, 0.05]);
  add(item, box(0.44, 0.16, 0.12, steel, 0.04), [0, 0.68, 0.05]);
  item.userData.checks = [0.32, -0.02, -0.36].map((y) => {
    add(item, pill(0.032, 0.4, light), [0.16, y, 0.07], [0, 0, Math.PI / 2]);
    return add(item, checkMark(0.2, accent), [-0.29, y, 0.08]);
  });
  return item;
}

export function cone() {
  const item = group();
  add(item, box(1.1, 0.1, 1.1, ink, 0.05), [0, 0.05, 0]);
  add(item, turned([[0, 0.1], [0.4, 0.1], [0.075, 1.32], [0.04, 1.36], [0, 1.36]], accent));
  add(item, turned([[0.318, 0.45], [0.325, 0.46], [0.252, 0.74], [0.24, 0.74]], white));
  add(item, turned([[0.205, 0.88], [0.21, 0.88], [0.157, 1.08], [0.15, 1.08]], white));
  return item;
}

export function barrier() {
  const item = group();
  for (const x of [-0.75, 0.75]) {
    add(item, box(0.1, 1.05, 0.1, ink, 0.03), [x, 0.52, 0]);
    add(item, box(0.14, 0.08, 0.6, ink, 0.03), [x, 0.04, 0]);
  }
  const board = add(item, box(1.9, 0.36, 0.09, white, 0.04), [0, 0.8, 0.08]);
  for (const x of [-0.66, -0.22, 0.22, 0.66]) {
    add(board, slab(outline([[-0.15, -0.17], [0.01, -0.17], [0.15, 0.17], [-0.01, 0.17]]), 0.01, accent, 0.004), [x, 0, 0.048]);
  }
  add(item, box(1.6, 0.16, 0.07, white, 0.03), [0, 0.4, 0.06]);
  return item;
}

export function openBook() {
  const item = group();
  for (const side of [-1, 1]) {
    const half = add(item, group(), [0, 0, 0], [0, 0, side * 0.14]);
    add(half, box(0.98, 0.05, 1.3, ink, 0.02), [side * 0.49, -0.07, 0]);
    add(half, box(0.92, 0.1, 1.2, white, 0.03), [side * 0.47, 0, 0]);
    for (let i = 0; i < 5; i++) {
      const line = add(half, pill(0.016, i === 4 ? 0.3 : 0.6, i === 0 && side < 0 ? accent : light), [side * 0.47 - (i === 4 ? 0.15 : 0), 0.05, -0.4 + i * 0.18], [0, 0, Math.PI / 2]);
      line.castShadow = false;
    }
  }
  return item;
}

export function pencil() {
  const hex = (top, bottom, h, material) => mesh(new THREE.CylinderGeometry(top, bottom, h, 6), material);
  const item = group();
  add(item, hex(0.1, 0.1, 1.3, accent), [0, 0.15, 0]);
  add(item, hex(0.1, 0.035, 0.22, white), [0, -0.61, 0]);
  add(item, hex(0.035, 0.004, 0.09, ink), [0, -0.765, 0]);
  add(item, tube(0.102, 0.102, 0.12, steel), [0, 0.84, 0]);
  add(item, tube(0.095, 0.095, 0.14, ink), [0, 0.96, 0]);
  return item;
}

export function envelope() {
  const item = group();
  add(item, box(1.6, 1.05, 0.12, white, 0.05));
  add(item, slab(outline([[-0.74, 0.46], [0.74, 0.46], [0, -0.14]]), 0.03, light, 0.025), [0, 0, 0.07]);
  add(item, tube(0.14, 0.14, 0.05, accent), [0, -0.06, 0.12], [Math.PI / 2, 0, 0]);
  return item;
}

export function paperPlane() {
  const item = group();
  const wing = (side) => slab(outline([[0.9, 0], [-0.7, side * 0.62], [-0.52, side * 0.06]]), 0.02, white, 0.008);
  add(item, wing(1), [0, 0, 0], [0.22 - Math.PI / 2, 0, 0]);
  add(item, wing(-1), [0, 0, 0], [-0.22 - Math.PI / 2, 0, 0]);
  add(item, slab(outline([[0.9, 0], [-0.56, 0], [-0.62, -0.3]]), 0.03, accent, 0.008));
  return item;
}

export function phone() {
  const item = group();
  add(item, box(0.62, 1.2, 0.09, ink, 0.09));
  add(item, box(0.55, 1.1, 0.02, white, 0.06), [0, 0, 0.042]);
  add(item, box(0.42, 0.26, 0.02, accent, 0.05), [0, 0.3, 0.055]);
  for (const y of [0.02, -0.14, -0.3]) add(item, pill(0.028, 0.34, light), [0, y, 0.052], [0, 0, Math.PI / 2]);
  return item;
}

export function cursorArrow() {
  const item = group();
  add(item, slab(outline([[0, 0.5], [0, -0.32], [0.18, -0.16], [0.31, -0.45], [0.45, -0.39], [0.32, -0.11], [0.56, -0.09]]), 0.14, ink, 0.04), [-0.25, 0, 0]);
  return item;
}

// Desk, stool and the round base they stand on. The desktop is at y = 1.12.
export function desk() {
  const item = group();
  add(item, box(3.6, 0.09, 1.25, white, 0.04), [0, 1.075, 1.05]);
  for (const x of [-1.6, 1.6]) for (const z of [0.6, 1.5]) add(item, pill(0.045, 0.94, ink), [x, 0.52, z]);
  add(item, tube(0.34, 0.34, 0.12, ink), [0, 0.74, 0]);
  add(item, tube(0.06, 0.06, 0.7, steel), [0, 0.36, 0]);
  add(item, tube(0.3, 0.34, 0.05, ink), [0, 0.03, 0]);
  return item;
}

export function plinth(radius, height = 0.22) {
  return turned([[0, -height], [radius - 0.05, -height], [radius, -height + 0.05], [radius, -0.05], [radius - 0.05, 0], [0, 0]], light);
}

async function logoTexture(url, width, height) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return canvasTexture(width, height, (context) => {
    const scale = Math.min(width / image.width, height / image.height);
    const w = image.width * scale;
    const h = image.height * scale;
    context.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
  });
}

export function skillBlock({ logo, wide }) {
  const width = wide ? 3.5 : 0.82;
  const item = group();
  add(item, box(width, 0.82, 0.82, wide ? ink : white, 0.1));
  const label = new THREE.PlaneGeometry(wide ? 2.6 : 0.5, wide ? 0.38 : 0.5);
  logoTexture(logo, wide ? 1200 : 256, wide ? 176 : 256).then((map) => {
    const print = new THREE.Mesh(label, new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false }));
    add(item, print, [0, 0, 0.413]);
  });
  return item;
}
