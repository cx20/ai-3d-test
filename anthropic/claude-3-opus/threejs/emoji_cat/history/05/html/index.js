import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// シーンとカメラの設定
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.z = 5;

// レンダラーの設定
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// OrbitControls の設定
const controls = new OrbitControls(camera, renderer.domElement);


// 顔のベースとなる球体
const faceGeometry = new THREE.SphereGeometry(1, 32, 32);
const faceMaterial = new THREE.MeshBasicMaterial({ color: 0xffff00 });
const faceMesh = new THREE.Mesh(faceGeometry, faceMaterial);
scene.add(faceMesh);

// 耳
const earGeometry = new THREE.ConeGeometry(0.2, 0.5, 16);
const earMaterial = new THREE.MeshBasicMaterial({ color: 0xffff00 });
const leftEar = new THREE.Mesh(earGeometry, earMaterial);
leftEar.position.set(-0.6, 0.8, 0.3);
leftEar.rotation.z = -Math.PI / 4;
scene.add(leftEar);
const rightEar = new THREE.Mesh(earGeometry, earMaterial);
rightEar.position.set(0.6, 0.8, 0.3);
rightEar.rotation.z = Math.PI / 4;

scene.add(rightEar);

// 額の縞模様
const stripeGeometry = new THREE.BoxGeometry(0.8, 0.1, 0.1);
const stripeMaterial = new THREE.MeshBasicMaterial({ color: 0xff8000 });
const stripe = new THREE.Mesh(stripeGeometry, stripeMaterial);
stripe.position.set(0, 0.3, 0.95);
scene.add(stripe);

// 目
const eyeGeometry = new THREE.CircleGeometry(0.15, 16);
const eyeMaterial = new THREE.MeshBasicMaterial({ color: 0x000000 });
const leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
leftEye.position.set(-0.3, 0.1, 0.95);
scene.add(leftEye);
const rightEye = new THREE.Mesh(eyeGeometry, eyeMaterial);

rightEye.position.set(0.3, 0.1, 0.95);
scene.add(rightEye);

// 鼻
const noseGeometry = new THREE.ConeGeometry(0.07, 0.2, 16);
const noseMaterial = new THREE.MeshBasicMaterial({ color: 0x000000 });
const nose = new THREE.Mesh(noseGeometry, noseMaterial);
nose.position.set(0, -0.1, 1);
nose.rotation.x = Math.PI / 2;
scene.add(nose);

// 口
const mouthCurve = new THREE.EllipseCurve(
  0, 0,
  0.3, 0.1,
  0, Math.PI,

  false,
  0
);
const mouthGeometry = new THREE.TubeGeometry(mouthCurve, 16, 0.03, 8, false);
const mouthMaterial = new THREE.MeshBasicMaterial({ color: 0x000000 });
const mouth = new THREE.Mesh(mouthGeometry, mouthMaterial);
mouth.position.set(0, -0.3, 0.95);
mouth.rotation.x = Math.PI;
scene.add(mouth);

// ひげ
const whiskerGeometry = new THREE.CylinderGeometry(0.01, 0.01, 0.5, 8);
const whiskerMaterial = new THREE.MeshBasicMaterial({ color: 0x000000 });
for (let i = -1; i <= 1; i += 2) {
  const whisker1 = new THREE.Mesh(whiskerGeometry, whiskerMaterial);
  whisker1.position.set(i * 0.3, -0.2, 0.9);

  whisker1.rotation.z = i * Math.PI / 12;
  scene.add(whisker1);

  const whisker2 = new THREE.Mesh(whiskerGeometry, whiskerMaterial);
  whisker2.position.set(i * 0.4, -0.3, 0.8);
  whisker2.rotation.z = i * Math.PI / 8;
  scene.add(whisker2);
}

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}

function onWindowResize() {

  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

window.addEventListener('resize', onWindowResize);

animate();
