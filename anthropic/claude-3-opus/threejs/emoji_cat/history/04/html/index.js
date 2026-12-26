import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// シーンの作成
const scene = new THREE.Scene();

// カメラの作成
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 0, 10);

// レンダラーの作成
const renderer = new THREE.WebGLRenderer({ antialias: true, canvas: document.querySelector('canvas') });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);

// マテリアルの作成

const yellowMaterial = new THREE.MeshPhongMaterial({ color: 0xffff00 });
const blackMaterial = new THREE.MeshPhongMaterial({ color: 0x000000 });
const pinkMaterial = new THREE.MeshPhongMaterial({ color: 0xff7f7f });

// 顔（球体）の作成
const faceGeometry = new THREE.SphereGeometry(2, 6, 6);
const face = new THREE.Mesh(faceGeometry, yellowMaterial);
scene.add(face);

// 耳（三角錐）の作成
const earGeometry = new THREE.ConeGeometry(1, 1.5, 3);
const earLeft = new THREE.Mesh(earGeometry, yellowMaterial);
earLeft.position.set(-1.2, 1.5, 0.8);
earLeft.rotation.z = -Math.PI / 6;
scene.add(earLeft);
const earRight = earLeft.clone();

earRight.position.x *= -1;
earRight.rotation.z *= -1;
scene.add(earRight);

// 額の縞の作成
const stripeGeometry = new THREE.BoxGeometry(1.6, 0.2, 0.2);
const stripe = new THREE.Mesh(stripeGeometry, blackMaterial);
stripe.position.set(0, 0.7, 2.1);
scene.add(stripe);

// 目の作成
const eyeGeometry = new THREE.BoxGeometry(0.6, 0.8, 0.2);
const eyeLeft = new THREE.Mesh(eyeGeometry, blackMaterial);
eyeLeft.position.set(-0.8, 0.2, 2.1);
scene.add(eyeLeft);
const eyeRight = eyeLeft.clone();

eyeRight.position.x *= -1;
scene.add(eyeRight);

// 鼻の作成
const noseGeometry = new THREE.BoxGeometry(0.3, 0.3, 0.2);
const nose = new THREE.Mesh(noseGeometry, pinkMaterial);
nose.position.set(0, -0.3, 2.1);
scene.add(nose);

// 口の作成
const mouthPoints = [];
mouthPoints.push(new THREE.Vector2(-0.6, -0.8));
mouthPoints.push(new THREE.Vector2(0, -1));
mouthPoints.push(new THREE.Vector2(0.6, -0.8));
const mouthGeometry = new THREE.LatheGeometry(mouthPoints, 4);
const mouth = new THREE.Mesh(mouthGeometry, blackMaterial);

mouth.position.set(0, -0.1, 1.9);
mouth.rotation.x = Math.PI / 2;
mouth.scale.set(0.8, 0.8, 0.8);
scene.add(mouth);

// ひげの作成
const whiskerGeometry = new THREE.BoxGeometry(1.6, 0.1, 0.1);
const whiskerLeft = new THREE.Mesh(whiskerGeometry, blackMaterial);
whiskerLeft.position.set(-1, -0.5, 1.9);
whiskerLeft.rotation.z = Math.PI / 12;
scene.add(whiskerLeft);
const whiskerRight = whiskerLeft.clone();
whiskerRight.position.x *= -1;
whiskerRight.rotation.z *= -1;
scene.add(whiskerRight);


// ライトの作成
const light = new THREE.DirectionalLight(0xffffff, 1);
light.position.set(1, 1, 1);
scene.add(light);

// OrbitControls の設定
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

// ウィンドウリサイズ時の処理
function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', onWindowResize);


// アニメーションループ
function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}
animate();
