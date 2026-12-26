import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

let camera, scene, renderer, controls;

init();
animate();

function init() {
  // シーンを作成
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf0f0f0);

  // カメラを作成
  camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.set(0, 1.5, 3);

  // レンダラーを作成
  renderer = new THREE.WebGLRenderer();
  renderer.setSize(window.innerWidth, window.innerHeight);
  document.body.appendChild(renderer.domElement);

  // コントロールを作成
  controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0.7, 0);
  controls.update();
  
  // 床を作成
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(5, 5),
    new THREE.MeshPhongMaterial({ color: 0xcccccc })
  );
  plane.rotation.x = -Math.PI / 2;
  plane.receiveShadow = true;
  scene.add(plane);

  // 猫の体を作成
  const bodyGeometry = new THREE.CapsuleGeometry(0.25, 0.5, 4, 8);
  const bodyMaterial = new THREE.MeshPhongMaterial({ color: 0xffaa77 });
  const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
  body.position.y = 0.6;
  scene.add(body);

  // 猫の頭を作成  
  const headGeometry = new THREE.SphereGeometry(0.25, 32, 16);
  const headMaterial = new THREE.MeshPhongMaterial({ color: 0xffaa77 });
  const head = new THREE.Mesh(headGeometry, headMaterial);
  head.position.y = 1;
  scene.add(head);

  // 猫の耳を作成
  const earGeometry = new THREE.ConeGeometry(0.08, 0.3, 16);
  const earMaterial = new THREE.MeshPhongMaterial({ color: 0xffaa77 });
  
  const rightEar = new THREE.Mesh(earGeometry, earMaterial);
  rightEar.position.set(0.1, 1.2, 0.05);
  rightEar.rotation.z = -Math.PI / 12;
  scene.add(rightEar);

  const leftEar = new THREE.Mesh(earGeometry, earMaterial);
  leftEar.position.set(-0.1, 1.2, 0.05);  
  leftEar.rotation.z = Math.PI / 12;
  scene.add(leftEar);

  // 猫の足を作成
  const legGeometry = new THREE.CylinderGeometry(0.05, 0.05, 0.3);
  const legMaterial = new THREE.MeshPhongMaterial({ color: 0xffaa77 });

  const frontRightLeg = new THREE.Mesh(legGeometry, legMaterial);
  frontRightLeg.position.set(0.13, 0.35, 0.2);
  scene.add(frontRightLeg);

  const frontLeftLeg = new THREE.Mesh(legGeometry, legMaterial);
  frontLeftLeg.position.set(-0.13, 0.35, 0.2);
  scene.add(frontLeftLeg);
  
  const backRightLeg = new THREE.Mesh(legGeometry, legMaterial);
  backRightLeg.position.set(0.13, 0.35, -0.2);
  scene.add(backRightLeg);
  
  const backLeftLeg = new THREE.Mesh(legGeometry, legMaterial);
  backLeftLeg.position.set(-0.13, 0.35, -0.2);
  scene.add(backLeftLeg);
  
  // 猫の尻尾を作成
  const tailGeometry = new THREE.CylinderGeometry(0.04, 0.001, 0.4, 16);
  const tailMaterial = new THREE.MeshPhongMaterial({ color: 0xffaa77 });
  const tail = new THREE.Mesh(tailGeometry, tailMaterial);
  tail.position.set(0, 0.5, -0.35);
  tail.rotation.x = -Math.PI / 2;
  scene.add(tail);
  
  // ライトを作成
  const light = new THREE.HemisphereLight(0xffffff, 0x444444, 0.8);
  scene.add(light);
  
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.7);
  dirLight.position.set(2, 2, 2);
  dirLight.castShadow = true;
  scene.add(dirLight);
  
  window.addEventListener('resize', onWindowResize);
}

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate() {
  requestAnimationFrame(animate);
  renderer.render(scene, camera);
}
