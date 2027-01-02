const canvas = document.getElementById('app');
canvas.style.touchAction = 'none';
document.body.style.margin = '0';
const app = new pc.Application(canvas, {
    graphicsDeviceOptions: { antialias: true, preferWebGl2: true, deviceTypes: ['webgl2'] }
});
app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
app.setCanvasResolution(pc.RESOLUTION_AUTO);
app.start();
app.scene.ambientLight = new pc.Color(0.32, 0.34, 0.38);
const sun = new pc.Entity();
sun.addComponent('light', {
    type: 'directional', intensity: 1.4, castShadows: true, color: new pc.Color(1, 0.98, 0.94),
    shadowBias: 0.02, normalOffsetBias: 0.025, shadowDistance: 20, shadowResolution: 2048
});
sun.setEulerAngles(50, 32, 0);
app.root.addChild(sun);
const mat = (c, g, m, ex) => {
    const s = new pc.StandardMaterial();
    s.diffuse = new pc.Color(c[0], c[1], c[2]);
    s.gloss = g; s.metalness = m; s.useMetalness = true;
    if (ex) Object.assign(s, ex);
    s.update();
    return s;
};
const paint = mat([0.72, 0.08, 0.1], 0.86, 0.55);
const glass = mat([0.45, 0.62, 0.78], 0.94, 0.05, { opacity: 0.4, blendType: pc.BLEND_NORMAL });
const tireM = mat([0.04, 0.04, 0.045], 0.2, 0);
const rimM = mat([0.78, 0.79, 0.82], 0.9, 0.95);
const lampF = mat([1, 0.96, 0.82], 0.9, 0, { emissive: new pc.Color(1, 0.95, 0.75), emissiveIntensity: 4 });
const lampR = mat([0.7, 0.02, 0.02], 0.8, 0, { emissive: new pc.Color(1, 0.04, 0.02), emissiveIntensity: 3 });
const floor = mat([0.42, 0.45, 0.43], 0.08, 0);
const part = (type, material, p, sc, rot) => {
    const e = new pc.Entity();
    e.addComponent('render', { type, material, castShadows: type !== 'plane', receiveShadows: true });
    e.setLocalPosition(...p);
    e.setLocalScale(...sc);
    if (rot) e.setLocalEulerAngles(...rot);
    app.root.addChild(e);
    return e;
};
part('box', paint, [0, 0.62, 0.05], [1.72, 0.46, 4.15]);
part('box', glass, [0, 0.96, -0.25], [1.5, 0.34, 1.9]);
part('box', paint, [0, 1.16, -0.25], [1.56, 0.08, 2.02]);
[[-0.52, 0.64, 2.14], [0.52, 0.64, 2.14]].forEach(p => part('box', lampF, p, [0.32, 0.12, 0.06]));
[[-0.58, 0.66, -2.06], [0.58, 0.66, -2.06]].forEach(p => part('box', lampR, p, [0.3, 0.11, 0.05]));
[-0.92, 0.92].forEach(x => [1.32, -1.22].forEach(z => {
    part('cylinder', tireM, [x, 0.33, z], [0.66, 0.2, 0.66], [0, 0, 90]);
    part('cylinder', rimM, [x + (x > 0 ? 0.05 : -0.05), 0.33, z], [0.34, 0.23, 0.34], [0, 0, 90]);
}));
part('plane', floor, [0, 0, 0], [40, 1, 40]);
const cam = new pc.Entity();
cam.addComponent('camera', { fov: 34, nearClip: 0.05, farClip: 80, clearColor: new pc.Color(0.58, 0.7, 0.82) });
app.root.addChild(cam);
let yaw = 34, pitch = 18, zoom = 1, drag = false, lx = 0, ly = 0;
const place = () => {
    const aspect = (canvas.clientWidth || window.innerWidth) / Math.max(1, canvas.clientHeight || window.innerHeight);
    const vf = 34 * Math.PI / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * aspect);
    const D = Math.max(2.85 / Math.tan(vf / 2), 2.85 / Math.tan(hf / 2)) * 1.12 * zoom;
    const pr = pitch * Math.PI / 180, yr = yaw * Math.PI / 180;
    cam.setLocalPosition(D * Math.cos(pr) * Math.sin(yr), 0.6 + D * Math.sin(pr), D * Math.cos(pr) * Math.cos(yr));
    cam.lookAt(0, 0.6, 0);
};
canvas.addEventListener('pointerdown', e => { drag = true; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture(e.pointerId); });
['pointerup', 'pointercancel'].forEach(t => canvas.addEventListener(t, () => { drag = false; }));
canvas.addEventListener('pointermove', e => {
    if (!drag) return;
    yaw -= (e.clientX - lx) * 0.35;
    pitch = Math.min(72, Math.max(8, pitch + (e.clientY - ly) * 0.25));
    lx = e.clientX; ly = e.clientY; place();
});
canvas.addEventListener('wheel', e => {
    e.preventDefault();
    zoom = Math.min(2.4, Math.max(0.65, zoom * (e.deltaY > 0 ? 1.08 : 0.92)));
    place();
}, { passive: false });
window.addEventListener('resize', () => { app.resizeCanvas(); place(); });
app.resizeCanvas();
place();
