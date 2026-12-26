import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// シーン
const scene = new THREE.Scene();

// カメラ
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 2, 6);

// レンダラー
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0xADD8E6, 1); // 空色
document.body.appendChild(renderer.domElement);


// 床
const floorGeometry = new THREE.PlaneGeometry(100, 100);
const floorMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff });
const floorMesh = new THREE.Mesh(floorGeometry, floorMaterial);
floorMesh.rotation.x = -Math.PI / 2;
floorMesh.receiveShadow = true;
scene.add(floorMesh);

// 雪だるま
const snowmanMesh = new THREE.Group();
const snowMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff });

const bottomSphereGeometry = new THREE.SphereGeometry(1, 32, 32);
const bottomSphereMesh = new THREE.Mesh(bottomSphereGeometry, snowMaterial);
bottomSphereMesh.position.set(0, 1, 0);

snowmanMesh.add(bottomSphereMesh);

const middleSphereGeometry = new THREE.SphereGeometry(0.7, 32, 32);
const middleSphereMesh = new THREE.Mesh(middleSphereGeometry, snowMaterial);
middleSphereMesh.position.set(0, 2.2, 0);
snowmanMesh.add(middleSphereMesh);

const topSphereGeometry = new THREE.SphereGeometry(0.5, 32, 32);
const topSphereMesh = new THREE.Mesh(topSphereGeometry, snowMaterial);
topSphereMesh.position.set(0, 3.1, 0);
snowmanMesh.add(topSphereMesh);

// にんじんの鼻
const coneGeometry = new THREE.ConeGeometry(0.1, 0.5, 32);
const coneMaterial = new THREE.MeshBasicMaterial({ color: 0xffa500 });
const coneMesh = new THREE.Mesh(coneGeometry, coneMaterial);

coneMesh.position.set(0, 3.1, 0.5);
coneMesh.rotation.x = Math.PI / 2;
snowmanMesh.add(coneMesh);

// 目
const eyeGeometry = new THREE.SphereGeometry(0.05, 32, 32);
const eyeMaterial = new THREE.MeshBasicMaterial({ color: 0x000000 });
const leftEyeMesh = new THREE.Mesh(eyeGeometry, eyeMaterial);
leftEyeMesh.position.set(-0.15, 3.2, 0.45);
snowmanMesh.add(leftEyeMesh);

const rightEyeMesh = new THREE.Mesh(eyeGeometry, eyeMaterial);
rightEyeMesh.position.set(0.15, 3.2, 0.45);
snowmanMesh.add(rightEyeMesh);

// 腕（枝）

const branchGeometry = new THREE.CylinderGeometry(0.03, 0.03, 1, 8);
const branchMaterial = new THREE.MeshBasicMaterial({ color: 0x8B4513 });

const leftArmMesh = new THREE.Mesh(branchGeometry, branchMaterial);
leftArmMesh.position.set(0.7, 2.2, 0);
leftArmMesh.rotation.z = -Math.PI / 3;
snowmanMesh.add(leftArmMesh);

const rightArmMesh = new THREE.Mesh(branchGeometry, branchMaterial);
rightArmMesh.position.set(-0.7, 2.2, 0);
rightArmMesh.rotation.z = Math.PI / 3;
snowmanMesh.add(rightArmMesh);

// 帽子
const hatBottomGeometry = new THREE.CylinderGeometry(0.5, 0.5, 0.2, 32);
const hatBottomMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000 });

const hatBottomMesh = new THREE.Mesh(hatBottomGeometry, hatBottomMaterial);
hatBottomMesh.position.set(0, 3.6, 0);
snowmanMesh.add(hatBottomMesh);

const hatTopGeometry = new THREE.ConeGeometry(0.3, 0.6, 32);
const hatTopMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000 });
const hatTopMesh = new THREE.Mesh(hatTopGeometry, hatTopMaterial);
hatTopMesh.position.set(0, 4.1, 0);
snowmanMesh.add(hatTopMesh);

// マフラー
const scarfGeometry = new THREE.TorusGeometry(0.4, 0.07, 16, 100, Math.PI);
const scarfMaterial = new THREE.MeshBasicMaterial({ color: 0x228B22 });
const scarfMesh = new THREE.Mesh(scarfGeometry, scarfMaterial);
scarfMesh.position.set(0, 2.4, 0.2);
scarfMesh.rotation.x = Math.PI / 2.4;

snowmanMesh.add(scarfMesh);

scene.add(snowmanMesh);

// モミの木
const treeHeight = 2;
const treeTrunkGeometry = new THREE.CylinderGeometry(0.1, 0.1, treeHeight, 8);
const treeTrunkMaterial = new THREE.MeshBasicMaterial({ color: 0x8B4513 });
const treeTrunkMesh = new THREE.Mesh(treeTrunkGeometry, treeTrunkMaterial);
treeTrunkMesh.position.set(2, treeHeight / 2, 0);
scene.add(treeTrunkMesh);

const treeLeafsGeometry = new THREE.ConeGeometry(1.2, 2.2, 8);
const treeLeafsMaterial = new THREE.MeshStandardMaterial({ color: 0x228B22 });
const treeLeafsMesh = new THREE.Mesh(treeLeafsGeometry, treeLeafsMaterial);
treeLeafsMesh.position.set(2, treeHeight + 0.8, 0);

scene.add(treeLeafsMesh);

// 雪
const snowGeometry = new THREE.SphereGeometry(0.8, 8, 8);
const treeSnowMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
const treeSnowMesh = new THREE.Mesh(snowGeometry, treeSnowMaterial);
treeSnowMesh.position.set(2, treeHeight + 1.7, 0);
scene.add(treeSnowMesh);

// ライト
const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
directionalLight.position.set(5, 10, 5);
scene.add(directionalLight);


// コントロール
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

window.addEventListener('resize', onWindowResize);

function animate() {
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(window.innerWidth, window.innerHeight);
}

animate();
