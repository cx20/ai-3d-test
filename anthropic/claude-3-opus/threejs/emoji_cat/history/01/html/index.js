import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// シーンの初期化
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.z = 5;

const renderer = new THREE.WebGLRenderer({antialias: true});
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// 絵文字のパーツ作成
const headGeometry = new THREE.SphereGeometry(1, 32, 32);
const headMaterial = new THREE.MeshBasicMaterial({color: 0xFFAA33});
const head = new THREE.Mesh(headGeometry, headMaterial);
scene.add(head);

const earGeometry = new THREE.ConeGeometry(0.3, 0.6, 16);
const earMaterial = new THREE.MeshBasicMaterial({color: 0xFFAA33});

const leftEar = new THREE.Mesh(earGeometry, earMaterial);
leftEar.position.set(-0.7, 0.8, 0);
leftEar.rotation.z = -Math.PI / 4;
head.add(leftEar);

const rightEar = new THREE.Mesh(earGeometry, earMaterial);
rightEar.position.set(0.7, 0.8, 0);
rightEar.rotation.z = Math.PI / 4;
head.add(rightEar);

const eyeGeometry = new THREE.SphereGeometry(0.3, 32, 32);
const eyeWhiteMaterial = new THREE.MeshBasicMaterial({color: 0xFFFFFF});
const eyeBlackMaterial = new THREE.MeshBasicMaterial({color: 0x000000});

const leftEye = new THREE.Mesh(eyeGeometry, eyeWhiteMaterial);
leftEye.position.set(-0.4, 0.2, 0.7);
const leftPupil = new THREE.Mesh(eyeGeometry, eyeBlackMaterial);
leftPupil.position.set(0, 0, 0.1);
leftPupil.scale.multiplyScalar(0.5);
leftEye.add(leftPupil);
head.add(leftEye);

const rightEye = new THREE.Mesh(eyeGeometry, eyeWhiteMaterial);
rightEye.position.set(0.4, 0.2, 0.7);
const rightPupil = new THREE.Mesh(eyeGeometry, eyeBlackMaterial);
rightPupil.position.set(0, 0, 0.1);
rightPupil.scale.multiplyScalar(0.5);
rightEye.add(rightPupil);
head.add(rightEye);

const noseGeometry = new THREE.ConeGeometry(0.1, 0.2, 16);
const noseMaterial = new THREE.MeshBasicMaterial({color: 0x000000});
const nose = new THREE.Mesh(noseGeometry, noseMaterial);
nose.position.set(0, 0, 0.8);
nose.rotation.x = Math.PI / 2;
head.add(nose);

const mouthGeometry = new THREE.ConeGeometry(0.2, 0.2, 3);
const mouthMaterial = new THREE.MeshBasicMaterial({color: 0x000000});
const mouth = new THREE.Mesh(mouthGeometry, mouthMaterial);
mouth.position.set(0, -0.3, 0.7);
mouth.rotation.x = Math.PI;
head.add(mouth);

const cheekGeometry = new THREE.SphereGeometry(0.15, 32, 32);
const cheekMaterial = new THREE.MeshBasicMaterial({color: 0xFFDDDD});
const leftCheek = new THREE.Mesh(cheekGeometry, cheekMaterial);
leftCheek.position.set(-0.6, -0.1, 0.5);
head.add(leftCheek);
const rightCheek = new THREE.Mesh(cheekGeometry, cheekMaterial);
rightCheek.position.set(0.6, -0.1, 0.5);
head.add(rightCheek);

// OrbitControls の設定
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

// ウィンドウリサイズ時の処理  
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// アニメーションループ
function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}
animate();
