// Hero scene: a marble run that acts out a service request. Each marble is a
// request that rolls through approval and automation until it is resolved.
// GSAP builds the run on load and turns it as the hero scrolls away.
import * as THREE from "../vendor/three.min.js";
import { gsap } from "../vendor/gsap.min.js";
import { addKeyLight, createStage, reducedMotion } from "./stage.js";

const ORANGE = 0xff4d12;
const MARBLE_RADIUS = 0.25;
const RAIL_GAP = 0.17;
const RAIL_RADIUS = 0.045;
// Height of a marble's centre above the centre line of the two rails.
const RIDE_HEIGHT = Math.sqrt((MARBLE_RADIUS + RAIL_RADIUS) ** 2 - RAIL_GAP ** 2);
const TOP = 4.3;
const TRAY_SLOTS = 5;
const SECONDS_BETWEEN_REQUESTS = 5;
const UP = new THREE.Vector3(0, 1, 0);

const GATES = [
  { id: "request", at: 0.04 },
  { id: "approval", at: 0.27 },
  { id: "automation", at: 0.56 },
  { id: "resolved", at: 0.82 },
];

// A spiral that widens on the way down, then levels out into the stretch where
// finished marbles queue up.
function createTrack() {
  const points = [];
  const turns = 2.05;
  const steps = 44;
  const startAngle = -0.75;
  let angle = 0;
  let radius = 0;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    angle = startAngle + t * turns * Math.PI * 2;
    radius = 0.95 + 1.5 * t;
    const y = TOP - (TOP - 0.5) * (t * 0.88 + 0.12 * t * t);
    points.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius));
  }
  for (let i = 1; i <= 8; i++) {
    const a = angle + i * 0.15;
    const y = i === 1 ? 0.44 : 0.42;
    points.push(new THREE.Vector3(Math.cos(a) * radius, y, Math.sin(a) * radius));
  }
  const curve = new THREE.CatmullRomCurve3(points, false, "centripetal");
  curve.arcLengthDivisions = 800;
  return curve;
}

function sideAt(curve, u) {
  return curve.getTangentAt(u).cross(UP).normalize();
}

