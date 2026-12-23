// The request workflow: a marble run where each ball is a service request that
// passes through approval and automation until it is resolved.
import * as THREE from "../vendor/three.min.js";
import { add, ball, group, mesh, paint, pill, plinth, ring } from "./shapes.js";

const RADIUS = 0.25;
const RAIL_GAP = 0.17;
const RAIL_RADIUS = 0.045;
// Height of a ball's centre above the centre line of the two rails.
const RIDE_HEIGHT = Math.sqrt((RADIUS + RAIL_RADIUS) ** 2 - RAIL_GAP ** 2);
const TOP = 4.1;
const UP = new THREE.Vector3(0, 1, 0);

export const STEPS = [0.04, 0.27, 0.56, 0.82];

// A spiral that widens on the way down, then levels out.
function createTrack() {
  const points = [];
  let angle = 0;
  let radius = 0;
  for (let i = 0; i <= 44; i++) {
    const t = i / 44;
    angle = -0.75 + t * 2.05 * Math.PI * 2;
    radius = 0.95 + 1.5 * t;
    points.push([angle, radius, TOP - (TOP - 0.5) * (t * 0.88 + 0.12 * t * t)]);
  }
  for (let i = 1; i <= 8; i++) points.push([angle + i * 0.15, radius, 0.42]);
  const curve = new THREE.CatmullRomCurve3(
    points.map(([a, r, y]) => new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r)),
    false,
    "centripetal"
  );
  curve.arcLengthDivisions = 800;
  return curve;
}

export function createWorkflow() {
  const curve = createTrack();
  const length = curve.getLength();
  const run = group();
  const sideAt = (t) => curve.getTangentAt(t).cross(UP).normalize();

  add(run, plinth(3.1));
  for (const offset of [RAIL_GAP, -RAIL_GAP]) {
    const points = [];
    for (let i = 0; i <= 220; i++) {
      points.push(curve.getPointAt(i / 220).addScaledVector(sideAt(i / 220), offset));
    }
    const rail = new THREE.CatmullRomCurve3(points);
    run.add(mesh(new THREE.TubeGeometry(rail, 440, RAIL_RADIUS, 10), paint.ink));
  }

  // Ties hold the rails together; posts stand under every few of them.
  const ties = Math.round(length / 0.42);
  for (let i = 0; i <= ties; i++) {
    const point = curve.getPointAt(i / ties);
    const tie = pill(0.026, RAIL_GAP * 2, paint.ink);
    tie.position.copy(point);
    tie.quaternion.setFromUnitVectors(UP, sideAt(i / ties));
    run.add(tie);
    if (i % 5 === 2) add(run, pill(0.045, point.y - 0.09, paint.white), [point.x, point.y / 2, point.z]);
  }

  const gates = STEPS.map((t) => {
    const gate = ring(0.52, 0.08, paint.white.clone());
    gate.position.copy(curve.getPointAt(t)).y += RIDE_HEIGHT;
    gate.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), curve.getTangentAt(t));
    run.add(gate);
    return gate;
  });

  // A ball whose place on the track is set with moveTo(0 to 1).
  function createRequest() {
    const request = group(ball(RADIUS, paint.accent));
    const band = ring(RADIUS * 0.985, 0.022, paint.white);
    request.add(band);
    run.add(request);
    let distance = 0;
    const roll = new THREE.Quaternion();
    const moveTo = (t) => {
      const place = Math.min(Math.max(t, 0), 0.985);
      request.position.copy(curve.getPointAt(place)).y += RIDE_HEIGHT;
      roll.setFromAxisAngle(sideAt(place).negate(), (place * length - distance) / RADIUS);
      request.quaternion.premultiply(roll);
      distance = place * length;
    };
    moveTo(0);
    return { object: request, moveTo };
  }

  return { run, gates, createRequest };
}
