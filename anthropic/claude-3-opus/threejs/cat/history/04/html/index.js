import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// シーン
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x191970);

// カメラ
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000);
camera.position.set(0, 1.5, 5);

// レンダラー
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(512, 512);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);


// 地面
const groundGeo = new THREE.PlaneGeometry(20, 20);
const groundMat = new THREE.MeshStandardMaterial({ color: 0x228B22 });
const groundMesh = new THREE.Mesh(groundGeo, groundMat);
groundMesh.rotation.x = -Math.PI/2;
groundMesh.receiveShadow = true;
scene.add(groundMesh);

// 塀
const wallGeo = new THREE.BoxGeometry(8, 1, 0.5);
const wallMat = new THREE.MeshStandardMaterial({ color: 0xA9A9A9 });
const wallMesh = new THREE.Mesh(wallGeo, wallMat);
wallMesh.position.set(0, 0.5, -1);
wallMesh.castShadow = true;
scene.add(wallMesh);


// 屋根
const roofGeo = new THREE.ConeGeometry(1.5, 1, 4);
const roofMat = new THREE.MeshStandardMaterial({ color: 0x8B0000 });
const roofMesh = new THREE.Mesh(roofGeo, roofMat);
roofMesh.position.set(2.5, 1.5, -2);
roofMesh.rotation.y = Math.PI/4;
roofMesh.castShadow = true;
scene.add(roofMesh);

// 月
const moonGeo = new THREE.SphereGeometry(2, 32, 32);
const moonMat = new THREE.MeshBasicMaterial({ color: 0xFFFACD });
const moonMesh = new THREE.Mesh(moonGeo, moonMat);
moonMesh.position.set(5, 10, -10);
scene.add(moonMesh);


// 猫の体
const bodyGeo = new THREE.SphereGeometry(0.5, 32, 32);
const furMat = new THREE.MeshStandardMaterial({ color: 0x000000 });
const bodyMesh = new THREE.Mesh(bodyGeo, furMat);
bodyMesh.position.set(0, 0.8, 0);
bodyMesh.castShadow = true;
scene.add(bodyMesh);

// 顔
const faceGeo = new THREE.SphereGeometry(0.3, 32, 32);
const faceMesh = new THREE.Mesh(faceGeo, furMat);
faceMesh.position.set(0, 0.3, 0.4);
bodyMesh.add(faceMesh);

// 目

const eyeGeo = new THREE.SphereGeometry(0.08, 16, 16);
const eyeMat = new THREE.MeshBasicMaterial({ color: 0xFFD700 });
const rightEyeMesh = new THREE.Mesh(eyeGeo, eyeMat);
rightEyeMesh.position.set(0.1, 0.05, 0.28);
const leftEyeMesh = rightEyeMesh.clone();
leftEyeMesh.position.x *= -1;
faceMesh.add(rightEyeMesh, leftEyeMesh);

// 鼻
const noseGeo = new THREE.SphereGeometry(0.05, 16, 16);
const noseMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
const noseMesh = new THREE.Mesh(noseGeo, noseMat);
noseMesh.position.set(0, -0.08, 0.3);
faceMesh.add(noseMesh);

// 耳

const earHeight = 0.3;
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
  whiskerR.position.set(0.1, -0.05 - 0.08*i, 0.3);
  faceMesh.add(whiskerR);
  const whiskerL = whiskerR.clone();
  whiskerL.position.x *= -1;
  faceMesh.add(whiskerL);
}

// 足
const legHeight = 0.3;
const legGeo = new THREE.CylinderGeometry(0.07, 0.07, legHeight, 8);
const legMat = furMat;
const legFR = new THREE.Mesh(legGeo, legMat);
legFR.position.set(0.25, -0.25, -0.1);
bodyMesh.add(legFR);
const legFL = legFR.clone();

legFL.position.x *= -1;
bodyMesh.add(legFL);
const legBR = legFR.clone();
legBR.position.z = -0.35;
bodyMesh.add(legBR);
const legBL = legBR.clone();
legBL.position.x *= -1;
bodyMesh.add(legBL);

// しっぽ
const tailGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.6, 8);
const tailMesh = new THREE.Mesh(tailGeo, furMat);
tailMesh.position.set(0, 0.25, -0.6);
tailMesh.rotation.x = Math.PI/6;
bodyMesh.add(tailMesh);


// ライト
const ambientLight = new THREE.AmbientLight(0xffffff, 0.2);
scene.add(ambientLight);
const moonLight = new THREE.PointLight(0xffffff, 0.8);
moonLight.position.copy(moonMesh.position);
moonLight.castShadow = true;
moonLight.shadow.mapSize.width = 2048;
moonLight.shadow.mapSize.height = 2048;
scene.add(moonLight);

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
const clock = new THREE.Clock();

function animate() {
  const time = clock.getElapsedTime();

  // 猫の歩行モーション
  bodyMesh.position.x = Math.sin(time) * 1.5;


  const backLegs = [legBR, legBL];
  const frontLegs = [legFR, legFL];
  backLegs.forEach(leg => leg.rotation.x = -Math.sin(time*2) * 0.4);
  frontLegs.forEach(leg => leg.rotation.x = Math.sin(time*2) * 0.4);

  tailMesh.rotation.y = -Math.cos(time) * 0.3;

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

animate();
