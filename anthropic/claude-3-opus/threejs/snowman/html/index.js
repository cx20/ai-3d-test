import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

let camera, scene, renderer, controls;

init();
animate();

function init() {
  // シーン
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xcccccc);

  // カメラ
  camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.set(0, 1.6, 5);

  // レンダラー
  renderer = new THREE.WebGLRenderer({ canvas: document.querySelector('#myCanvas') });
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);

  // コントロール
  controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0.9, 0);
  controls.update();

  // 地面
  const groundGeometry = new THREE.PlaneGeometry(10, 10);
  const groundMaterial = new THREE.MeshPhongMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  const groundMesh = new THREE.Mesh(groundGeometry, groundMaterial);
  groundMesh.rotation.x = Math.PI / 2;
  scene.add(groundMesh);

  // 雪だるま
  const snowmanGroup = new THREE.Group();
  scene.add(snowmanGroup);

  const snowMaterial = new THREE.MeshPhongMaterial({ color: 0xffffff });

  const bottomSphereGeometry = new THREE.SphereGeometry(0.8, 32, 32);
  const bottomSphereMesh = new THREE.Mesh(bottomSphereGeometry, snowMaterial);
  bottomSphereMesh.position.y = 0.8;
  snowmanGroup.add(bottomSphereMesh);

  const middleSphereGeometry = new THREE.SphereGeometry(0.6, 32, 32);
  const middleSphereMesh = new THREE.Mesh(middleSphereGeometry, snowMaterial);
  middleSphereMesh.position.y = 1.7;
  snowmanGroup.add(middleSphereMesh);

  const topSphereGeometry = new THREE.SphereGeometry(0.4, 32, 32);
  const topSphereMesh = new THREE.Mesh(topSphereGeometry, snowMaterial);
  topSphereMesh.position.y = 2.3;
  snowmanGroup.add(topSphereMesh);

  // 照明
  const ambientLight = new THREE.AmbientLight(0x666666);
  scene.add(ambientLight);

  const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
  directionalLight.position.set(5, 10, 7.5);
  scene.add(directionalLight);

  // ウィンドウのリサイズ対応
  window.addEventListener('resize', onWindowResize);
}

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate() {
  requestAnimationFrame(animate);
  render();
}

function render() {
  renderer.render(scene, camera);
}
