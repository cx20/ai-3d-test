import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

export function show(buildScene, { allowBelow = false } = {}) {
  const canvas = document.querySelector("canvas");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const { eye, target, fov } = buildScene(THREE, scene);
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.05, 150);
  camera.position.fromArray(eye);
  const controls = new OrbitControls(camera, canvas);
  controls.target.fromArray(target);
  controls.enablePan = false;
  if (!allowBelow) controls.maxPolarAngle = Math.PI * 0.495;
  const distance = camera.position.distanceTo(controls.target);
  controls.minDistance = distance * 0.48;
  controls.maxDistance = distance * 1.65;
  controls.update();
  controls.saveState();

  // Preserve the square composition along the shorter side of the viewport.
  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = THREE.MathUtils.radToDeg(
      2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(fov / 2)) / Math.min(camera.aspect, 1))
    );
    camera.updateProjectionMatrix();
    render();
  }

  function render() {
    renderer.render(scene, camera);
  }

  controls.addEventListener("change", render);
  canvas.addEventListener("dblclick", () => controls.reset());
  window.addEventListener("resize", resize);
  resize();
  // Only the camera moves, so the first shadow map stays valid.
  renderer.shadowMap.autoUpdate = false;
}
