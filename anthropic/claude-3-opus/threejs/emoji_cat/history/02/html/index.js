import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

let camera, scene, renderer, controls;

init();
animate();

function init() {
  const canvas = document.querySelector('canvas');

  // シーン
  scene = new THREE.Scene();

  // カメラ
  camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);

  camera.position.set(0, 0, 8);

  // レンダラー
  renderer = new THREE.WebGLRenderer({canvas, antialias: true});
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setClearColor(0xf0f0f0);

  // 軌道コントロール
  controls = new OrbitControls(camera, renderer.domElement);

  // ジオメトリ
  const headGeometry = new THREE.SphereGeometry(2, 64, 32);
  const earGeometry = new THREE.ConeGeometry(0.6, 1.4, 16);
  const stripeGeometry = new THREE.CylinderGeometry(0.1, 0.1, 2.4, 16);
  const noseGeometry = new THREE.ConeGeometry(0.2, 0.3, 16);

  const mouthGeometry = new THREE.TorusGeometry(0.25, 0.1, 16, 100, Math.PI);
  const whiskerGeometry = new THREE.CylinderGeometry(0.02, 0.02, 1.4, 6);

  // マテリアル
  const yellowMaterial = new THREE.MeshLambertMaterial({color: 0xffff00});
  const brownMaterial = new THREE.MeshLambertMaterial({color: 0x8B4513});
  const blackMaterial = new THREE.MeshLambertMaterial({color: 0x000000});

  // メッシュ
  const head = new THREE.Mesh(headGeometry, yellowMaterial);
  scene.add(head);

  const rightEar = new THREE.Mesh(earGeometry, yellowMaterial);
  rightEar.position.set(1.2, 1.6, 0.5);
  rightEar.rotation.z = -Math.PI/6;
  head.add(rightEar);


  const leftEar = new THREE.Mesh(earGeometry, yellowMaterial);
  leftEar.position.set(-1.2, 1.6, 0.5);
  leftEar.rotation.z = Math.PI/6;
  head.add(leftEar);

  const stripe = new THREE.Mesh(stripeGeometry, brownMaterial);
  stripe.position.set(0, 0.8, 1.6);
  stripe.rotation.x = -Math.PI/6;
  head.add(stripe);

  const rightEye = new THREE.Mesh(new THREE.CircleGeometry(0.3, 32), blackMaterial);
  rightEye.position.set(0.6, 0.4, 1.9);
  rightEye.rotation.y = -0.2;
  head.add(rightEye);


  const leftEye = new THREE.Mesh(new THREE.CircleGeometry(0.3, 32), blackMaterial);
  leftEye.position.set(-0.6, 0.4, 1.9);
  leftEye.rotation.y = 0.2;
  head.add(leftEye);

  const nose = new THREE.Mesh(noseGeometry, blackMaterial);
  nose.position.set(0, -0.2, 2);
  nose.rotation.x = Math.PI/4;
  head.add(nose);

  const mouth = new THREE.Mesh(mouthGeometry, blackMaterial);
  mouth.position.set(0, -0.6, 1.8);
  mouth.rotation.x = Math.PI/2;
  mouth.rotation.y = Math.PI;
  head.add(mouth);


  const rightTopWhisker = new THREE.Mesh(whiskerGeometry, blackMaterial);
  rightTopWhisker.position.set(1, -0.2, 1.4);
  rightTopWhisker.rotation.z = Math.PI/12;
  head.add(rightTopWhisker);

  const rightBottomWhisker = new THREE.Mesh(whiskerGeometry, blackMaterial);
  rightBottomWhisker.position.set(1, -0.6, 1.2);
  rightBottomWhisker.rotation.z = -Math.PI/12;
  head.add(rightBottomWhisker);

  const leftTopWhisker = new THREE.Mesh(whiskerGeometry, blackMaterial);
  leftTopWhisker.position.set(-1, -0.2, 1.4);
  leftTopWhisker.rotation.z = -Math.PI/12;
  head.add(leftTopWhisker);

  const leftBottomWhisker = new THREE.Mesh(whiskerGeometry, blackMaterial);

  leftBottomWhisker.position.set(-1, -0.6, 1.2);
  leftBottomWhisker.rotation.z = Math.PI/12;
  head.add(leftBottomWhisker);

  // 毛
  const hairGeometry = new THREE.PlaneGeometry(0.2, 0.6);
  const hairMaterial = yellowMaterial.clone();
  hairMaterial.side = THREE.DoubleSide;

  for (let i = 0; i < 8000; i++) {
    const hair = new THREE.Mesh(hairGeometry, hairMaterial);
    const angle = Math.random() * Math.PI * 2;
    const radius = 2 + Math.random() * 0.2;
    const x = Math.cos(angle) * radius;
    const y = (Math.random() - 0.5) * 3;
    const z = Math.sin(angle) * radius;

    hair.position.set(x, y, z);
    hair.rotation.x = Math.random() * Math.PI;
    hair.rotation.y = Math.random() * Math.PI;
    hair.scale.multiplyScalar(0.4 + Math.random() * 0.3);
    head.add(hair);
  }

  // ライト
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
  scene.add(ambientLight);

  const pointLight = new THREE.PointLight(0xffffff, 0.8);
  pointLight.position.set(8, 5, 8);
  scene.add(pointLight);
}


function animate() {
  requestAnimationFrame(animate);
  render();
}

function render() {
  renderer.render(scene, camera);
}

// ウィンドウリサイズ時の処理
function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', onWindowResize);
