import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// シーン
const scene = new THREE.Scene();

// カメラ
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000);
camera.position.set(0, 1.5, 5);

// レンダラー
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(512, 512);
renderer.setClearColor(0xF5DEB3);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);


// 床
const floorGeo = new THREE.PlaneGeometry(10, 10);
const floorMat = new THREE.MeshStandardMaterial({ color: 0xFFFAFA });
const floorMesh = new THREE.Mesh(floorGeo, floorMat);
floorMesh.rotation.x = -Math.PI / 2;
floorMesh.receiveShadow = true;
scene.add(floorMesh);

// 段ボール箱
const boxWidth = 1.5, boxHeight = 1, boxDepth = 1.5;
const boxGeo = new THREE.BoxGeometry(boxWidth, boxHeight, boxDepth);
const boxMat = new THREE.MeshStandardMaterial({ color: 0xCD853F });
const boxMesh = new THREE.Mesh(boxGeo, boxMat);
boxMesh.position.set(0, boxHeight/2, 0);
boxMesh.castShadow = true;

scene.add(boxMesh);

// 箱の穴
const holeWidth = 0.8, holeHeight = 0.7;
const holeShape = new THREE.Shape();
holeShape.moveTo(-holeWidth/2, -holeHeight/2);
holeShape.lineTo(holeWidth/2, -holeHeight/2);
holeShape.lineTo(holeWidth/2, holeHeight/2);
holeShape.lineTo(-holeWidth/2, holeHeight/2);
const holeGeo = new THREE.ShapeGeometry(holeShape);
const holeMesh = new THREE.Mesh(holeGeo, boxMat);
holeMesh.rotation.x = -Math.PI/2;
holeMesh.position.set(0, boxHeight/2, boxDepth/2);
boxMesh.add(holeMesh);

// 毛糸玉

const ballGeo = new THREE.SphereGeometry(0.15, 16, 16);
const ballMat = new THREE.MeshStandardMaterial({ color: 0xFF0000 });
const ballMesh = new THREE.Mesh(ballGeo, ballMat);
ballMesh.position.set(0.6, 0.15, 0.3);
ballMesh.castShadow = true;
scene.add(ballMesh);

// 猫の体
const bodyGeo = new THREE.SphereGeometry(0.5, 32, 32);
const whiteFurMat = new THREE.MeshStandardMaterial({ color: 0xFFFFFF });
const blackFurMat = new THREE.MeshStandardMaterial({ color: 0x000000 });
const bodyMesh = new THREE.Mesh(bodyGeo, whiteFurMat);
bodyMesh.position.set(0, 0.5, 0);
bodyMesh.castShadow = true;
scene.add(bodyMesh);


// 頭
const headGeo = new THREE.SphereGeometry(0.4, 32, 32);
const headMat = whiteFurMat;
const headMesh = new THREE.Mesh(headGeo, headMat);
headMesh.position.set(0, 0.5, 0.5);
bodyMesh.add(headMesh);

// 目
const eyeGeo = new THREE.SphereGeometry(0.08, 16, 16);
const eyeMat = new THREE.MeshBasicMaterial({ color: 0x40E0D0 });
const rightEyeMesh = new THREE.Mesh(eyeGeo, eyeMat);
rightEyeMesh.position.set(0.15, 0.1, 0.35);
const leftEyeMesh = rightEyeMesh.clone();
leftEyeMesh.position.x *= -1;
headMesh.add(rightEyeMesh, leftEyeMesh);


// 鼻
const noseGeo = new THREE.SphereGeometry(0.05, 16, 16);
const noseMat = new THREE.MeshBasicMaterial({ color: 0xFF69B4 });
const noseMesh = new THREE.Mesh(noseGeo, noseMat);
noseMesh.position.set(0, -0.05, 0.4);
headMesh.add(noseMesh);

// 耳
const earHeight = 0.4;
const earGeo = new THREE.ConeGeometry(0.2, earHeight, 16);
const earMat = blackFurMat;
const rightEarMesh = new THREE.Mesh(earGeo, earMat);
rightEarMesh.position.set(0.2, earHeight/2, 0.2);
rightEarMesh.rotation.z = -Math.PI/12;
headMesh.add(rightEarMesh);
const leftEarMesh = rightEarMesh.clone();

leftEarMesh.position.x *= -1;
leftEarMesh.rotation.z *= -1;
headMesh.add(leftEarMesh);

// ひげ
const whiskerGeo = new THREE.BoxGeometry(0.3, 0.01, 0.01);
const whiskerMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF });
for (let i=0; i<4; i++){
  const whiskerR = new THREE.Mesh(whiskerGeo, whiskerMat);
  whiskerR.position.set(0.2, -0.05 - 0.1*i, 0.4);
  headMesh.add(whiskerR);
  const whiskerL = whiskerR.clone();
  whiskerL.position.x *= -1;
  headMesh.add(whiskerL);
}


// 模様（ハチワレ）
const patternGeo = new THREE.PlaneGeometry(0.8, 0.8);
const patternMat = blackFurMat;
const patternMesh = new THREE.Mesh(patternGeo, patternMat);
patternMesh.position.set(0, -0.2, 0.25);
patternMesh.rotation.x = Math.PI/4;
headMesh.add(patternMesh);

// 前足
const legHeight = 0.3;
const legGeo = new THREE.CylinderGeometry(0.07, 0.07, legHeight, 8);
const legMat = whiteFurMat;
const legFR = new THREE.Mesh(legGeo, legMat);
legFR.position.set(0.2, -legHeight/2, 0.6);
bodyMesh.add(legFR);
const legFL = legFR.clone();

legFL.position.x *= -1;
bodyMesh.add(legFL);

// しっぽ
const tailGeo = new THREE.CylinderGeometry(0.05, 0.03, 0.4, 8);
const tailMesh = new THREE.Mesh(tailGeo, whiteFurMat);
tailMesh.position.set(0, 0.3, -0.6);
tailMesh.rotation.x = Math.PI/2;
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
const clock = new THREE.Clock();

function animate() {
  const time = clock.getElapsedTime();

  // 猫の顔を左右に振る
  headMesh.rotation.y = Math.sin(time) * 0.3;

  // 前足を揺らす
  legFR.rotation.x = Math.sin(time*2) * 0.3;
  legFL.rotation.x = -legFR.rotation.x;

  renderer.render(scene, camera);

  requestAnimationFrame(animate);
}

animate();
