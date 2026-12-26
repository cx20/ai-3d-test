import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// シーンの初期化
const scene = new THREE.Scene();

// カメラの初期化
const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 1000);
camera.position.set(0, 10, 25);

// レンダラの初期化
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(500, 500);
document.body.appendChild(renderer.domElement);

// OrbitControls の初期化

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;

// ライトの初期化
const light = new THREE.HemisphereLight(0xffffff, 0x444444);
light.position.set(0, 20, 0);
scene.add(light);

// スノードームのガラス球
const glassGeometry = new THREE.SphereGeometry(10, 32, 32);
const glassMaterial = new THREE.MeshPhongMaterial({ color: 0xffffff, transparent: true, opacity: 0.2 });
const glass = new THREE.Mesh(glassGeometry, glassMaterial);
scene.add(glass);

// 雪だるまの胴体

const bodyGeometry = new THREE.SphereGeometry(4, 32, 32);
const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff });
const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
body.position.y = 4;
scene.add(body);

// 雪だるまの頭
const headGeometry = new THREE.SphereGeometry(3, 32, 32);
const head = new THREE.Mesh(headGeometry, bodyMaterial);
head.position.y = 10;
scene.add(head);

// 雪だるまの目
const eyeGeometry = new THREE.SphereGeometry(0.3, 32, 32);
const eyeMaterial = new THREE.MeshBasicMaterial({ color: 0x000000 });
const leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial);

const rightEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
leftEye.position.set(-1, 11, 2.5);
rightEye.position.set(1, 11, 2.5);
scene.add(leftEye, rightEye);

// 雪だるまの鼻（にんじん）
const noseGeometry = new THREE.ConeGeometry(0.5, 2, 32);
const noseMaterial = new THREE.MeshBasicMaterial({ color: 0xffa500 });
const nose = new THREE.Mesh(noseGeometry, noseMaterial);
nose.position.set(0, 10.5, 3);
nose.rotation.x = Math.PI / 2;
scene.add(nose);

// 雪だるまの腕（枝）
const branchGeometry = new THREE.CylinderGeometry(0.2, 0.2, 5, 32);
const branchMaterial = new THREE.MeshBasicMaterial({ color: 0x8b4513 });

const leftBranch = new THREE.Mesh(branchGeometry, branchMaterial);
const rightBranch = new THREE.Mesh(branchGeometry, branchMaterial);
leftBranch.position.set(-4, 6, 0);
leftBranch.rotation.z = -Math.PI / 3;
rightBranch.position.set(4, 6, 0);
rightBranch.rotation.z = Math.PI / 3;
scene.add(leftBranch, rightBranch);

// 赤いバケツ
const bucketGeometry = new THREE.CylinderGeometry(2.5, 2.5, 2, 32);
const bucketMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000 });
const bucket = new THREE.Mesh(bucketGeometry, bucketMaterial);
bucket.position.y = 13;
scene.add(bucket);

// 雪の粒子

const snowGeometry = new THREE.BufferGeometry();
const snowVertices = [];
for (let i = 0; i < 1000; i++) {
  const x = THREE.MathUtils.randFloatSpread(20);
  const y = THREE.MathUtils.randFloat(0, 20);
  const z = THREE.MathUtils.randFloatSpread(20);
  snowVertices.push(x, y, z);
}
snowGeometry.setAttribute('position', new THREE.Float32BufferAttribute(snowVertices, 3));
const snowMaterial = new THREE.PointsMaterial({ color: 0xffffff, size: 0.1, transparent: true });
const snow = new THREE.Points(snowGeometry, snowMaterial);
scene.add(snow);

// 台座
const baseGeometry = new THREE.CylinderGeometry(8, 8, 2, 32);
const baseMaterial = new THREE.MeshBasicMaterial({ color: 0x8b4513 });

const base = new THREE.Mesh(baseGeometry, baseMaterial);
base.position.y = -1;
scene.add(base);

// ウィンドウサイズの変更時にカメラとレンダラを更新
window.addEventListener('resize', onWindowResize);
function onWindowResize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
}

// アニメーションループ
function animate() {

  requestAnimationFrame(animate);
  controls.update();
  snow.rotation.y += 0.001;
  renderer.render(scene, camera);
}

animate();
