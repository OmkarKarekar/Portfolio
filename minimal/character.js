// A cartoon Omkar: swept dark hair, moustache, trimmed beard, tan shirt.
import * as THREE from "../vendor/three.min.js";
import { add, ball, box, group, mesh, pill, slab, tube } from "./shapes.js";

const matte = (color, roughness = 0.6) => new THREE.MeshStandardMaterial({ color, roughness });
const SKIN = matte(0xdba47c, 0.55);
const STUBBLE = matte(0xb07f62, 0.8);
const HAIR = matte(0x1c1513, 0.5);
const SHIRT = matte(0xd3bd9f, 0.8);
const SHIRT_TRIM = matte(0xc2aa8a, 0.8);
const TROUSERS = matte(0x0f3344, 0.8);
const EYE = matte(0x17100e, 0.12);
const WHITE = matte(0xffffff, 0.4);

const HEAD = 0.62;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, low, high) => Math.min(Math.max(v, low), high);
const smoothstep = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

// Reads a line given as [angle from the face, height] points.
function heightAt(line, angle) {
  for (let i = 1; i < line.length; i++) {
    const [a0, y0] = line[i - 1];
    const [a1, y1] = line[i];
    if (angle <= a1) return lerp(y0, y1, smoothstep(a0, a1, angle));
  }
  return line.at(-1)[1];
}
const HAIRLINE = [[0, 0.56], [0.55, 0.5], [0.95, 0.3], [1.15, -0.02], [1.4, -0.06], [1.62, 0.14], [1.95, -0.3], [3.2, -0.52]];
const BEARD_LINE = [[0, -0.66], [0.3, -0.64], [0.6, -0.6], [1, -0.5], [1.3, -0.22], [1.5, -0.2], [1.75, -1.3]];

// Point on the head in a given direction: a sphere with a narrower jaw.
function onHead(direction, offset = 0) {
  const jaw = smoothstep(0.15, -0.95, direction.y);
  const r = HEAD + offset;
  return new THREE.Vector3(
    direction.x * r * 0.92 * (1 - 0.07 * jaw),
    direction.y * r * 1.07,
    direction.z * r * (0.96 - 0.04 * jaw)
  );
}

function sculpt(material, offsetAt) {
  const geometry = new THREE.SphereGeometry(1, 200, 150);
  const position = geometry.attributes.position;
  const direction = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    direction.fromBufferAttribute(position, i).normalize();
    const point = onHead(direction, offsetAt(direction, Math.abs(Math.atan2(direction.x, direction.z))));
    position.setXYZ(i, point.x, point.y, point.z);
  }
  geometry.computeVertexNormals();
  return mesh(geometry, material);
}

const skull = sculpt(SKIN, () => 0);
const hair = sculpt(HAIR, (d, angle) => {
  const mask = smoothstep(-0.09, 0.09, d.y - heightAt(HAIRLINE, angle));
  const top = Math.max(d.y, 0) ** 2;
  const quiff = smoothstep(0.45, 0.8, d.y) * Math.max(d.z + 0.25, 0) * 0.16;
  const strands = Math.sin(d.x * 30 + d.z * 9) * 0.007 * smoothstep(0.2, 0.7, d.y);
  return lerp(-0.05, 0.032 + top * 0.07 + quiff + d.x * top * 0.07 + strands, mask);
});
const stubble = sculpt(STUBBLE, (d, angle) =>
  lerp(-0.012, 0.009, smoothstep(-0.05, 0.05, heightAt(BEARD_LINE, angle) - d.y)));

function createHead() {
  const head = group(skull.clone(), hair.clone(), stubble.clone());
  const face = (child, x, y, offset = 0, rotation) => {
    const z = Math.sqrt(1 - x * x - y * y);
    const point = onHead(new THREE.Vector3(x, y, z), offset);
    return add(head, child, point.toArray(), rotation ?? [-y * 0.6, x * 1.1, 0]);
  };

  for (const side of [-1, 1]) {
    const ear = ball(0.13, SKIN);
    ear.scale.set(0.5, 1, 0.75);
    add(head, ear, [side * 0.58, -0.02, -0.02], [0, side * 0.3, side * -0.12]);
    const brow = pill(0.03, 0.15, HAIR);
    face(brow, side * 0.33, 0.31, 0.012, [0, side * 0.35, Math.PI / 2 + side * -0.13]);
    const half = pill(0.034, 0.13, HAIR);
    half.scale.z = 0.7;
    face(half, side * 0.115, -0.285, 0.014, [0.1, side * 0.2, Math.PI / 2 + side * -0.28]);
  }

  const eyes = [-1, 1].map((side) => {
    const eye = group();
    const pupil = add(eye, ball(0.066, EYE));
    pupil.scale.set(0.9, 1.2, 0.5);
    add(eye, ball(0.018, WHITE), [0.022, 0.034, 0.03]);
    return face(eye, side * 0.31, 0.06, 0.0);
  });

  const nose = ball(0.075, SKIN);
  nose.scale.set(0.95, 0.9, 0.9);
  face(nose, 0, -0.12, 0.02);

  const smile = new THREE.Shape();
  smile.moveTo(-0.15, 0.03);
  smile.quadraticCurveTo(0, -0.015, 0.15, 0.03);
  smile.quadraticCurveTo(0, -0.21, -0.15, 0.03);
  face(slab(smile, 0.02, WHITE, 0.006), 0, -0.4, 0.012, [0.36, 0, 0]);
  return { head, eyes };
}

