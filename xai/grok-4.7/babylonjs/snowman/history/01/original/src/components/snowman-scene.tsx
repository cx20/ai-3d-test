import { useEffect, useRef } from "react";
import {
  ArcRotateCamera,
  Color3,
  Color4,
  Engine,
  HemisphericLight,
  MeshBuilder,
  Scene,
  StandardMaterial,
  Vector3,
} from "@babylonjs/core";

type Props = { waving: boolean };

export function SnowmanScene({ waving }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const waveRef = useRef(waving);
  waveRef.current = waving;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new Engine(canvas, true, { powerPreference: "high-performance" });
    const scene = new Scene(engine);
    scene.clearColor = new Color4(0.62, 0.78, 0.9, 1);
    scene.skipPointerMovePicking = true;

    const camera = new ArcRotateCamera("cam", -Math.PI / 2, 1.2, 8, new Vector3(0, 1.2, 0), scene);
    camera.lowerRadiusLimit = 4;
    camera.upperRadiusLimit = 14;
    camera.attachControl(canvas, true);
    camera.maxZ = 40;

    const light = new HemisphericLight("hemi", new Vector3(0.3, 1, 0.2), scene);
    light.intensity = 1.05;
    light.groundColor = new Color3(0.45, 0.5, 0.55);

    const mat = (hex: string) => {
      const m = new StandardMaterial(hex, scene);
      m.diffuseColor = Color3.FromHexString(hex);
      m.specularColor = new Color3(0.15, 0.15, 0.15);
      return m;
    };
    const snow = mat("#F4F7FB");
    const coal = mat("#2C333A");
    const carrot = mat("#F18F26");
    const hat = mat("#1F3A5F");
    const scarf = mat("#C23B3B");
    const groundMat = mat("#E7EEF4");

    const ground = MeshBuilder.CreateGround("ground", { width: 18, height: 18 }, scene);
    ground.material = groundMat;
    ground.isPickable = false;

    const base = MeshBuilder.CreateSphere("base", { diameter: 1.7, segments: 20 }, scene);
    base.position.y = 0.85;
    base.material = snow;

    const mid = MeshBuilder.CreateSphere("mid", { diameter: 1.25, segments: 20 }, scene);
    mid.position.y = 2.05;
    mid.material = snow;

    const head = MeshBuilder.CreateSphere("head", { diameter: 0.9, segments: 18 }, scene);
    head.position.y = 2.95;
    head.material = snow;

    const nose = MeshBuilder.CreateCylinder("nose", {
      height: 0.45,
      diameterTop: 0,
      diameterBottom: 0.12,
      tessellation: 8,
    }, scene);
    nose.rotation.x = Math.PI / 2;
    nose.position = new Vector3(0, 2.95, 0.48);
    nose.material = carrot;

    const eyeL = MeshBuilder.CreateSphere("eyeL", { diameter: 0.1 }, scene);
    eyeL.position = new Vector3(-0.16, 3.08, 0.4);
    eyeL.material = coal;
    const eyeR = eyeL.clone("eyeR");
    eyeR.position.x = 0.16;

    for (let i = 0; i < 3; i++) {
      const b = MeshBuilder.CreateSphere("btn" + i, { diameter: 0.1 }, scene);
      b.position = new Vector3(0, 2.25 - i * 0.28, 0.58);
      b.material = coal;
    }

    const brim = MeshBuilder.CreateCylinder("brim", { height: 0.08, diameter: 0.95 }, scene);
    brim.position.y = 3.38;
    brim.material = hat;
    const crown = MeshBuilder.CreateCylinder("crown", { height: 0.55, diameter: 0.58 }, scene);
    crown.position.y = 3.68;
    crown.material = hat;

    const scarfBand = MeshBuilder.CreateTorus("scarf", { diameter: 0.72, thickness: 0.12, tessellation: 20 }, scene);
    scarfBand.position.y = 2.55;
    scarfBand.material = scarf;
    const tail = MeshBuilder.CreateBox("scarfTail", { width: 0.16, height: 0.55, depth: 0.08 }, scene);
    tail.position = new Vector3(0.22, 2.25, 0.35);
    tail.rotation.z = 0.25;
    tail.material = scarf;

    const armL = MeshBuilder.CreateCylinder("armL", { height: 0.9, diameter: 0.07 }, scene);
    armL.position = new Vector3(-0.85, 2.15, 0);
    armL.rotation.z = Math.PI / 2.4;
    armL.material = carrot;
    const armR = MeshBuilder.CreateCylinder("armR", { height: 0.9, diameter: 0.07 }, scene);
    armR.position = new Vector3(0.85, 2.15, 0);
    armR.rotation.z = -Math.PI / 2.4;
    armR.material = carrot;

    let t = 0;
    const obs = scene.onBeforeRenderObservable.add(() => {
      const dt = Math.min(engine.getDeltaTime() / 1000, 0.05);
      t += dt;
      const wave = waveRef.current ? Math.sin(t * 6) * 0.55 : Math.sin(t * 1.2) * 0.08;
      armR.rotation.z = -Math.PI / 2.4 + wave;
    });

    engine.runRenderLoop(() => scene.render());
    const onResize = () => engine.resize();
    window.addEventListener("resize", onResize);
    return () => {
      scene.onBeforeRenderObservable.remove(obs);
      window.removeEventListener("resize", onResize);
      scene.dispose();
      engine.dispose();
    };
  }, []);

  return <canvas ref={canvasRef} className="block h-full w-full touch-none" />;
}
