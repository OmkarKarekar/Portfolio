// Small helpers for building models out of simple shapes, and the palette.
import * as THREE from "../vendor/three.min.js";

const matte = (color, roughness = 0.62) => new THREE.MeshStandardMaterial({ color, roughness });

// ServiceNow's deep teal and green on a grey scale. Only the character has
// colours of his own.
export const paint = {
  white: matte(0xfafafa),
  light: matte(0xd6dcde),
  mid: matte(0x93a3a9),
  ink: matte(0x0b3547, 0.45),
  accent: matte(0x62d84e, 0.5),
  steel: new THREE.MeshStandardMaterial({ color: 0xcfcfd6, metalness: 0.9, roughness: 0.28 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x15151a, metalness: 0.4, roughness: 0.08 }),
};

export function mesh(geometry, material) {
  const result = new THREE.Mesh(geometry, material);
  result.castShadow = true;
  result.receiveShadow = true;
  return result;
}

export function add(parent, child, [x = 0, y = 0, z = 0] = [], [rx = 0, ry = 0, rz = 0] = []) {
  child.position.set(x, y, z);
  child.rotation.set(rx, ry, rz);
  parent.add(child);
  return child;
}

export function group(...children) {
  const result = new THREE.Group();
  if (children.length) result.add(...children);
  return result;
}

export const box = (w, h, d, material, radius = 0.05) =>
  mesh(new THREE.RoundedBoxGeometry(w, h, d, 5, Math.min(radius, w / 2.01, h / 2.01, d / 2.01)), material);
export const tube = (top, bottom, h, material) =>
  mesh(new THREE.CylinderGeometry(top, bottom, h, 48), material);
export const ball = (r, material) => mesh(new THREE.SphereGeometry(r, 36, 26), material);
export const pill = (r, length, material) => mesh(new THREE.CapsuleGeometry(r, length, 10, 28), material);
export const ring = (r, thickness, material, arc = Math.PI * 2) =>
  mesh(new THREE.TorusGeometry(r, thickness, 18, 56, arc), material);
export const turned = (points, material) =>
  mesh(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 56), material);

// Extrudes an outline, centred on its depth.
export function slab(shape, depth, material, bevel = 0.03) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 24,
  });
  geometry.translate(0, 0, -depth / 2);
  return mesh(geometry, material);
}

export function outline(points) {
  return new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
}

export function plinth(radius, height = 0.22) {
  return turned([[0, -height], [radius - 0.05, -height], [radius, -height + 0.05], [radius, -0.05], [radius - 0.05, 0], [0, 0]], paint.light);
}
