import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

let camera, scene, renderer, controls;

init();
animate();

function init() {
  // シーン
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);

  // カメラ
  camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000);
  camera.position.set(0, 1.5, 4);


  // レンダラー
  renderer = new THREE.WebGLRenderer({antialias: true});
  renderer.setSize(500, 500);
  document.body.appendChild(renderer.domElement);

  // カメラコントロール
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;

  // ライト
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
  scene.add(ambientLight);
  const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
  directionalLight.position.set(1, 1, 1);
  scene.add(directionalLight);


  // 地面
  const groundGeo = new THREE.PlaneGeometry(10, 10);
  const groundMat = new THREE.MeshStandardMaterial({color: 0xffffff});
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // 雪だるま本体
  const bodyGeo = new THREE.SphereGeometry(1, 32, 32);
  const bodyMat = new THREE.MeshStandardMaterial({color: 0xffffff});
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 1;
  scene.add(body);

  const headGeo = new THREE.SphereGeometry(0.6, 32, 32);

  const head = new THREE.Mesh(headGeo, bodyMat);
  head.position.y = 2.1;
  scene.add(head);

  // 帽子
  const hatMat = new THREE.MeshStandardMaterial({color: 0x000080});
  const hatBaseGeo = new THREE.CylinderGeometry(0.6, 0.6, 0.2, 32);
  const hatBase = new THREE.Mesh(hatBaseGeo, hatMat);
  hatBase.position.y = 2.5;
  scene.add(hatBase);

  const hatTopGeo = new THREE.CylinderGeometry(0.2, 0.4, 0.8, 32);
  const hatTop = new THREE.Mesh(hatTopGeo, hatMat);
  hatTop.position.y = 2.9;
  scene.add(hatTop);


  // マフラー
  const scarfGeo = new THREE.TorusGeometry(0.4, 0.05, 16, 100, Math.PI * 1.3);
  const scarfMat = new THREE.MeshStandardMaterial({color: 0xff6600});
  const scarf = new THREE.Mesh(scarfGeo, scarfMat);
  scarf.position.y = 1.9;
  scarf.rotation.y = Math.PI / 4;
  scene.add(scarf);

  // 目
  const eyeGeo = new THREE.SphereGeometry(0.05, 32, 32);
  const eyeMat = new THREE.MeshStandardMaterial({color: 0x000000});

  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(0.2, 2.1, 0.5);
  scene.add(rightEye);


  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.2, 2.1, 0.5);
  scene.add(leftEye);

  // 鼻
  const noseGeo = new THREE.ConeGeometry(0.07, 0.4, 32);
  const noseMat = new THREE.MeshStandardMaterial({color: 0xff6600});
  const nose = new THREE.Mesh(noseGeo, noseMat);
  nose.position.set(0, 2, 0.5);
  nose.rotation.x = Math.PI / 2;
  scene.add(nose);

  // 腕
  const armGeo = new THREE.CylinderGeometry(0.03, 0.03, 1, 32);
  const armMat = new THREE.MeshStandardMaterial({color: 0x8B4513});


  const leftArm = new THREE.Mesh(armGeo, armMat);
  leftArm.position.set(0.8, 1.6, 0);
  leftArm.rotation.z = -Math.PI / 3;
  scene.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, armMat);
  rightArm.position.set(-0.8, 1.6, 0);
  rightArm.rotation.z = Math.PI / 3;
  scene.add(rightArm);

  // ランタン
  const lanternMat = new THREE.MeshStandardMaterial({color: 0xffff00, emissive: 0xffff00, emissiveIntensity: 0.8});
  const lanternBottomGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.05, 32);
  const lanternBottom = new THREE.Mesh(lanternBottomGeo, lanternMat);
  lanternBottom.position.set(0.8, 0.05, 0.8);
  scene.add(lanternBottom);


  const lanternTopGeo = new THREE.CylinderGeometry(0.25, 0.3, 0.4, 32);
  const lanternTop = new THREE.Mesh(lanternTopGeo, lanternMat);
  lanternTop.position.set(0.8, 0.25, 0.8);
  scene.add(lanternTop);

  // 星空
  const starGeo = new THREE.SphereGeometry(0.01, 8, 8);
  const stars = new THREE.InstancedMesh(starGeo, new THREE.MeshBasicMaterial({color: 0xffffff}), 500);
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < 500; i++) {
    const x = THREE.MathUtils.randFloatSpread(20);
    const y = THREE.MathUtils.randFloat(5, 10);
    const z = THREE.MathUtils.randFloatSpread(20);
    matrix.setPosition(x, y, z);
    stars.setMatrixAt(i, matrix);

  }
  scene.add(stars);
}

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}


window.addEventListener('resize', onWindowResize);
