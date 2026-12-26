import { useEffect, useRef } from "react";
import {
  ArcRotateCamera,
  Color3,
  Color4,
  Engine,
  HemisphericLight,
  Mesh,
  MeshBuilder,
  Scene,
  StandardMaterial,
  Vector3,
} from "@babylonjs/core";

export type Coat = "ginger" | "gray" | "calico" | "black";

const COATS: Record<Coat, { fur: Color3; accent: Color3 }> = {
  ginger: { fur: new Color3(0.86, 0.48, 0.22), accent: new Color3(0.95, 0.78, 0.55) },
  gray: { fur: new Color3(0.55, 0.55, 0.58), accent: new Color3(0.78, 0.78, 0.8) },
  calico: { fur: new Color3(0.92, 0.88, 0.82), accent: new Color3(0.22, 0.2, 0.18) },
  black: { fur: new Color3(0.12, 0.11, 0.12), accent: new Color3(0.28, 0.26, 0.26) },
};

type Props = {
  coat: Coat;
  sleeping: boolean;
  spinning: boolean;
};

export function CatScene({ coat, sleeping, spinning }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const coatRef = useRef(coat);
  const sleepRef = useRef(sleeping);
  const spinRef = useRef(spinning);
  coatRef.current = coat;
  sleepRef.current = sleeping;
  spinRef.current = spinning;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new Engine(canvas, true, {
      preserveDrawingBuffer: false,
      stencil: true,
      powerPreference: "high-performance",
    });
    const scene = new Scene(engine);
    scene.clearColor = new Color4(0.12, 0.1, 0.09, 1);
    scene.skipPointerMovePicking = true;

    const camera = new ArcRotateCamera(
      "cam",
      -Math.PI / 2.2,
      1.15,
      6.4,
      new Vector3(0, 0.7, 0),
      scene,
    );
    camera.lowerRadiusLimit = 3.2;
    camera.upperRadiusLimit = 12;
    camera.lowerBetaLimit = 0.35;
    camera.upperBetaLimit = 1.45;
    camera.wheelPrecision = 40;
    camera.attachControl(canvas, true);
    camera.maxZ = 40;

    const key = new HemisphericLight("hemi", new Vector3(0.4, 1, 0.2), scene);
    key.intensity = 1.05;
    key.groundColor = new Color3(0.25, 0.18, 0.12);

    const furMat = new StandardMaterial("fur", scene);
    const accentMat = new StandardMaterial("accent", scene);
    const pink = new StandardMaterial("pink", scene);
    pink.diffuseColor = new Color3(1, 0.62, 0.68);
    const eyeWhite = new StandardMaterial("eyeW", scene);
    eyeWhite.diffuseColor = new Color3(0.96, 0.95, 0.9);
    const pupil = new StandardMaterial("pupil", scene);
    pupil.diffuseColor = new Color3(0.05, 0.05, 0.06);
    const noseMat = new StandardMaterial("nose", scene);
    noseMat.diffuseColor = new Color3(0.95, 0.45, 0.5);

    const ground = MeshBuilder.CreateGround("ground", { width: 16, height: 16 }, scene);
    const groundMat = new StandardMaterial("groundMat", scene);
    groundMat.diffuseColor = new Color3(0.42, 0.32, 0.22);
    ground.material = groundMat;
    ground.isPickable = false;
    ground.freezeWorldMatrix();
    groundMat.freeze();

    const root = new Mesh("cat", scene);

    const body = MeshBuilder.CreateSphere(
      "body",
      { diameterX: 1.7, diameterY: 1.05, diameterZ: 1.15, segments: 16 },
      scene,
    );
    body.parent = root;
    body.position.y = 0.62;
    body.material = furMat;

    const head = MeshBuilder.CreateSphere("head", { diameter: 0.92, segments: 16 }, scene);
    head.parent = root;
    head.position = new Vector3(0.95, 0.95, 0);
    head.material = furMat;

    const muzzle = MeshBuilder.CreateSphere(
      "muzzle",
      { diameterX: 0.38, diameterY: 0.3, diameterZ: 0.42, segments: 10 },
      scene,
    );
    muzzle.parent = head;
    muzzle.position = new Vector3(0.38, -0.08, 0);
    muzzle.material = accentMat;

    const nose = MeshBuilder.CreateSphere("nose", { diameter: 0.1, segments: 8 }, scene);
    nose.parent = head;
    nose.position = new Vector3(0.55, -0.02, 0);
    nose.material = noseMat;

    const makeEar = (name: string, z: number) => {
      const ear = MeshBuilder.CreateCylinder(
        name,
        { height: 0.42, diameterTop: 0, diameterBottom: 0.32, tessellation: 5 },
        scene,
      );
      ear.parent = head;
      ear.position = new Vector3(-0.05, 0.42, z);
      ear.rotation.z = -0.35;
      ear.rotation.x = z > 0 ? -0.25 : 0.25;
      ear.material = furMat;
      const inner = MeshBuilder.CreateCylinder(
        name + "In",
        { height: 0.28, diameterTop: 0, diameterBottom: 0.18, tessellation: 5 },
        scene,
      );
      inner.parent = ear;
      inner.position.y = -0.02;
      inner.material = pink;
      return ear;
    };
    makeEar("earL", 0.22);
    makeEar("earR", -0.22);

    const makeEye = (name: string, z: number) => {
      const white = MeshBuilder.CreateSphere(name, { diameter: 0.16, segments: 8 }, scene);
      white.parent = head;
      white.position = new Vector3(0.38, 0.12, z);
      white.material = eyeWhite;
      const p = MeshBuilder.CreateSphere(name + "p", { diameter: 0.08, segments: 6 }, scene);
      p.parent = white;
      p.position = new Vector3(0.05, 0, 0);
      p.material = pupil;
    };
    makeEye("eyeL", 0.16);
    makeEye("eyeR", -0.16);

    const makeLeg = (name: string, x: number, z: number) => {
      const leg = MeshBuilder.CreateCylinder(name, { height: 0.55, diameter: 0.22, tessellation: 10 }, scene);
      leg.parent = root;
      leg.position = new Vector3(x, 0.28, z);
      leg.material = furMat;
      return leg;
    };
    const legs = [
      makeLeg("fl", 0.45, 0.32),
      makeLeg("fr", 0.45, -0.32),
      makeLeg("bl", -0.45, 0.32),
      makeLeg("br", -0.45, -0.32),
    ];

    const tail = MeshBuilder.CreateCylinder(
      "tail",
      { height: 1.15, diameter: 0.16, tessellation: 8 },
      scene,
    );
    tail.parent = root;
    tail.position = new Vector3(-0.95, 0.85, 0);
    tail.rotation.z = Math.PI / 2.4;
    tail.material = furMat;

    const applyCoat = (c: Coat) => {
      const pal = COATS[c];
      furMat.diffuseColor = pal.fur;
      accentMat.diffuseColor = pal.accent;
    };
    applyCoat(coatRef.current);

    const parts = scene.meshes.filter((m) => m !== ground);
    for (const m of parts) m.isPickable = false;

    let t = 0;
    const obs = scene.onBeforeRenderObservable.add(() => {
      const dt = Math.min(engine.getDeltaTime() / 1000, 0.05);
      t += dt;
      applyCoat(coatRef.current);
      const sleep = sleepRef.current;
      const sway = Math.sin(t * (sleep ? 1.2 : 3.2));
      tail.rotation.y = sway * (sleep ? 0.15 : 0.55);
      tail.rotation.z = Math.PI / 2.4 + sway * 0.08;
      head.rotation.y = sleep ? 0.15 : Math.sin(t * 0.8) * 0.12;
      head.rotation.z = sleep ? 0.35 : Math.sin(t * 1.4) * 0.04;
      const crouch = sleep ? 0.22 : 0;
      body.scaling.y = 1 - crouch * 0.6;
      body.position.y = 0.62 - crouch * 0.25;
      head.position.y = 0.95 - crouch * 0.35;
      for (const leg of legs) {
        leg.scaling.y = 1 - crouch;
        leg.position.y = 0.28 - crouch * 0.12;
      }
      if (spinRef.current && !sleep) {
        root.rotation.y += dt * 0.9;
      }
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
