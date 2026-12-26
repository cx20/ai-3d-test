import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// シーン
const scene = new THREE.Scene();
scene.background = new THREE.Color('#87cefa'); // 空色の背景

// カメラ
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000);
camera.position.set(0, 1.5, 4);

// レンダラー
const renderer = new THREE.WebGLRenderer({ antialias: true });
document.body.appendChild(renderer.domElement);

// 床

const floorGeometry = new THREE.PlaneGeometry(10, 10);
const floorMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff });
const floorMesh = new THREE.Mesh(floorGeometry, floorMaterial);
floorMesh.rotation.x = -Math.PI / 2;
floorMesh.receiveShadow = true;
scene.add(floorMesh);

// 親雪だるま
const parentBody = new THREE.Mesh(new THREE.SphereGeometry(0.8, 32, 32), new THREE.MeshStandardMaterial({ color: 0xffffff }));
parentBody.position.set(-0.7, 0.8, 0);
parentBody.castShadow = true;
const parentHead = new THREE.Mesh(new THREE.SphereGeometry(0.4, 32, 32), new THREE.MeshStandardMaterial({ color: 0xffffff }));
parentHead.position.set(-0.7, 1.7, 0);
parentHead.castShadow = true;
scene.add(parentBody, parentHead);
// 目

const parentEyeGeometry = new THREE.SphereGeometry(0.05, 16, 16);
const parentEyeMaterial = new THREE.MeshBasicMaterial({ color: 0x000000 });
const parentLeftEye = new THREE.Mesh(parentEyeGeometry, parentEyeMaterial);
parentLeftEye.position.set(-0.8, 1.8, 0.35);
const parentRightEye = new THREE.Mesh(parentEyeGeometry, parentEyeMaterial);
parentRightEye.position.set(-0.6, 1.8, 0.35);
scene.add(parentLeftEye, parentRightEye);
// 鼻
const parentNoseGeometry = new THREE.ConeGeometry(0.08, 0.3, 16);
const parentNoseMaterial = new THREE.MeshBasicMaterial({ color: 0xffa500 });
const parentNose = new THREE.Mesh(parentNoseGeometry, parentNoseMaterial);
parentNose.position.set(-0.7, 1.7, 0.4);
parentNose.rotation.x = Math.PI / 2;
scene.add(parentNose);
// 腕
const parentArmGeometry = new THREE.CylinderGeometry(0.03, 0.03, 0.8);

const parentArmMaterial = new THREE.MeshBasicMaterial({ color: 0x8b4513 });
const parentLeftArm = new THREE.Mesh(parentArmGeometry, parentArmMaterial);
parentLeftArm.position.set(-1.1, 1.3, 0);
parentLeftArm.rotation.z = Math.PI / 3;
const parentRightArm = new THREE.Mesh(parentArmGeometry, parentArmMaterial);
parentRightArm.position.set(-0.3, 1.3, 0);
parentRightArm.rotation.z = -Math.PI / 3;
scene.add(parentLeftArm, parentRightArm);

// 子雪だるま
const childBody = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 32), new THREE.MeshStandardMaterial({ color: 0xffffff }));
childBody.position.set(0.7, 0.5, 0);
childBody.castShadow = true;
const childHead = new THREE.Mesh(new THREE.SphereGeometry(0.25, 32, 32), new THREE.MeshStandardMaterial({ color: 0xffffff }));
childHead.position.set(0.7, 1.1, 0);
childHead.castShadow = true;

scene.add(childBody, childHead);
// 目
const childEyeGeometry = new THREE.SphereGeometry(0.03, 16, 16);
const childEyeMaterial = new THREE.MeshBasicMaterial({ color: 0x000000 });
const childLeftEye = new THREE.Mesh(childEyeGeometry, childEyeMaterial);
childLeftEye.position.set(0.63, 1.15, 0.2);
const childRightEye = new THREE.Mesh(childEyeGeometry, childEyeMaterial);
childRightEye.position.set(0.77, 1.15, 0.2);
scene.add(childLeftEye, childRightEye);
// 鼻
const childNoseGeometry = new THREE.ConeGeometry(0.04, 0.15, 16);
const childNoseMaterial = new THREE.MeshBasicMaterial({ color: 0xffa500 });
const childNose = new THREE.Mesh(childNoseGeometry, childNoseMaterial);
childNose.position.set(0.7, 1.1, 0.24);
childNose.rotation.x = Math.PI / 2;
scene.add(childNose);

// 腕
const childArmGeometry = new THREE.CylinderGeometry(0.02, 0.02, 0.5);
const childArmMaterial = new THREE.MeshBasicMaterial({ color: 0x8b4513 });
const childLeftArm = new THREE.Mesh(childArmGeometry, childArmMaterial);
childLeftArm.position.set(0.4, 0.85, 0);
childLeftArm.rotation.z = Math.PI / 3;
const childRightArm = new THREE.Mesh(childArmGeometry, childArmMaterial);
childRightArm.position.set(1.0, 0.85, 0);
childRightArm.rotation.z = -Math.PI / 3;
scene.add(childLeftArm, childRightArm);

// 雪うさぎ
const rabbitGeometry = new THREE.SphereGeometry(0.3, 32, 32);
const rabbitMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff });
const rabbitBody = new THREE.Mesh(rabbitGeometry, rabbitMaterial);
rabbitBody.position.set(0, 0.3, 0.7);

rabbitBody.castShadow = true;
scene.add(rabbitBody);
// 耳
const earGeometry = new THREE.ConeGeometry(0.15, 0.3, 16);
const earMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
const leftEar = new THREE.Mesh(earGeometry, earMaterial);
leftEar.position.set(-0.15, 0.6, 0.7);
leftEar.rotation.z = -Math.PI / 4;
const rightEar = new THREE.Mesh(earGeometry, earMaterial);
rightEar.position.set(0.15, 0.6, 0.7);
rightEar.rotation.z = Math.PI / 4;
scene.add(leftEar, rightEar);
// 目
const rabbitEyeGeometry = new THREE.SphereGeometry(0.03, 16, 16);
const rabbitEyeMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000 });
const rabbitLeftEye = new THREE.Mesh(rabbitEyeGeometry, rabbitEyeMaterial);

rabbitLeftEye.position.set(-0.1, 0.35, 0.9);
const rabbitRightEye = new THREE.Mesh(rabbitEyeGeometry, rabbitEyeMaterial);
rabbitRightEye.position.set(0.1, 0.35, 0.9);
scene.add(rabbitLeftEye, rabbitRightEye);

// ライト
const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
scene.add(ambientLight);
const directionalLight = new THREE.DirectionalLight(0xffffff, 0.7);
directionalLight.position.set(2, 4, 1);
directionalLight.castShadow = true;
directionalLight.shadow.mapSize.width = 2048;
directionalLight.shadow.mapSize.height = 2048;
scene.add(directionalLight);

// コントロール

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 1, 0);
controls.update();

// アニメーションループ
function animate() {
  requestAnimationFrame(animate);

  renderer.render(scene, camera);
}

// ブラウザのリサイズ処理
function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();


  renderer.setSize(window.innerWidth, window.innerHeight);
}

// 初期化
function init() {
  onWindowResize();
  animate();
}

// リサイズイベントの設定
window.addEventListener('resize', onWindowResize);

init();
