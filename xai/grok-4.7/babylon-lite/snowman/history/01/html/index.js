import { createEngine, createSceneContext, createArcRotateCamera, attachControl, setCameraLimits, createHemisphericLight, createDirectionalLight, createStandardMaterial, createSphere, createCylinder, createTorus, createTube, addToScene, registerScene, startEngine, resizeEngine } from "@babylonjs/lite";
async function main() {
  const canvas = document.getElementById("app");
  const engine = await createEngine(canvas);
  const scene = createSceneContext(engine);
  scene.clearColor = {r:0.62, g:0.78, b:0.92, a:1};
  const camera = createArcRotateCamera(-Math.PI/2 - 0.2, 1.38, 3.75, {x:0.05, y:1.05, z:0});
  const fit = () => {
    const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    camera.fov = 2 * Math.atan(Math.tan(0.36) / Math.max(0.01, Math.min(1, aspect)));
  };
  fit();
  addToScene(scene, camera);
  attachControl(camera, canvas, scene);
  setCameraLimits(camera, {lowerRadiusLimit:2, upperRadiusLimit:14}, scene);
  addToScene(scene, createHemisphericLight([0,1,0], 0.6));
  addToScene(scene, createDirectionalLight([0.2,-0.65,0.75], 0.52));
  const mat = (c, e=[0,0,0], s=0.16) => {
    const m = createStandardMaterial();
    m.diffuseColor = c; m.specularColor = [s,s,s]; m.specularPower = 28; m.emissiveColor = e;
    return m;
  };
  const put = (mesh, x, y, z, m) => {
    mesh.material = m; mesh.position.x = x; mesh.position.y = y; mesh.position.z = z;
    addToScene(scene, mesh); return mesh;
  };
  const sph = (d, x, y, z, m) => put(createSphere(engine, {diameter:d, segments:18}), x, y, z, m);
  const cyl = (h, db, dt, x, y, z, m) => put(createCylinder(engine, {height:h, diameterBottom:db, diameterTop:dt, tessellation:24}), x, y, z, m);
  const tube = (path, r, m) => put(createTube(engine, {path, radius:r, tessellation:8, cap:3}), 0, 0, 0, m);
  const snow = mat([0.96,0.97,1], [0,0,0], 0.42), coal = mat([0.07,0.07,0.08]);
  const red = mat([0.8,0.07,0.1]), blk = mat([0.04,0.04,0.05]), wood = mat([0.36,0.22,0.1]);
  const pine = mat([0.1,0.36,0.16]), orange = mat([0.95,0.45,0.08]);
  const brass = mat([0.46,0.3,0.1], [0.16,0.08,0.02]), glow = mat([1,0.7,0.28], [1,0.5,0.12]);
  cyl(0.05, 6.5, 6.5, 0, 0.02, 0, mat([0.80,0.89,0.98], [0,0,0], 0.04));
  sph(0.22, -0.55, 0.04, 0.35, snow); sph(0.16, 0.4, 0.03, -0.35, snow);
  sph(0.98, 0, 0.46, 0, snow); sph(0.72, 0, 1.12, 0, snow); sph(0.48, 0, 1.58, 0, snow);
  cyl(0.03, 0.58, 0.58, 0, 1.815, 0, blk); cyl(0.28, 0.34, 0.32, 0, 1.97, 0, blk);
  const scarf = put(createTorus(engine, {diameter:0.46, thickness:0.10, tessellation:32}), 0, 1.39, 0, red);
  scarf.rotation.x = 0.06; scarf.rotation.z = 0.04;
  tube([{x:0.1,y:1.39,z:-0.21},{x:0.14,y:1.27,z:-0.31},{x:0.16,y:1.12,z:-0.33},{x:0.10,y:0.98,z:-0.33}], 0.045, red);
  sph(0.055, -0.09, 1.64, -0.214, coal); sph(0.055, 0.09, 1.64, -0.214, coal);
  cyl(0.22, 0.085, 0.006, 0, 1.56, -0.33, orange).rotation.x = -Math.PI/2;
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.047, y = 1.48 + i * i * 0.009;
    sph(0.028, x, y, -Math.sqrt(0.24 ** 2 - x ** 2 - (y - 1.58) ** 2), coal);
  }
  [1.22, 1.08, 0.96].forEach(y => sph(0.05, 0, y, -Math.sqrt(0.36 ** 2 - (y - 1.12) ** 2), coal));
  tube([{x:-0.28,y:1.18,z:-0.05},{x:-0.55,y:1.32,z:-0.22},{x:-0.75,y:1.2,z:-0.32}], 0.026, wood);
  tube([{x:-0.6,y:1.28,z:-0.24},{x:-0.68,y:1.44,z:-0.34}], 0.015, wood);
  tube([{x:0.28,y:1.16,z:-0.04},{x:0.56,y:1.3,z:-0.2},{x:0.76,y:1.16,z:-0.3}], 0.026, wood);
  tube([{x:0.6,y:1.26,z:-0.22},{x:0.7,y:1.42,z:-0.32}], 0.015, wood);
  cyl(0.24, 0.09, 0.07, 1.0, 0.15, 0.3, wood);
  cyl(0.48, 0.6, 0.04, 1.0, 0.5, 0.3, pine);
  cyl(0.38, 0.42, 0.03, 1.0, 0.86, 0.3, pine);
  cyl(0.28, 0.24, 0.01, 1.0, 1.16, 0.3, pine);
  cyl(0.32, 0.455, 0.04, 1.0, 0.595, 0.3, snow);
  cyl(0.25, 0.33, 0.025, 1.0, 0.935, 0.3, snow);
  cyl(0.20, 0.19, 0.01, 1.0, 1.215, 0.3, snow);
  cyl(0.3, 0.024, 0.024, -0.95, 0.17, 0.1, brass);
  cyl(0.15, 0.11, 0.11, -0.95, 0.4, 0.1, glow);
  cyl(0.028, 0.13, 0.13, -0.95, 0.32, 0.1, brass);
  cyl(0.04, 0.09, 0.06, -0.95, 0.49, 0.1, brass);
  put(createTorus(engine, {diameter:0.1, thickness:0.012, tessellation:24}), -0.95, 0.55, 0.1, brass).rotation.x = Math.PI/2;
  await registerScene(scene);
  await startEngine(engine);
  window.addEventListener("resize", () => { resizeEngine(engine); fit(); });
}
main().catch(console.error);
