import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xc6e3f6);
scene.fog = new THREE.Fog(0xd4ebf8, 22, 46);

const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);
camera.position.set(0.2, 2.65, 9.1);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0.08, 1.95, 0.2);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.49;
controls.minDistance = 4;
controls.maxDistance = 20;

const snowMat = new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.92 });
const groundMat = new THREE.MeshStandardMaterial({ color: 0xe4eef6, roughness: 0.95 });
const coal = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.4 });
const carrot = new THREE.MeshStandardMaterial({ color: 0xf07816, roughness: 0.55 });
const wood = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.86 });
const ruby = new THREE.MeshStandardMaterial({ color: 0xd10e16, roughness: 0.3, emissive: 0x4a0004 });

scene.add(new THREE.HemisphereLight(0xfff4e4, 0x8eb6d4, 0.62));
const sun = new THREE.DirectionalLight(0xffe6bf, 1.25);
sun.position.set(-6, 7, 5);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 26;
sun.shadow.camera.left = sun.shadow.camera.bottom = -8;
sun.shadow.camera.right = sun.shadow.camera.top = 8;
sun.shadow.bias = -0.0006;
scene.add(sun);
const fill = new THREE.DirectionalLight(0xd7ecff, 0.4);
fill.position.set(2, 3, 9);
scene.add(fill);

const sunBall = new THREE.Mesh(
  new THREE.SphereGeometry(0.7, 20, 14),
  new THREE.MeshBasicMaterial({ color: 0xfff3c8 })
);
sunBall.position.set(-2.6, 5.6, -8);
scene.add(sunBall);

const ground = new THREE.Mesh(new THREE.CircleGeometry(32, 64), groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

function mesh(geo, mat, x, y, z, parent) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

const sphere = (r, n = 28) => new THREE.SphereGeometry(r, n, Math.max(12, n - 8));

[[-6.5, -5], [4.8, -7], [-2.5, -9], [8, -4], [-9, -8]].forEach(([x, z], i) => {
  const r = 0.45 + (i % 3) * 0.25;
  const mound = mesh(sphere(r, 16), groundMat, x, r * 0.15, z, scene);
  mound.scale.y = 0.38;
});

function face(head, r) {
  const eye = sphere(r * 0.13, 10);
  mesh(eye, coal, -r * 0.32, r * 0.14, r * 0.86, head);
  mesh(eye, coal, r * 0.32, r * 0.14, r * 0.86, head);
  const nose = mesh(new THREE.ConeGeometry(r * 0.13, r * 0.78, 10), carrot, 0, -r * 0.02, r * 1.02, head);
  nose.rotation.x = -Math.PI / 2;
  for (let i = -1; i <= 1; i++) {
    mesh(sphere(r * 0.055, 8), coal, i * r * 0.18, -r * 0.28, r * 0.9, head);
  }
}

function arm(parent, side, y, s, hug) {
  const limb = mesh(
    new THREE.CylinderGeometry(0.03 * s, 0.016 * s, 0.9 * s, 6),
    wood, side * 0.8 * s, y, 0.08 * s, parent
  );
  limb.rotation.z = side * (hug ? 0.5 : 1.15);
  limb.rotation.x = hug ? -0.85 : 0.35;
  const twig = mesh(
    new THREE.CylinderGeometry(0.012 * s, 0.007 * s, 0.28 * s, 5),
    wood, side * (hug ? 1.0 : 1.22) * s, y + (hug ? 0.32 : 0.12) * s, hug ? 0.32 * s : 0.1 * s, parent
  );
  twig.rotation.z = side * 0.45;
  twig.rotation.x = 0.7;
}

function snowman(x, z, s, lean) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.z = lean;
  const rb = 1.05 * s, rm = 0.78 * s, rh = 0.55 * s;
  const yb = rb;
  const ym = yb + rb + rm - 0.2 * s;
  const yh = ym + rm + rh - 0.14 * s;
  mesh(sphere(rb), snowMat, 0, yb, 0, g);
  mesh(sphere(rm), snowMat, 0, ym, 0, g);
  face(mesh(sphere(rh), snowMat, 0, yh, 0, g), rh);
  arm(g, -1, ym + 0.08 * s, s, lean > 0);
  arm(g, 1, ym + 0.08 * s, s, lean < 0);
  mesh(sphere(0.065 * s, 10), coal, 0, ym + 0.16 * s, rm * 0.9, g);
  mesh(sphere(0.055 * s, 10), coal, 0, ym - 0.2 * s, rm * 0.86, g);
  scene.add(g);
  return g;
}

snowman(-0.62, -0.05, 1, -0.06);
const child = snowman(0.82, 0.28, 0.5, 0.14);
child.rotation.y = -0.42;

const rabbit = new THREE.Group();
rabbit.position.set(0.12, 0, 1.28);
const body = mesh(sphere(0.3, 22), snowMat, 0, 0.22, 0, rabbit);
body.scale.set(1.15, 0.7, 1.4);
mesh(sphere(0.17, 18), snowMat, 0, 0.42, 0.22, rabbit);
[-1, 1].forEach((side) => {
  const ear = mesh(new THREE.CapsuleGeometry(0.035, 0.16, 3, 6), snowMat, side * 0.07, 0.66, 0.18, rabbit);
  ear.rotation.z = side * -0.18;
  mesh(sphere(0.032, 10), ruby, side * 0.05, 0.45, 0.37, rabbit);
});
mesh(sphere(0.06, 10), snowMat, 0, 0.16, -0.28, rabbit);
scene.add(rabbit);

function resize() {
  const s = Math.min(window.innerWidth, window.innerHeight);
  renderer.setSize(s, s);
  canvas.style.position = 'absolute';
  canvas.style.left = `${(window.innerWidth - s) / 2}px`;
  canvas.style.top = `${(window.innerHeight - s) / 2}px`;
  camera.aspect = 1;
  camera.updateProjectionMatrix();
}

document.body.style.cssText = 'margin:0;overflow:hidden;background:#c6e3f6';
resize();
window.addEventListener('resize', resize);
renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
