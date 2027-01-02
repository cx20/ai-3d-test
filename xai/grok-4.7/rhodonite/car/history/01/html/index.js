import Rn from "rhodonite";
async function main() {
  const canvas = document.getElementById("app");
  const engine = await Rn.Engine.init({backend: Rn.RenderBackend.WebGL2, canvas});
  const v = (x,y,z) => Rn.Vector3.fromCopy3(x,y,z);
  const camera = Rn.createCameraEntity(engine,true);
  const cam = camera.getCamera();
  cam.type = Rn.CameraType.Perspective;
  cam.setFovyAndChangeFocalLength(40);
  cam.zNear = 0.05; cam.zFar = 100;
  const light = Rn.createLightEntity(engine);
  light.getLight().type = Rn.LightType.Directional;
  light.getLight().intensity = 1.1;
  light.localEulerAngles = v(-0.7,-0.5,0);
  const fill = Rn.createLightEntity(engine);
  fill.getLight().type = Rn.LightType.Ambient;
  fill.getLight().intensity = 0.4;
  const mat = (r,g,b) => {
    const m = Rn.MaterialHelper.createClassicUberMaterial(engine,{isLighting:true,isSkinning:false});
    m.params.shadingModel = Rn.ShadingModel.Lambert.index;
    m.params.diffuseColorFactor = Rn.Vector4.fromCopy4(r,g,b,1);
    return m;
  };
  const body = mat(0.82,0.14,0.1), glass = mat(0.12,0.2,0.3), tire = mat(0.05,0.05,0.05);
  const rim = mat(0.75,0.76,0.78), lamp = mat(1,0.95,0.7), tail = mat(0.75,0.04,0.03);
  const groundM = mat(0.46,0.52,0.42), shadowM = mat(0.1,0.11,0.09);
  const cube = (w,h,d,m,x,y,z) => {
    const e = Rn.MeshHelper.createCube(engine,{widthVector:v(w,h,d),material:m});
    e.localPosition = v(x,y,z);
    return e;
  };
  cube(1.7,0.48,3.75,body,0,0.7,0.05);
  cube(1.52,0.46,1.7,body,0,1.12,-0.18);
  cube(1.36,0.3,0.04,glass,0,1.16,0.7);
  cube(1.28,0.26,0.04,glass,0,1.16,-1.06);
  cube(0.04,0.26,1.2,glass,-0.78,1.14,-0.18);
  cube(0.04,0.26,1.2,glass,0.78,1.14,-0.18);
  const wheel = (x,z) => {
    const t = Rn.MeshHelper.createCylinder(engine,{radiusBottom:0.34,radiusTop:0.34,height:0.22,radialSegments:24,includeCaps:true,material:tire});
    t.localEulerAngles = v(0,0,Math.PI/2);
    t.localPosition = v(x,0.34,z);
    const s = x < 0 ? -1 : 1;
    const r = Rn.MeshHelper.createCylinder(engine,{radiusBottom:0.16,radiusTop:0.16,height:0.05,radialSegments:18,includeCaps:true,material:rim});
    r.localEulerAngles = v(0,0,Math.PI/2);
    r.localPosition = v(x+s*0.12,0.34,z);
  };
  for (const z of [1.2,-1.15]) for (const x of [-0.96,0.96]) wheel(x,z);
  cube(0.3,0.12,0.05,lamp,-0.52,0.72,1.95);
  cube(0.3,0.12,0.05,lamp,0.52,0.72,1.95);
  cube(0.32,0.1,0.05,tail,-0.52,0.68,-1.85);
  cube(0.32,0.1,0.05,tail,0.52,0.68,-1.85);
  const shadow = Rn.MeshHelper.createCylinder(engine,{radiusBottom:1,radiusTop:1,height:0.02,radialSegments:28,includeCaps:true,material:shadowM});
  shadow.localScale = v(1.25,1,2.05);
  shadow.localPosition = v(0,0.012,0.05);
  cube(30,0.04,30,groundM,0,-0.02,0);
  let yaw = 0.72, pitch = 0.4, dist = 7.6, drag = false, lx = 0, ly = 0;
  const applyCam = () => {
    const x = dist*Math.cos(pitch)*Math.sin(yaw);
    const y = dist*Math.sin(pitch);
    const z = dist*Math.cos(pitch)*Math.cos(yaw);
    camera.localPosition = v(x, 0.75+y, z);
    const len = Math.hypot(x, y, z) || 1;
    cam.direction = v(-x/len, -y/len, -z/len);
    cam.up = v(0,1,0);
  };
  applyCam();
  canvas.addEventListener("pointerdown", e => { drag = true; lx = e.clientX; ly = e.clientY; });
  window.addEventListener("pointerup", () => { drag = false; });
  window.addEventListener("pointermove", e => {
    if (!drag) return;
    yaw += (e.clientX-lx)*0.008;
    pitch = Math.max(0.12, Math.min(1.15, pitch+(e.clientY-ly)*0.005));
    lx = e.clientX; ly = e.clientY;
    applyCam();
  });
  canvas.addEventListener("wheel", e => {
    e.preventDefault();
    dist = Math.max(5, Math.min(30, dist*(e.deltaY>0?1.08:0.92)));
    applyCam();
  }, {passive:false});
  function resize(){
    engine.resizeCanvas(canvas.clientWidth,canvas.clientHeight);
    cam.aspect=canvas.width/canvas.height;
    const aspect = Math.max(0.01, Math.min(1, cam.aspect));
    cam.setFovyAndChangeFocalLength(360 / Math.PI * Math.atan(Math.tan(Math.PI / 9) / aspect));
  }
  resize(); window.addEventListener("resize",resize);
  const bg = Rn.Vector4.fromCopy4(0.45,0.72,0.8,1);
  engine.startRenderLoop(()=>engine.processAuto(bg));
}
main().catch(console.error);
