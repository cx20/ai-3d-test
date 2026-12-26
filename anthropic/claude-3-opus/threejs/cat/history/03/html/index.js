import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// シーン
const scene = new THREE.Scene();

// カメラ
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000);
camera.position.set(0, 1.2, 4);

// レンダラー
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(512, 512);
renderer.setClearColor(0xF8F8FF);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);


// 床
const floorGeo = new THREE.PlaneGeometry(10, 10);
const floorMat = new THREE.MeshStandardMaterial({ color: 0xFFF8DC });
const floorMesh = new THREE.Mesh(floorGeo, floorMat);
floorMesh.rotation.x = -Math.PI / 2;
floorMesh.receiveShadow = true;
scene.add(floorMesh);

// かご
const basketGeo = new THREE.CylinderGeometry(0.8, 0.6, 0.4, 32);
const basketMat = new THREE.MeshStandardMaterial({ color: 0xD2B48C });
const basketMesh = new THREE.Mesh(basketGeo, basketMat);
basketMesh.position.y = 0.2;
basketMesh.castShadow = true;
scene.add(basketMesh);


// かごの取っ手
const handleCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-0.6, 0.6, 0),
  new THREE.Vector3(0, 0.8, 0),
  new THREE.Vector3(0.6, 0.6, 0)
]);
const handleGeo = new THREE.TubeGeometry(handleCurve, 16, 0.03, 8, false);
const handleMesh = new THREE.Mesh(handleGeo, basketMat);
basketMesh.add(handleMesh);

// 猫の体
const bodyGeo = new THREE.SphereGeometry(0.6, 32, 32);
const furMat = new THREE.MeshStandardMaterial({ color: 0xD2691E });
const bodyMesh = new THREE.Mesh(bodyGeo, furMat);
bodyMesh.position.set(0, 0.3, 0);

bodyMesh.castShadow = true;
scene.add(bodyMesh);

// 顔
const faceGeo = new THREE.SphereGeometry(0.3, 32, 32);
const faceMesh = new THREE.Mesh(faceGeo, furMat);
faceMesh.position.set(0, 0.3, 0.5);
bodyMesh.add(faceMesh);

// 目（閉じている）
const eyeGeo = new THREE.SphereGeometry(0.08, 16, 16);
const eyeMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
const rightEyeMesh = new THREE.Mesh(eyeGeo, eyeMat);
rightEyeMesh.position.set(0.1, 0.07, 0.25);
rightEyeMesh.scale.set(1, 0.05, 1);
const leftEyeMesh = rightEyeMesh.clone();

leftEyeMesh.position.x *= -1;
faceMesh.add(rightEyeMesh, leftEyeMesh);

// 鼻
const noseGeo = new THREE.SphereGeometry(0.05, 16, 16);
const noseMat = new THREE.MeshBasicMaterial({ color: 0xDE3163 });
const noseMesh = new THREE.Mesh(noseGeo, noseMat);
noseMesh.position.set(0, -0.05, 0.28);
faceMesh.add(noseMesh);

// 耳
const earHeight = 0.22;
const earGeo = new THREE.ConeGeometry(0.15, earHeight, 16);
const earMat = furMat;
const rightEarMesh = new THREE.Mesh(earGeo, earMat);
rightEarMesh.position.set(0.25, earHeight/2, 0);

rightEarMesh.rotation.z = -Math.PI/12;
bodyMesh.add(rightEarMesh);
const leftEarMesh = rightEarMesh.clone();
leftEarMesh.position.x *= -1;
leftEarMesh.rotation.z *= -1;
bodyMesh.add(leftEarMesh);

// ひげ
const whiskerGeo = new THREE.BoxGeometry(0.2, 0.01, 0.01);
const whiskerMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF });
for (let i=0; i<4; i++){
  const whiskerR = new THREE.Mesh(whiskerGeo, whiskerMat);
  whiskerR.position.set(0.1, -0.03 - 0.08*i, 0.3);
  faceMesh.add(whiskerR);
  const whiskerL = whiskerR.clone();
  whiskerL.position.x *= -1;

  faceMesh.add(whiskerL);
}

// 前足
const pawGeo = new THREE.SphereGeometry(0.15, 16, 16);
const pawR = new THREE.Mesh(pawGeo, furMat);
pawR.position.set(0.25, -0.05, 0.3);
pawR.scale.z = 0.8;
bodyMesh.add(pawR);
const pawL = pawR.clone();
pawL.position.x *= -1;
bodyMesh.add(pawL);

// しっぽ
const tailCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 0, -0.6),

  new THREE.Vector3(0.5, 0.3, -0.5),
  new THREE.Vector3(0.5, 0.2, -0.2)
]);
const tailGeo = new THREE.TubeGeometry(tailCurve, 16, 0.08, 8, false);
const tailMesh = new THREE.Mesh(tailGeo, furMat);
bodyMesh.add(tailMesh);

// 斑点模様
const spotMat = new THREE.MeshStandardMaterial({ color: 0x000000 });
[
  [0.3, 0.3, 0.3], [-0.3, 0.3, 0.3],
  [0.2, 0, -0.4], [-0.2, 0, -0.4],
  [0.2, 0.2, 0], [-0.2, 0.2, 0]
].forEach(pos => {
  const spotGeo = new THREE.SphereGeometry(0.15, 16, 16);
  const spotMesh = new THREE.Mesh(spotGeo, spotMat);

  spotMesh.position.set(...pos);
  bodyMesh.add(spotMesh);
});

// ライト
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);
const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
dirLight.position.set(5, 10, 5);
dirLight.castShadow = true;
dirLight.shadow.mapSize.width = 2048;
dirLight.shadow.mapSize.height = 2048;
scene.add(dirLight);

// コントロール
const controls = new OrbitControls(camera, renderer.domElement);


// ウィンドウリサイズ対応
function onWindowResize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setSize(width, height);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', onWindowResize);

// アニメーション
function animate() {
  // 静かな寝息
  bodyMesh.position.y = 0.3 + Math.sin(Date.now()/1000)*0.01;


  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

animate();