function createRail(curve, offset, material) {
  const points = [];
  for (let i = 0; i <= 220; i++) {
    const u = i / 220;
    points.push(curve.getPointAt(u).addScaledVector(sideAt(curve, u), offset));
  }
  const rail = new THREE.CatmullRomCurve3(points);
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(rail, 440, RAIL_RADIUS, 10), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createMarbleTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  context.fillStyle = "#ff5c14";
  context.fillRect(0, 0, 256, 128);
  context.fillStyle = "#ffffff";
  context.fillRect(0, 54, 256, 20);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createMarbleRun(container, { labels, onResolved }) {
  const curve = createTrack();
  const length = curve.getLength();
  const run = new THREE.Group();
  // GSAP turns the pivot; dragging and the idle sway turn the run inside it.
  const pivot = new THREE.Group();
  pivot.add(run);
  const marbles = [];
  let resolvedCount = 0;
  let sinceLast = SECONDS_BETWEEN_REQUESTS - 2;

  const white = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12,
  });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xdfe3ff, metalness: 1, roughness: 0.14 });
  const marbleMaterial = new THREE.MeshPhysicalMaterial({
    map: createMarbleTexture(), roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05,
  });
  const marbleGeometry = new THREE.SphereGeometry(MARBLE_RADIUS, 40, 28);

  const rails = [createRail(curve, RAIL_GAP, chrome), createRail(curve, -RAIL_GAP, chrome)];
  run.add(...rails);

  // Ties hold the rails together; posts stand under every few of them.
  const tieGeometry = new THREE.CylinderGeometry(0.028, 0.028, RAIL_GAP * 2, 8);
  const tieCount = Math.round(length / 0.42);
  const ties = [];
  const posts = [];
  for (let i = 0; i <= tieCount; i++) {
    const u = i / tieCount;
    const point = curve.getPointAt(u);
    const tie = new THREE.Mesh(tieGeometry, chrome);
    tie.position.copy(point);
    tie.quaternion.setFromUnitVectors(UP, sideAt(curve, u));
    tie.castShadow = true;
    run.add(tie);
    ties.push(tie);

    if (i % 5 === 2) {
      const height = point.y;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, height, 14), white);
      post.position.set(point.x, height / 2, point.z);
      post.castShadow = true;
      post.receiveShadow = true;
      run.add(post);
      posts.push(post);
    }
  }

  const base = new THREE.Mesh(new THREE.CylinderGeometry(3.15, 3.15, 0.24, 96), white);
  base.position.y = -0.12;
  base.receiveShadow = true;
  base.castShadow = true;
  run.add(base);

  const gates = GATES.map(({ id, at }) => {
    const material = new THREE.MeshPhysicalMaterial({
      color: 0xffffff, roughness: 0.25, clearcoat: 1, emissive: ORANGE, emissiveIntensity: 0,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.075, 20, 64), material);
    ring.position.copy(curve.getPointAt(at)).y += RIDE_HEIGHT;
    ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), curve.getTangentAt(at));
    ring.castShadow = true;
    run.add(ring);
    return { ring, distance: at * length, glow: 0, label: labels[id] };
  });

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.ShadowMaterial({ color: 0x05082e, opacity: 0.45 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.24;
  floor.receiveShadow = true;

  function placeMarble(marble) {
    const u = Math.min(marble.distance / length, 1);
    marble.mesh.position.copy(curve.getPointAt(u)).y += RIDE_HEIGHT;
  }

  function sendRequest() {
    const mesh = new THREE.Mesh(marbleGeometry, marbleMaterial);
    mesh.castShadow = true;
    // Turn the white band across the track so the rolling is easy to see.
    mesh.rotation.z = Math.PI / 2;
    mesh.rotation.y = Math.random();
    const marble = { mesh, distance: 0.05, speed: 0.4, passed: 0, wait: 0 };
    marbles.push(marble);
    run.add(mesh);
    placeMarble(marble);
    sinceLast = 0;
  }

  function moveMarble(marble, target, dt) {
    const before = marble.distance;
    if (reducedMotion.matches) {
      // Step from gate to gate instead of rolling.
      marble.wait -= dt;
      if (marble.wait > 0) return;
      marble.wait = 0.7;
      marble.distance = marble.passed < gates.length ? gates[marble.passed].distance : target;
    } else {
      const drop = TOP - curve.getPointAt(Math.min(before / length, 1)).y;
      const rolling = 0.9 + Math.sqrt(drop) * 1.55;
      const braking = Math.sqrt(Math.max(target - before, 0) * 5);
      marble.speed += (Math.min(rolling, braking) - marble.speed) * Math.min(dt * 6, 1);
      marble.distance = Math.min(before + marble.speed * dt, target);
      const axis = sideAt(curve, Math.min(marble.distance / length, 1)).negate();
      const turn = (marble.distance - before) / MARBLE_RADIUS;
      marble.mesh.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(axis, turn));
    }
    placeMarble(marble);
  }

  function updateGates(marble) {
    const gate = gates[marble.passed];
    if (!gate || marble.distance < gate.distance) return;
    marble.passed += 1;
    gate.glow = 1;
    if (!reducedMotion.matches) {
      gsap.fromTo(gate.ring.scale, { x: 1.3, y: 1.3, z: 1.3 }, { x: 1, y: 1, z: 1, duration: 0.9, ease: "elastic.out(1, 0.4)" });
    }
    if (marble.passed === gates.length) onResolved((resolvedCount += 1));
  }

  // Drag to turn the run; it keeps some momentum and drifts back to a slow sway.
  let turn = 0;
  let turnSpeed = 0;
  let dragX = null;
  let time = 0;
  const lean = new THREE.Vector2();
  const leanTarget = new THREE.Vector2();

  function onFrame(dt) {
    time += dt;
    sinceLast += dt;
    if (!reducedMotion.matches && sinceLast > SECONDS_BETWEEN_REQUESTS) sendRequest();

    // The oldest marble leaves once the tray is full, and the rest move up.
    if (marbles.filter((marble) => marble.passed === gates.length).length > TRAY_SLOTS) {
      marbles[0].leaving = true;
    }
    if (marbles[0]?.leaving) {
      const scale = marbles[0].mesh.scale.x - dt * 4;
      if (scale > 0) marbles[0].mesh.scale.setScalar(scale);
      else run.remove(marbles.shift().mesh);
    }
    marbles.forEach((marble, index) => {
      moveMarble(marble, length - 0.2 - index * MARBLE_RADIUS * 2.02, dt);
      updateGates(marble);
    });

    for (const gate of gates) {
      gate.glow = Math.max(gate.glow - dt * 0.9, 0);
      gate.ring.material.emissiveIntensity = gate.glow * 1.6;
      gate.label.classList.toggle("is-active", gate.glow > 0.25);
    }

    if (dragX === null) {
      turn += turnSpeed * dt;
      turnSpeed *= Math.exp(-dt * 2.5);
    }
    if (!reducedMotion.matches) lean.lerp(leanTarget, Math.min(dt * 4, 1));
    const sway = reducedMotion.matches ? 0 : Math.sin(time * 0.35) * 0.12;
    run.rotation.y = turn + sway + lean.x * 0.18;
    run.rotation.x = lean.y * 0.06;
    placeLabels();
  }

  const stage = createStage(container, {
    fov: 28,
    onFrame,
    onResize(camera, aspect) {
      // Keep the whole run in view on narrow and wide stages alike.
      const distance = Math.max(14.8, 14.6 / Math.min(aspect, 1.4));
      camera.position.set(0, 0.5, 1).normalize().multiplyScalar(distance);
      camera.position.y += 1.6;
      camera.lookAt(0, 1.6, 0);
    },
  });
  const { scene, camera, canvas } = stage;
  scene.add(pivot, floor);
  addKeyLight(scene, [-5, 10, 5], 6.5, 1.9);

  const projected = new THREE.Vector3();
  function placeLabels() {
    pivot.updateMatrixWorld();
    for (const { ring, label } of gates) {
      ring.getWorldPosition(projected);
      projected.y += 0.68;
      projected.project(camera);
      const x = ((projected.x + 1) / 2) * container.clientWidth;
      const y = ((1 - projected.y) / 2) * container.clientHeight;
      label.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
    }
  }

  canvas.addEventListener("pointerdown", (event) => {
    dragX = event.clientX;
    turnSpeed = 0;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (dragX === null) return;
    const moved = (event.clientX - dragX) * 0.008;
    dragX = event.clientX;
    turn += moved;
    turnSpeed = reducedMotion.matches ? 0 : Math.max(-4, Math.min(4, moved * 40));
  });
  for (const type of ["pointerup", "pointercancel"]) {
    canvas.addEventListener(type, () => (dragX = null));
  }
  addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    leanTarget.set(event.clientX / innerWidth - 0.5, event.clientY / innerHeight - 0.5);
  });

  function build() {
    const drawn = { part: 0 };
    const draw = () => {
      for (const { geometry } of rails) {
        geometry.setDrawRange(0, Math.floor((geometry.index.count * drawn.part) / 6) * 6);
      }
    };
    draw();
    gsap.timeline({ defaults: { ease: "back.out(1.6)" } })
      .from(base.scale, { x: 0, z: 0, duration: 0.8, ease: "expo.out" })
      .from(posts.map((post) => post.scale), { y: 0, duration: 0.6, stagger: 0.05 }, 0.25)
      .from(posts.map((post) => post.position), { y: 0, duration: 0.6, stagger: 0.05 }, 0.25)
      .to(drawn, { part: 1, duration: 1.4, ease: "power2.inOut", onUpdate: draw }, 0.5)
      .from(ties.map((tie) => tie.scale), { x: 0, y: 0, z: 0, duration: 0.3, stagger: 1.1 / ties.length }, 0.7)
      .from(gates.map((gate) => gate.ring.scale), { x: 0, y: 0, z: 0, duration: 0.6, stagger: 0.18 }, 0.9)
      .from(gates.map((gate) => gate.label), { opacity: 0, duration: 0.3, stagger: 0.18, ease: "none" }, 1.1);
    gsap.fromTo(pivot.rotation, { y: -1.6 }, { y: 0, duration: 2.2, ease: "power3.out" });

    // Leaving the hero turns the run and tips it towards the visitor.
    const scroll = new THREE.Group();
    pivot.add(scroll);
    scroll.add(run);
    gsap.to(scroll.rotation, {
      y: 1.5,
      x: 0.22,
      ease: "none",
      scrollTrigger: { trigger: container, start: "center center", end: "bottom top", scrub: 0.6 },
    });
  }
  if (!reducedMotion.matches) build();

  return { sendRequest };
}
