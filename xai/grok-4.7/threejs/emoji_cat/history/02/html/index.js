import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf6f1e7);
const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 40);
camera.position.set(0, 0.22, 5.4);
const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 0.18, 0);
controls.enableDamping = true;

scene.add(new THREE.AmbientLight(0xfff4e4, 0.72));
const key = new THREE.DirectionalLight(0xffffff, 1.25);
key.position.set(2.4, 3.4, 5);
scene.add(key);
const fill = new THREE.DirectionalLight(0xffe2b0, 0.35);
fill.position.set(-3, 0.5, 2);
scene.add(fill);

const M = (c, r = 0.7) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
const gold = 0xf0c43c;
const up = new THREE.Vector3(0, 1, 0);
scene.add(new THREE.Mesh(new THREE.SphereGeometry(1.2, 36, 28), M(gold, 0.78)));

const tri = (h, w, d) => {
  const s = new THREE.Shape();
  s.moveTo(0, h); s.lineTo(w, -h * 0.7); s.lineTo(-w, -h * 0.7);
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
  g.translate(0, 0, -d / 2);
  return g;
};
const earGeo = tri(0.48, 0.34, 0.12), inGeo = tri(0.26, 0.15, 0.04);
[-1, 1].forEach((sign) => {
  const g = new THREE.Group();
  const inner = new THREE.Mesh(inGeo, M(0xf4a3b5, 0.5));
  inner.position.set(0, 0.02, 0.09);
  g.add(new THREE.Mesh(earGeo, M(gold, 0.72)), inner);
  g.position.set(sign * 0.58, 0.98, 0.06);
  g.rotation.set(-0.18, 0, -sign * 0.48);
  scene.add(g);
});

[[-0.24, 0.42], [0, 0], [0.24, -0.42]].forEach(([x, rz]) => {
  const s = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.36, 0.04), M(0xc6862e, 0.6));
  s.position.set(x, 0.66, 1.22);
  s.rotation.set(-0.22, 0, rz);
  scene.add(s);
});

[-1, 1].forEach((sign) => {
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), M(0x171717, 0.28));
  eye.scale.set(0.95, 1.2, 0.4);
  eye.position.set(sign * 0.38, 0.14, 1.36);
  const gl = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), M(0xffffff, 0.1));
  gl.position.set(sign * 0.33, 0.2, 1.44);
  scene.add(eye, gl);
});

const nose = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.14, 3), M(0xe58b78, 0.42));
nose.rotation.x = -Math.PI / 2;
nose.position.set(0, -0.08, 1.46);
scene.add(nose);

scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
  new THREE.Vector3(-0.24, -0.18, 1.36),
  new THREE.Vector3(-0.11, -0.34, 1.4),
  new THREE.Vector3(0, -0.16, 1.44),
  new THREE.Vector3(0.11, -0.34, 1.4),
  new THREE.Vector3(0.24, -0.18, 1.36),
]), 16, 0.026, 5, false), M(0x3a2c24, 0.45)));

const wMat = M(0x4e3b30, 0.5);
[-1, 1].forEach((sign) => {
  for (let i = 0; i < 3; i++) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.005, 0.92, 4), wMat);
    const dir = new THREE.Vector3(sign, (i - 1) * 0.18, 0.05).normalize();
    w.quaternion.setFromUnitVectors(up, dir);
    w.position.set(sign * 0.88, -0.02 + (i - 1) * 0.12, 1.12).addScaledVector(dir, 0.46);
    scene.add(w);
  }
});

function fur(count, kind, color) {
  const len = kind === 'ear' ? 0.12 : 0.13;
  const geo = new THREE.ConeGeometry(0.012, len, 3);
  geo.translate(0, len / 2, 0);
  const im = new THREE.InstancedMesh(geo, M(color, 0.92), count);
  const o = new THREE.Object3D(), dir = new THREE.Vector3(), hair = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    if (kind === 'face') {
      const yaw = (Math.random() - 0.5) * 2.1, pitch = (Math.random() - 0.4) * 1.55;
      dir.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).normalize();
      const eye = Math.abs(Math.abs(dir.x) - 0.28) < 0.1 && Math.abs(dir.y - 0.1) < 0.11;
      const snout = Math.abs(dir.x) < 0.12 && dir.y < 0.02 && dir.y > -0.22;
      if (eye || snout) { i--; continue; }
      o.position.copy(dir).multiplyScalar(1.21);
      hair.set(dir.x * 1.25, dir.y + (dir.y > 0.22 ? 0.5 : -0.34), dir.z).normalize();
    } else {
      const sign = i % 2 ? 1 : -1, h = Math.random(), half = 0.3 * (1 - h);
      const local = new THREE.Vector3((Math.random() * 2 - 1) * half, -0.32 + h * 0.78, 0.08);
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.18, 0, -sign * 0.48));
      hair.set(local.x * 0.15, 1, 0.12).normalize().applyQuaternion(q);
      o.position.set(sign * 0.58, 0.98, 0.06).add(local.applyQuaternion(q));
    }
    o.quaternion.setFromUnitVectors(up, hair);
    const sc = 0.5 + Math.random() * 0.8;
    o.scale.set(sc, 0.55 + Math.random() * 0.8, sc);
    o.updateMatrix();
    im.setMatrixAt(i, o.matrix);
  }
  im.instanceMatrix.needsUpdate = true;
  scene.add(im);
}
fur(340, 'face', 0xf6d25c);
fur(160, 'face', 0xdfab3e);
fur(120, 'ear', 0xf0c44e);

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
