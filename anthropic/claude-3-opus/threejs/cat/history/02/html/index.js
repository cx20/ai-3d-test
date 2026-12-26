import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// シーン
const scene = new THREE.Scene();

// カメラ
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000);
camera.position.set(0, 1.5, 4);

// レンダラー
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(512, 512);
renderer.setClearColor(0xA6D4F2);
document.body.appendChild(renderer.domElement);


// 床（畳）
const floorGeo = new THREE.BoxGeometry(10, 0.1, 10);
const floorMat = new THREE.MeshStandardMaterial({ color: 0xE3C567 });
const floorMesh = new THREE.Mesh(floorGeo, floorMat);
floorMesh.receiveShadow = true;
scene.add(floorMesh);

// 庭
const gardenGeo = new THREE.BoxGeometry(10, 0.1, 10);
const gardenMat = new THREE.MeshStandardMaterial({ color: 0x3CB371 });
const gardenMesh = new THREE.Mesh(gardenGeo, gardenMat);
gardenMesh.position.z = -5;
gardenMesh.receiveShadow = true;
scene.add(gardenMesh);

// 座布団

const zabutonGeo = new THREE.BoxGeometry(1, 0.2, 1);
const zabutonMat = new THREE.MeshStandardMaterial({ color: 0x1E90FF });
const zabutonMesh = new THREE.Mesh(zabutonGeo, zabutonMat);
zabutonMesh.position.set(0, 0.1, 0);
zabutonMesh.castShadow = true;
scene.add(zabutonMesh);

// 湯のみ
const yunomiGeo = new THREE.CylinderGeometry(0.1, 0.12, 0.2, 16);
const yunomiMat = new THREE.MeshStandardMaterial({ color: 0xF5DEB3 });
const yunomiMesh = new THREE.Mesh(yunomiGeo, yunomiMat);
yunomiMesh.position.set(0.5, 0.2, 0);
yunomiMesh.castShadow = true;
scene.add(yunomiMesh);

// 猫の体

const bodyGeo = new THREE.SphereGeometry(0.8, 32, 32);
const furMat = new THREE.MeshStandardMaterial({ color: 0xD2691E });
const bodyMesh = new THREE.Mesh(bodyGeo, furMat);
bodyMesh.position.set(0, 0.7, 0);
bodyMesh.castShadow = true;
scene.add(bodyMesh);

// 顔
const faceGeo = new THREE.SphereGeometry(0.5, 32, 32);
const faceMesh = new THREE.Mesh(faceGeo, furMat);
faceMesh.position.set(0, 0.7, 0.6);
bodyMesh.add(faceMesh);

// 目
const eyeGeo = new THREE.SphereGeometry(0.08, 16, 16);
const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1B4F0B });

const rightEyeMesh = new THREE.Mesh(eyeGeo, eyeMat);
rightEyeMesh.position.set(0.15, 0.1, 0.48);
const leftEyeMesh = rightEyeMesh.clone();
leftEyeMesh.position.x *= -1;
faceMesh.add(rightEyeMesh, leftEyeMesh);

// 鼻
const noseGeo = new THREE.SphereGeometry(0.06, 16, 16);
const noseMat = new THREE.MeshBasicMaterial({ color: 0xDE3163 });
const noseMesh = new THREE.Mesh(noseGeo, noseMat);
noseMesh.position.set(0, -0.05, 0.5);
faceMesh.add(noseMesh);

// 耳
const earHeight = 0.4;
const earGeo = new THREE.ConeGeometry(0.3, earHeight, 16);

const earMat = furMat;
const rightEarMesh = new THREE.Mesh(earGeo, earMat);
rightEarMesh.position.set(0.4, earHeight/2, 0);
rightEarMesh.rotation.z = -Math.PI/12;
bodyMesh.add(rightEarMesh);
const leftEarMesh = rightEarMesh.clone();
leftEarMesh.position.x *= -1;
leftEarMesh.rotation.z *= -1;
bodyMesh.add(leftEarMesh);

// ひげ
const whiskerGeo = new THREE.BoxGeometry(0.3, 0.01, 0.01);
const whiskerMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF });
for (let i=0; i<4; i++){
  const whiskerR = new THREE.Mesh(whiskerGeo, whiskerMat);
  whiskerR.position.set(0.2, -0.05 - 0.1*i, 0.52);

  faceMesh.add(whiskerR);
  const whiskerL = whiskerR.clone();
  whiskerL.position.x *= -1;
  faceMesh.add(whiskerL);
}

// 足
const legHeight = 0.4;
const legGeo = new THREE.CylinderGeometry(0.07, 0.07, legHeight, 8);
const legBackGeo = new THREE.BoxGeometry(0.14, legHeight, 0.3);
const legMat = furMat;
const legFR = new THREE.Mesh(legGeo, legMat);
legFR.position.set(0.35, -0.5, -0.4);
bodyMesh.add(legFR);
const legFL = legFR.clone();
legFL.position.x *= -1;

bodyMesh.add(legFL);
const legBR = new THREE.Mesh(legBackGeo, legMat);
legBR.position.set(0.2, -0.5, -0.6);
bodyMesh.add(legBR);
const legBL = legBR.clone();
legBL.position.x *= -1;
bodyMesh.add(legBL);

// 尻尾
const tailGeo = new THREE.CylinderGeometry(0.05, 0.12, 0.8, 8);
const tailMesh = new THREE.Mesh(tailGeo, furMat);
tailMesh.position.set(0, 0.3, -0.85);
tailMesh.rotation.x = Math.PI*0.35;
bodyMesh.add(tailMesh);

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
function animate(time) {
  // 尻尾のアニメーション
  tailMesh.rotation.y = Math.sin(time/800) * 0.1;

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}


animate();
