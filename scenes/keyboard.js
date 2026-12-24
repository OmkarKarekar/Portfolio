// Skills scene: a small keyboard with one key per skill. The keys and the
// skill buttons on the page drive each other.
import * as THREE from "../vendor/three.min.js";
import { gsap } from "../vendor/gsap.min.js";
import { addKeyLight, createStage, reducedMotion } from "./stage.js";

const KEY = 1;
const GAP = 0.14;
const KEY_HEIGHT = 0.62;
const COLUMNS = 3;
const TRAVEL = 0.2;

// Keycaps are narrower at the top than at the bottom.
function createKeycap(width) {
  const geometry = new THREE.RoundedBoxGeometry(width, KEY_HEIGHT, KEY, 6, 0.13);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const inset = 0.16 * (position.getY(i) / KEY_HEIGHT + 0.5);
    position.setX(i, position.getX(i) * (1 - inset / width));
    position.setZ(i, position.getZ(i) * (1 - inset));
  }
  geometry.computeVertexNormals();
  return geometry;
}

async function createLogo(url, width, height, renderer) {
  const image = new Image();
  image.src = url;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = 1024 * Math.min(width / height, 1);
  canvas.height = canvas.width * (height / width);
  const scale = Math.min(canvas.width / image.width, canvas.height / image.height);
  const w = image.width * scale;
  const h = image.height * scale;
  canvas.getContext("2d").drawImage(image, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false });
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  logo.rotation.x = -Math.PI / 2;
  logo.position.y = KEY_HEIGHT / 2 + 0.004;
  return logo;
}

export function createKeyboard(container, { skills, onSelect }) {
  const board = new THREE.Group();
  const pitch = KEY + GAP;
  const boardWidth = COLUMNS * pitch + GAP + 0.24;
  const rows = Math.ceil(skills.filter((skill) => !skill.wide).length / COLUMNS) + 1;
  const boardDepth = rows * pitch + GAP + 0.24;

  const whiteCap = { color: 0xffffff, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3 };
  const caseMaterial = new THREE.MeshPhysicalMaterial({ color: 0x10154f, roughness: 0.35, clearcoat: 1 });
  const body = new THREE.Mesh(new THREE.RoundedBoxGeometry(boardWidth, 0.6, boardDepth, 8, 0.22), caseMaterial);
  body.position.y = -0.32;
  body.castShadow = true;
  body.receiveShadow = true;
  board.add(body);

  let selected = null;
  let hovered = null;
  let time = 0;

  const keys = skills.map((skill, index) => {
    const width = skill.wide ? COLUMNS * pitch - GAP : KEY;
    const material = new THREE.MeshPhysicalMaterial(
      skill.wide ? { ...whiteCap, color: 0x1f2be0 } : whiteCap
    );
    const cap = new THREE.Mesh(createKeycap(width), material);
    cap.castShadow = true;
    cap.receiveShadow = true;
    const column = skill.wide ? 1 : index % COLUMNS;
    const row = skill.wide ? rows - 1 : Math.floor(index / COLUMNS);
    cap.position.set((column - 1) * pitch, 0, (row - (rows - 1) / 2) * pitch);
    board.add(cap);
    return { id: skill.id, cap, height: 0.42, pressedFor: 0, drop: 0 };
  });

  function onFrame(dt) {
    time += dt;
    for (const key of keys) {
      key.pressedFor = Math.max(key.pressedFor - dt, 0);
      let height = 0.42;
      if (key.pressedFor > 0) height -= TRAVEL;
      else if (key === selected) height += 0.16;
      else if (key === hovered) height += 0.08;
      const ease = reducedMotion.matches ? 1 : 1 - Math.exp(-dt * 18);
      key.height += (height - key.height) * ease;
      key.cap.position.y = key.height + key.drop;
    }
    const moving = !reducedMotion.matches;
    board.rotation.y = -0.42 + entrance.turn + (moving ? Math.sin(time * 0.5) * 0.06 + lean.x * 0.25 : 0);
    board.rotation.x = moving ? lean.y * 0.12 : 0;
    if (moving) lean.lerp(leanTarget, Math.min(dt * 5, 1));
  }

  // The board swings in and the keys drop into place when the section arrives.
  const entrance = { turn: 0 };
  if (!reducedMotion.matches) {
    for (const key of keys) key.cap.visible = false;
    gsap.timeline({ scrollTrigger: { trigger: container, start: "top 65%", once: true } })
      .from(board.scale, { x: 0.6, y: 0.6, z: 0.6, duration: 0.9, ease: "back.out(1.6)" })
      .from(entrance, { turn: -1.5, duration: 1.4, ease: "power3.out" }, 0)
      .fromTo(keys, { drop: 5 }, {
        drop: 0,
        duration: 0.85,
        ease: "bounce.out",
        immediateRender: false,
        stagger: { each: 0.08, onStart() { this.targets()[0].cap.visible = true; } },
      }, 0.3);
  }

  const lean = new THREE.Vector2();
  const leanTarget = new THREE.Vector2();
  const { scene, camera, renderer, canvas } = createStage(container, {
    fov: 26,
    onFrame,
    onResize(camera, aspect) {
      camera.position.set(0, 1.25, 1).normalize().multiplyScalar(Math.max(13.6, 13.6 / aspect));
      camera.lookAt(0, -0.2, 0.15);
    },
  });

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.ShadowMaterial({ color: 0x6b1400, opacity: 0.5 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.64;
  floor.receiveShadow = true;
  scene.add(board, floor);
  addKeyLight(scene, [-4, 9, 3], 5, 1.7);

  skills.forEach(async (skill, index) => {
    const size = skill.wide ? [2.3, 0.34] : [0.5, 0.5];
    keys[index].cap.add(await createLogo(skill.logo, ...size, renderer));
  });

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  function keyAt(event) {
    const box = canvas.getBoundingClientRect();
    pointer.set(
      ((event.clientX - box.left) / box.width) * 2 - 1,
      1 - ((event.clientY - box.top) / box.height) * 2
    );
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(keys.map((key) => key.cap), false)[0];
    return keys.find((key) => key.cap === hit?.object) ?? null;
  }

  canvas.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    hovered = keyAt(event);
    canvas.style.cursor = hovered ? "pointer" : "";
    leanTarget.copy(pointer);
  });
  canvas.addEventListener("pointerleave", () => {
    hovered = null;
    leanTarget.set(0, 0);
  });
  canvas.addEventListener("click", (event) => {
    const key = keyAt(event);
    if (key) onSelect(key.id);
  });

  return {
    select(id, press = true) {
      selected = keys.find((key) => key.id === id);
      if (press) selected.pressedFor = 0.13;
    },
  };
}