function createArm(side) {
  const shoulder = group();
  add(shoulder, pill(0.145, 0.36, SHIRT), [0, -0.21, 0]);
  const elbow = add(shoulder, group(), [0, -0.45, 0]);
  add(elbow, pill(0.128, 0.28, SHIRT), [0, -0.17, 0]);
  add(elbow, tube(0.132, 0.138, 0.09, SHIRT_TRIM), [0, -0.36, 0]);
  const hand = add(elbow, group(), [0, -0.5, 0]);
  const palm = add(hand, ball(0.13, SKIN));
  palm.scale.set(0.8, 1.05, 0.62);
  for (let i = 0; i < 4; i++) {
    add(hand, pill(0.034, 0.09, SKIN), [(i - 1.5) * 0.052, -0.15, 0.01], [0, 0, (i - 1.5) * 0.12]);
  }
  add(hand, pill(0.036, 0.07, SKIN), [side * -0.11, -0.03, 0.03], [0, 0, side * -0.7]);
  return { shoulder, elbow, hand };
}

function createLeg() {
  const hip = group();
  add(hip, pill(0.175, 0.36, TROUSERS), [0, -0.25, 0]);
  const knee = add(hip, group(), [0, -0.52, 0]);
  add(knee, pill(0.155, 0.34, TROUSERS), [0, -0.22, 0]);
  const shoe = add(knee, group(), [0, -0.52, 0.07]);
  add(shoe, box(0.29, 0.17, 0.5, WHITE, 0.085), [0, 0, 0]);
  add(shoe, box(0.31, 0.06, 0.53, TROUSERS, 0.03), [0, -0.08, 0]);
  return { hip, knee };
}

function createTorso() {
  const profile = [[0, -0.12], [0.3, -0.12], [0.36, -0.06], [0.37, 0.15], [0.4, 0.5], [0.42, 0.72], [0.38, 0.86], [0.26, 0.95], [0.13, 1], [0, 1]];
  const curve = new THREE.CatmullRomCurve3(profile.map(([x, y]) => new THREE.Vector3(x, y, 0)));
  const points = curve.getPoints(48).map((p) => new THREE.Vector2(Math.max(p.x, 0), p.y));
  const body = mesh(new THREE.LatheGeometry(points, 64), SHIRT);
  body.scale.set(1.12, 1, 0.78);

  const torso = group(body);
  add(torso, tube(0.15, 0.17, 0.3, SKIN), [0, 1.04, 0]);
  for (const side of [-1, 1]) {
    const flap = new THREE.Shape();
    flap.moveTo(0, 0);
    flap.lineTo(side * 0.2, 0.13);
    flap.lineTo(side * 0.27, 0.02);
    flap.lineTo(side * 0.13, -0.15);
    add(torso, slab(flap, 0.025, SHIRT_TRIM, 0.015), [side * 0.015, 0.95, 0.225], [-0.55, side * 0.42, 0]);
  }
  add(torso, box(0.075, 0.8, 0.03, SHIRT_TRIM, 0.012), [0, 0.42, 0.3], [0.05, 0, 0]);
  for (let i = 0; i < 4; i++) {
    add(torso, ball(0.02, TROUSERS), [0, 0.12 + i * 0.19, 0.305 + i * 0.008]);
  }
  add(torso, box(0.2, 0.2, 0.025, SHIRT_TRIM, 0.012), [0.2, 0.6, 0.3], [0.02, 0.4, 0]);
  return torso;
}

// The origin is at the hips. Joints can be posed and animated directly.
export function createCharacter() {
  const root = group();
  const torso = add(root, createTorso());
  const { head, eyes } = createHead();
  add(torso, head, [0, 1.68, 0.02]);
  const arms = [-1, 1].map((side) => {
    const arm = createArm(side);
    add(torso, arm.shoulder, [side * 0.44, 0.78, 0], [0, 0, side * 0.16]);
    return arm;
  });
  const legs = [-1, 1].map((side) => {
    const leg = createLeg();
    add(root, leg.hip, [side * 0.19, -0.04, 0]);
    return leg;
  });
  return {
    root, torso, head, eyes,
    armLeft: arms[1], armRight: arms[0], legs,
    look(x, y) {
      head.rotation.y = clamp(x, -0.7, 0.7);
      head.rotation.x = clamp(y, -0.35, 0.35);
    },
  };
}

export const STANDING_HEIGHT = 1.19;
