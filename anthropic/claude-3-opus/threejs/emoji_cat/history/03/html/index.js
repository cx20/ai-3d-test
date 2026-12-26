import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// シーンの作成
const scene = new THREE.Scene();

// カメラの作成
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.z = 5;

// レンダラーの作成
const renderer = new THREE.WebGLRenderer();
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// OrbitControls の設定

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

// ブロックのサイズ
const blockSize = 0.2;

// 顔の作成
const faceGeometry = new THREE.BoxGeometry(2, 2, 2);
const faceMaterial = new THREE.MeshBasicMaterial({ color: 0xffd700 });
const face = new THREE.Mesh(faceGeometry, faceMaterial);
scene.add(face);

// 耳の作成
const earGeometry = new THREE.BoxGeometry(blockSize, blockSize * 2, blockSize);
const earMaterial = new THREE.MeshBasicMaterial({ color: 0xffd700 });
const leftEar = new THREE.Mesh(earGeometry, earMaterial);

leftEar.position.set(-0.8, 0.8, 0.5);
const rightEar = leftEar.clone();
rightEar.position.x = 0.8;
scene.add(leftEar, rightEar);

// 額の縞の作成
const stripeGeometry = new THREE.BoxGeometry(1.6, blockSize, blockSize);
const stripeMaterial = new THREE.MeshBasicMaterial({ color: 0x8b4513 });
const stripe = new THREE.Mesh(stripeGeometry, stripeMaterial);
stripe.position.y = 0.6;
scene.add(stripe);

// 目の作成
const eyeGeometry = new THREE.BoxGeometry(blockSize, blockSize, blockSize);
const eyeMaterial = new THREE.MeshBasicMaterial({ color: 0x000000 });
const leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial);

leftEye.position.set(-0.4, 0.2, 1);
const rightEye = leftEye.clone();
rightEye.position.x = 0.4;
scene.add(leftEye, rightEye);

// 鼻の作成
const noseGeometry = new THREE.BoxGeometry(blockSize, blockSize, blockSize);
const noseMaterial = new THREE.MeshBasicMaterial({ color: 0x000000 });
const nose = new THREE.Mesh(noseGeometry, noseMaterial);
nose.position.set(0, -0.2, 1);
scene.add(nose);

// 口の作成
const mouthGeometry = new THREE.BoxGeometry(0.8, blockSize, blockSize);
const mouthMaterial = new THREE.MeshBasicMaterial({ color: 0x000000 });
const mouth = new THREE.Mesh(mouthGeometry, mouthMaterial);

mouth.position.y = -0.6;
scene.add(mouth);

// ひげの作成
const whiskerGeometry = new THREE.BoxGeometry(blockSize * 2, blockSize / 4, blockSize / 4);
const whiskerMaterial = new THREE.MeshBasicMaterial({ color: 0x000000 });
const leftWhisker = new THREE.Mesh(whiskerGeometry, whiskerMaterial);
leftWhisker.position.set(-0.8, -0.4, 0.8);
leftWhisker.rotation.z = Math.PI / 4;
const rightWhisker = leftWhisker.clone();
rightWhisker.position.x = 0.8;
rightWhisker.rotation.z = -Math.PI / 4;
scene.add(leftWhisker, rightWhisker);

// アニメーションループ
function animate() {

  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}

// ウィンドウリサイズ時の処理
function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

window.addEventListener('resize', onWindowResize);

animate();
