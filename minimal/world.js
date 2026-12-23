// One transparent canvas lies over the page. Every element with data-set gets a
// 3D set that follows it as the page scrolls. One world unit is 100 CSS pixels.
import * as THREE from "../vendor/three.min.js";
import { group } from "./shapes.js";

const UNIT = 100;
const FOV = 22;

export function createWorld(layer) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  const canvas = renderer.domElement;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  layer.append(canvas);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 100);
  const light = new THREE.DirectionalLight(0xffffff, 1.9);
  light.position.set(-7, 13, 12);
  light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048);
  light.shadow.radius = 4;
  light.shadow.normalBias = 0.025;
  scene.add(light);

  const sets = [];
  let width = 0;
  let height = 0;
  let margin = 0;

  // The canvas is taller than the window so that nothing is cut off when the
  // browser scrolls the page before the next frame is drawn.
  function resize() {
    width = layer.clientWidth;
    margin = Math.round(innerHeight * 0.12);
    height = Math.max(innerHeight, document.documentElement.clientHeight) + margin * 2;
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.position.z = height / UNIT / 2 / Math.tan((FOV * Math.PI) / 360);
    camera.far = camera.position.z + 20;
    camera.updateProjectionMatrix();
    const reach = Math.max(width, height) / UNIT / 2 + 1;
    Object.assign(light.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.5, far: 50 });
    light.shadow.camera.updateProjectionMatrix();
    for (const set of sets) measure(set);
  }

  function measure(set) {
    const box = set.anchor.getBoundingClientRect();
    set.x = box.left + box.width / 2;
    set.y = box.top + scrollY + box.height / 2;
    set.scale = Math.min(box.width / set.size[0], box.height / set.size[1]) / UNIT;
    set.reach = box.height / 2 + 160;
    set.outer.scale.setScalar(set.scale);
  }

  function render() {
    // Phones change the window height when the address bar hides; only a real
    // resize is worth rebuilding for.
    if (layer.clientWidth !== width || innerHeight > height - margin) resize();
    const top = scrollY - margin;
    canvas.style.transform = `translateY(${top}px)`;
    for (const set of sets) {
      if (set.sticky) measure(set);
      const y = set.y - top;
      set.outer.visible = y > -set.reach && y < height + set.reach;
      set.outer.position.set((set.x - width / 2) / UNIT, (height / 2 - y) / UNIT, 0);
    }
    renderer.render(scene, camera);
  }

  // A sticky set moves within the page, so its place is read on every frame.
  // size is the width and height, in units, that must fit in the element.
  function addSet(anchor, size, tilt = 0.2, { sticky = false } = {}) {
    const content = group();
    const outer = group(content);
    content.rotation.x = tilt;
    scene.add(outer);
    const set = { anchor, size, outer, content, sticky, items: [] };
    sets.push(set);
    measure(set);
    return set;
  }

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  function pick(clientX, clientY) {
    pointer.set((clientX / width) * 2 - 1, 1 - ((clientY + margin) / height) * 2);
    raycaster.setFromCamera(pointer, camera);
    const items = sets.filter((set) => set.outer.visible).flatMap((set) => set.items);
    const hit = raycaster.intersectObjects(items, true)[0];
    for (let object = hit?.object; object; object = object.parent) {
      if (items.includes(object)) return object;
    }
    return null;
  }

  // Page position of an object, for things that look at the pointer.
  const projected = new THREE.Vector3();
  function screenPosition(object) {
    object.getWorldPosition(projected).project(camera);
    return [((projected.x + 1) / 2) * width, ((1 - projected.y) / 2) * height - margin];
  }

  new ResizeObserver(() => sets.forEach(measure)).observe(document.body);
  resize();
  return { addSet, pick, render, screenPosition, remeasure: () => sets.forEach(measure) };
}
