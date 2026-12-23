// Shared setup for the 3D scenes: renderer, studio lighting, resizing, and a
// draw loop that only runs while the scene is on screen.
import * as THREE from "../vendor/three.min.js";

export const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

export function createStage(container, { fov, onResize, onFrame }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.domElement.setAttribute("aria-hidden", "true");
  container.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.5;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100);

  let visible = false;
  let frameId = 0;
  let last = 0;

  function frame(now) {
    // Long gaps (tab in background, slow device) must not make things jump.
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    onFrame(dt);
    renderer.render(scene, camera);
    frameId = visible ? requestAnimationFrame(frame) : 0;
  }

  function start() {
    if (frameId) return;
    last = performance.now();
    frameId = requestAnimationFrame(frame);
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = container;
    if (!width || !height) return;
    renderer.setSize(width, height);
    camera.aspect = width / height;
    onResize(camera, camera.aspect);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }

  new ResizeObserver(resize).observe(container);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) start();
  }).observe(container);

  return { scene, camera, renderer, canvas: renderer.domElement, resize };
}

export function addKeyLight(scene, position, reach, intensity) {
  const light = new THREE.DirectionalLight(0xffffff, intensity);
  light.position.set(...position);
  light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048);
  light.shadow.radius = 5;
  light.shadow.normalBias = 0.03;
  Object.assign(light.shadow.camera, {
    left: -reach, right: reach, top: reach, bottom: -reach, near: 0.5, far: 40,
  });
  scene.add(light);
  return light;
}
