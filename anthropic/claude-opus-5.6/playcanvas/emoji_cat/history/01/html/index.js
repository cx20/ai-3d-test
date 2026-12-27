'use strict';

/* 🐱 立体猫フェイス — PlayCanvas Engine 2.25.0 / WebGL 2 */

// ---------------------------------------------------------------------------
// アプリケーション
// ---------------------------------------------------------------------------
const canvas = document.getElementById('app');
document.documentElement.style.height = '100%';
Object.assign(document.body.style, { margin: '0', height: '100%', overflow: 'hidden' });
Object.assign(canvas.style, { display: 'block', touchAction: 'none', cursor: 'grab' });

const app = new pc.Application(canvas, {
    graphicsDeviceOptions: { antialias: true, alpha: false }
});
const device = app.graphicsDevice;
device.maxPixelRatio = Math.min(window.devicePixelRatio || 1, 2);
app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
app.setCanvasResolution(pc.RESOLUTION_AUTO);
app.start();

// ---------------------------------------------------------------------------
// 数学・色のヘルパー
// ---------------------------------------------------------------------------
const TAU = Math.PI * 2;
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = a => Math.hypot(a[0], a[1], a[2]);
const norm = a => mul(a, 1 / (len(a) || 1));
const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
];
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const smooth = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
};

const srgb = hex => [hex >> 16 & 255, hex >> 8 & 255, hex & 255].map(v => v / 255);
// 頂点カラーはリニア空間で渡す
const linear = hex => srgb(hex).map(
    c => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4))
);

// ---------------------------------------------------------------------------
// メッシュ生成
// ---------------------------------------------------------------------------

// point(u, v) が作る格子面。∂u × ∂v の向きが表。継ぎ目の法線は溶接して滑らかにする。
function gridMesh(cols, rows, point, color) {
    const points = [];
    const colors = [];
    const indices = [];
    const groups = new Map();
    const vertexGroups = [];

    for (let i = 0; i <= rows; i++) {
        for (let j = 0; j <= cols; j++) {
            const u = j / cols;
            const v = i / rows;
            const p = point(u, v);
            points.push(p);

            if (color) {
                const c = color(p, u, v);
                colors.push(c[0], c[1], c[2], c.length > 3 ? c[3] : 1);
            }

            const key = p.map(x => Math.round(x * 20000)).join(',');
            if (!groups.has(key)) groups.set(key, [0, 0, 0]);
            vertexGroups.push(groups.get(key));

            if (i < rows && j < cols) {
                const a = i * (cols + 1) + j;
                const c = a + cols + 1;
                indices.push(a, a + 1, c, a + 1, c + 1, c);
            }
        }
    }

    for (let i = 0; i < indices.length; i += 3) {
        const [a, b, c] = [indices[i], indices[i + 1], indices[i + 2]];
        const n = cross(add(points[b], points[a], -1), add(points[c], points[a], -1));
        for (const group of new Set([vertexGroups[a], vertexGroups[b], vertexGroups[c]])) {
            for (let k = 0; k < 3; k++) group[k] += n[k];
        }
    }

    const mesh = new pc.Mesh(device);
    mesh.setPositions(points.flat());
    mesh.setNormals(vertexGroups.map(norm).flat());
    if (color) mesh.setColors(colors);
    mesh.setIndices(indices);
    mesh.update(pc.PRIMITIVE_TRIANGLES);
    return mesh;
}

function ellipsoidMesh(rx, ry, rz) {
    return gridMesh(56, 40, (u, v) => {
        const a = u * TAU;
        const b = v * Math.PI;
        return [
            rx * Math.sin(b) * Math.sin(a),
            -ry * Math.cos(b),
            rz * Math.sin(b) * Math.cos(a)
        ];
    });
}

// 曲面 surface(a, b) => {p, n} に沿う、縁の丸い肉厚パッチ
function patchMesh(surface, outline, { height, power = 4, center = [0, 0], sink = 0.02, color }) {
    return gridMesh(72, 20, (u, v) => {
        const edge = outline(-u * TAU);
        const rho = Math.sin(v * Math.PI / 2);
        const s = surface(
            center[0] + (edge[0] - center[0]) * rho,
            center[1] + (edge[1] - center[1]) * rho
        );
        const h = height * Math.sqrt(Math.max(0, 1 - Math.pow(rho, power))) - sink;
        return add(s.p, s.n, h);
    }, color);
}

// 両端が丸いチューブ
function tubeMesh(path, radius, reference, rows = 56) {
    const length = len(add(path(1), path(0), -1));
    return gridMesh(14, rows, (u, v) => {
        const t = (1 - Math.cos(v * Math.PI)) / 2;
        const tangent = norm(add(path(t + 0.001), path(t - 0.001), -1));
        const ref = reference(t);
        const n = norm(add(ref, tangent, -dot(ref, tangent)));
        const b = cross(tangent, n);
        const r = radius(t);
        const e = Math.min(1, Math.min(t, 1 - t) * length / r);
        const capped = r * Math.sqrt(Math.max(0, 1 - (1 - e) * (1 - e)));
        const a = u * TAU;
        return add(
            add(path(t), n, Math.cos(a) * capped),
            b, Math.sin(a) * capped
        );
    });
}

// 角の丸い三角形。normals は各辺の法線角度（度）
function roundedTriangle(angle, normals, sharpness) {
    let sum = 0;
    for (const deg of normals) {
        sum += Math.pow(Math.max(0, Math.cos(angle - deg * Math.PI / 180)), sharpness);
    }
    const r = Math.pow(sum, -1 / sharpness);
    return [Math.cos(angle) * r, Math.sin(angle) * r];
}

// ---------------------------------------------------------------------------
// マテリアル
// ---------------------------------------------------------------------------
function createMaterial({ color = 0xffffff, vertexColor = false, gloss = 0.5, coat = 0, coatGloss = 0.9, sheen }) {
    const m = new pc.StandardMaterial();
    m.diffuse = new pc.Color(...srgb(color));
    m.diffuseVertexColor = vertexColor;
    m.useMetalness = true;
    m.metalness = 0;
    m.gloss = gloss;
    m.clearCoat = coat;
    m.clearCoatGloss = coatGloss;
    if (sheen) {
        m.useSheen = true;
        m.sheen = new pc.Color(...srgb(sheen));
        m.sheenGloss = 0.45;
    }
    m.update();
    return m;
}

function createUnlitMaterial({ vertexColor = false, transparent = false }) {
    const m = new pc.StandardMaterial();
    m.diffuse = new pc.Color(0, 0, 0);
    m.specular = new pc.Color(0, 0, 0);
    m.emissive = new pc.Color(1, 1, 1);
    m.emissiveVertexColor = vertexColor;
    m.useLighting = false;
    m.useSkybox = false;
    m.useFog = false;
    m.useTonemap = false;
    if (transparent) {
        m.opacityVertexColor = true;
        m.opacityVertexColorChannel = 'a';
        m.blendType = pc.BLEND_NORMAL;
    }
    if (vertexColor) m.depthWrite = false;
    m.update();
    return m;
}

const materials = {
    fur: createMaterial({ vertexColor: true, gloss: 0.52, coat: 0.22, coatGloss: 0.72, sheen: 0x5a4218 }),
    stripe: createMaterial({ color: 0xf07a12, gloss: 0.55, coat: 0.25, coatGloss: 0.75 }),
    innerEar: createMaterial({ color: 0xff8fa8, gloss: 0.45, sheen: 0x5c3038 }),
    eye: createMaterial({ color: 0x080609, gloss: 0.94, coat: 1, coatGloss: 0.98 }),
    nose: createMaterial({ color: 0xf9688a, gloss: 0.74, coat: 0.7, coatGloss: 0.9 }),
    line: createMaterial({ color: 0x4a2414, gloss: 0.55 }),
    glint: createUnlitMaterial({}),
    backdrop: createUnlitMaterial({ vertexColor: true }),
    groundShadow: createUnlitMaterial({ vertexColor: true, transparent: true })
};

function addMesh(name, mesh, material, parent = app.root, shadows = true) {
    const entity = new pc.Entity(name);
    entity.addComponent('render', {
        meshInstances: [new pc.MeshInstance(mesh, material)],
        castShadows: shadows,
        receiveShadows: shadows
    });
    parent.addChild(entity);
    return entity;
}

// ---------------------------------------------------------------------------
// 頭の形：横長の超楕円体に、頬と口元のふくらみを加える
// ---------------------------------------------------------------------------
const HEAD = { x: 3.1, y: 2.65, z: 2.4, power: 2.25 };
const lobes = [-1, 1].flatMap(side => [
    { dir: norm([side * 0.72, -0.28, 0.55]), amount: 0.04, width: 0.42 },
    { dir: norm([side * 0.22, -0.36, 0.9]), amount: 0.045, width: 0.24 }
]);

function headRadius(d) {
    const q = HEAD.power;
    const sum = Math.pow(Math.abs(d[0]) / HEAD.x, q) +
                Math.pow(Math.abs(d[1]) / HEAD.y, q) +
                Math.pow(Math.abs(d[2]) / HEAD.z, q);
    let swell = 1;
    for (const l of lobes) {
        swell += l.amount * Math.exp(-2 * (1 - dot(d, l.dir)) / (l.width * l.width));
    }
    return Math.pow(sum, -1 / q) * swell;
}

const headField = p => len(p) - headRadius(norm(p));

function headNormal(p) {
    const e = 0.004;
    return norm([[e, 0, 0], [0, e, 0], [0, 0, e]].map(
        d => headField(add(p, d)) - headField(add(p, d, -1))
    ));
}

// 正面から見た (x, y) に対応する顔の表面
function facePoint(x, y) {
    let lo = 0;
    let hi = 4;
    for (let i = 0; i < 36; i++) {
        const z = (lo + hi) / 2;
        if (headField([x, y, z]) < 0) lo = z;
        else hi = z;
    }
    const p = [x, y, (lo + hi) / 2];
    return { p, n: headNormal(p) };
}

// (x, y) を中心とし、顔の曲面に巻きつく局所座標
function faceSurface(x, y, roll = 0) {
    const origin = facePoint(x, y).p;
    const forward = norm(origin);
    const right = norm(cross([0, 1, 0], forward));
    const up = cross(forward, right);
    const c = Math.cos(roll);
    const s = Math.sin(roll);
    return (a, b) => {
        const d = norm(add(add(origin, right, a * c - b * s), up, a * s + b * c));
        const p = mul(d, headRadius(d));
        return { p, n: headNormal(p) };
    };
}

const palette = {
    yellow: linear(0xffc928),
    light: linear(0xffdc62),
    amber: linear(0xffab1c),
    blush: linear(0xff8a62)
};

function headColor(p) {
    const lower = smooth(0.2, -2.7, p[1]) * 0.5;
    const back = smooth(0.6, -2.4, p[2]) * 0.35;
    let c = mix(palette.yellow, palette.amber, Math.max(lower, back));
    if (p[2] > 0) {
        const muzzle = Math.exp(-(Math.pow(p[0] / 1.05, 2) + Math.pow((p[1] + 0.95) / 0.65, 2)));
        const blush = Math.exp(-(Math.pow((Math.abs(p[0]) - 2.0) / 0.5, 2) + Math.pow((p[1] + 0.55) / 0.38, 2)));
        c = mix(c, palette.light, muzzle * 0.75);
        c = mix(c, palette.blush, blush * 0.5);
    }
    return c;
}

const cat = new pc.Entity('cat');
app.root.addChild(cat);

addMesh('head', gridMesh(176, 128, (u, v) => {
    const a = u * TAU;
    const b = v * Math.PI;
    const d = [Math.sin(b) * Math.sin(a), -Math.cos(b), Math.sin(b) * Math.cos(a)];
    return mul(d, headRadius(d));
}, headColor), materials.fur, cat);

// ---------------------------------------------------------------------------
// 耳：先端の丸い三角形で、正面はくぼみ、背面はふくらむ
// ---------------------------------------------------------------------------
const EAR = { apex: 2.9, halfAngle: Math.atan(0.5), tipRadius: 0.26 };
EAR.tipCenter = EAR.apex - EAR.tipRadius / Math.sin(EAR.halfAngle);
EAR.tangentY = EAR.tipCenter + EAR.tipRadius * Math.sin(EAR.halfAngle);
EAR.top = EAR.tipCenter + EAR.tipRadius;

function earWidth(y) {
    if (y < EAR.tangentY) return (EAR.apex - y) * Math.tan(EAR.halfAngle);
    const dy = y - EAR.tipCenter;
    return Math.sqrt(Math.max(0, EAR.tipRadius * EAR.tipRadius - dy * dy));
}

function earFrontDepth(u, y) {
    const cup = Math.pow(Math.max(0, 1 - Math.pow(u / 0.85, 2)), 2);
    const fade = 1 - smooth(EAR.top * 0.7, EAR.top, y);
    return earWidth(y) * (0.42 * Math.sqrt(Math.max(0, 1 - u * u)) - 0.5 * cup * fade);
}

const earMesh = gridMesh(96, 72, (u, v) => {
    let y;
    if (v < 0.75) {
        y = EAR.tangentY * v / 0.75;
    } else {
        const a = EAR.halfAngle + (Math.PI / 2 - EAR.halfAngle) * (v - 0.75) / 0.25;
        y = EAR.tipCenter + EAR.tipRadius * Math.sin(a);
    }
    const s = Math.sin(u * TAU);
    const c = Math.cos(u * TAU);
    const w = earWidth(y);
    return [w * s, y, c >= 0 ? earFrontDepth(s, y) : 0.6 * w * c];
}, p => mix(palette.yellow, palette.amber, 0.65 * smooth(0.9, EAR.top, p[1])));

function earSurface(x, y) {
    const depth = (px, py) => earFrontDepth(clamp(px / earWidth(py), -0.98, 0.98), py);
    const e = 0.004;
    return {
        p: [x, y, depth(x, y)],
        n: norm([
            (depth(x - e, y) - depth(x + e, y)) / (2 * e),
            (depth(x, y - e) - depth(x, y + e)) / (2 * e),
            1
        ])
    };
}

const innerEarMesh = patchMesh(earSurface, a => {
    const [x, y] = roundedTriangle(a, [270, 30, 150], 6);
    return [x * 0.52, 1.15 + y * 0.57];
}, { height: 0.06, center: [0, 1.15] });

for (const side of [-1, 1]) {
    const ear = new pc.Entity('ear');
    ear.setLocalPosition(side * 1.5, 1.35, -0.1);
    ear.setLocalEulerAngles(0, side * 10, side * -24);
    cat.addChild(ear);
    addMesh('ear-shell', earMesh, materials.fur, ear);
    addMesh('ear-inner', innerEarMesh, materials.innerEar, ear);
}

// ---------------------------------------------------------------------------
// 額の縞3本
// ---------------------------------------------------------------------------
const stripes = [
    { x: 0, y: 1.82, width: 0.19, length: 0.66, roll: 0 },
    { x: -0.7, y: 1.72, width: 0.16, length: 0.48, roll: 0.16 },
    { x: 0.7, y: 1.72, width: 0.16, length: 0.48, roll: -0.16 }
];
for (const s of stripes) {
    addMesh('stripe', patchMesh(
        faceSurface(s.x, s.y, s.roll),
        a => [s.width * Math.cos(a) * (1 + 0.35 * Math.sin(a)), s.length * Math.sin(a)],
        { height: 0.075 }
    ), materials.stripe, cat);
}

// ---------------------------------------------------------------------------
// 目：黒い光沢の楕円体と、曲面に沿ったハイライト
// ---------------------------------------------------------------------------
const EYE = [0.43, 0.57, 0.3];
const eyeMesh = ellipsoidMesh(...EYE);

function eyeSurface(x, y) {
    const k = Math.max(0.001, 1 - Math.pow(x / EYE[0], 2) - Math.pow(y / EYE[1], 2));
    const p = [x, y, EYE[2] * Math.sqrt(k)];
    return { p, n: norm(p.map((v, i) => v / (EYE[i] * EYE[i]))) };
}

const glintMeshes = [
    { x: -0.13, y: 0.22, rx: 0.115, ry: 0.145 },
    { x: 0.14, y: -0.22, rx: 0.05, ry: 0.06 }
].map(g => patchMesh(
    eyeSurface,
    a => [g.x + g.rx * Math.cos(a), g.y + g.ry * Math.sin(a)],
    { height: 0.022, center: [g.x, g.y], sink: 0.006 }
));

for (const side of [-1, 1]) {
    const { p, n } = facePoint(side * 1.14, 0.14);
    const position = add(p, n, -0.05);
    const behind = add(position, n, -1);
    const eye = new pc.Entity('eye');
    cat.addChild(eye);
    eye.setPosition(...position);
    eye.lookAt(new pc.Vec3(...behind)); // +Z を顔の外側へ向ける
    addMesh('eyeball', eyeMesh, materials.eye, eye);
    for (const mesh of glintMeshes) addMesh('glint', mesh, materials.glint, eye, false);
}

// ---------------------------------------------------------------------------
// 鼻・口
// ---------------------------------------------------------------------------
addMesh('nose', patchMesh(faceSurface(0, -0.5), a => {
    const [x, y] = roundedTriangle(a, [90, 210, 330], 3.5);
    return [x * 0.235, y * 0.175];
}, { height: 0.21, power: 2.2 }), materials.nose, cat);

function addFaceLine(xy, radius) {
    const surface = t => facePoint(...xy(t));
    addMesh('mouth', tubeMesh(
        t => {
            const s = surface(t);
            return add(s.p, s.n, 0.012);
        },
        () => radius,
        t => surface(t).n
    ), materials.line, cat);
}

addFaceLine(t => [0, -0.7 - 0.33 * t], 0.05);
for (const side of [-1, 1]) {
    addFaceLine(t => [
        side * 0.84 * t,
        -1.02 - 0.31 * Math.sin(Math.PI * t) + 0.14 * t
    ], 0.056);
}

// ---------------------------------------------------------------------------
// ひげ：左右3本ずつ、頬から外へ弧を描く
// ---------------------------------------------------------------------------
const whiskers = [
    { rootY: -0.38, midY: -0.12, tipY: 0.02, tipX: 3.86 },
    { rootY: -0.7, midY: -0.64, tipY: -0.72, tipX: 3.95 },
    { rootY: -1.02, midY: -1.16, tipY: -1.46, tipX: 3.8 }
];
for (const side of [-1, 1]) {
    for (const w of whiskers) {
        const root = facePoint(side * 1.78, w.rootY);
        const a = add(root.p, root.n, -0.05);
        const b = [side * 2.75, w.midY, 2.05];
        const c = [side * w.tipX, w.tipY, 1.2];
        const path = t => {
            const s = 1 - t;
            return add(add(mul(a, s * s), b, 2 * s * t), c, t * t);
        };
        addMesh('whisker', tubeMesh(
            path,
            t => 0.05 * (1 - 0.7 * t),
            () => [0, 1, 0]
        ), materials.line, cat);
    }
}

// ---------------------------------------------------------------------------
// 環境光：コードで計算したスタジオ照明を映り込みと間接光に使う
// ---------------------------------------------------------------------------
function createStudioLighting() {
    const width = 256;
    const height = 128;
    const data = new Float32Array(width * height * 4);
    const softboxes = [
        { dir: norm([-0.75, 0.65, 0.8]), size: 0.3, color: [4.2, 4.0, 3.7] },
        { dir: norm([0.85, 0.4, 0.7]), size: 0.24, color: [2.8, 3.0, 3.3] },
        { dir: norm([0, 1, -0.25]), size: 0.42, color: [2.4, 2.5, 2.6] },
        { dir: norm([-0.7, 0.3, -0.9]), size: 0.3, color: [2.4, 2.6, 3.0] },
        { dir: norm([0.7, 0.3, -0.9]), size: 0.3, color: [2.6, 2.4, 2.1] }
    ];

    for (let y = 0; y < height; y++) {
        const lat = (0.5 - (y + 0.5) / height) * Math.PI;
        for (let x = 0; x < width; x++) {
            const lon = ((x + 0.5) / width - 0.5) * TAU;
            const d = [Math.sin(lon) * Math.cos(lat), Math.sin(lat), Math.cos(lon) * Math.cos(lat)];
            let c = d[1] > 0 ?
                mix([0.55, 0.6, 0.64], [0.75, 0.82, 0.9], d[1]) :
                mix([0.55, 0.6, 0.64], [0.42, 0.34, 0.28], -d[1]);
            for (const box of softboxes) {
                const angle = Math.acos(clamp(dot(d, box.dir), -1, 1));
                c = add(c, box.color, 1 - smooth(box.size * 0.8, box.size * 1.3, angle));
            }
            data.set([c[0], c[1], c[2], 1], (y * width + x) * 4);
        }
    }

    const source = new pc.Texture(device, {
        name: 'studio',
        width,
        height,
        format: pc.PIXELFORMAT_RGBA32F,
        projection: pc.TEXTUREPROJECTION_EQUIRECT,
        mipmaps: false,
        minFilter: pc.FILTER_NEAREST,
        magFilter: pc.FILTER_NEAREST,
        addressU: pc.ADDRESS_REPEAT,
        addressV: pc.ADDRESS_CLAMP_TO_EDGE,
        levels: [data]
    });
    const lighting = pc.EnvLighting.generateLightingSource(source);
    app.scene.envAtlas = pc.EnvLighting.generateAtlas(lighting);
    app.scene.skyboxIntensity = 0.58;
    lighting.destroy();
    source.destroy();
}

app.scene.ambientLight = new pc.Color(0.5, 0.5, 0.52);
createStudioLighting();

// ---------------------------------------------------------------------------
// 直接光
// ---------------------------------------------------------------------------
function addDirectionalLight(position, color, intensity, options = {}) {
    const light = new pc.Entity('light');
    light.addComponent('light', {
        type: 'directional',
        color: new pc.Color(...srgb(color)),
        intensity,
        ...options
    });
    app.root.addChild(light);
    light.setPosition(...position);
    light.lookAt(pc.Vec3.ZERO);
    light.rotateLocal(90, 0, 0); // 平行光源は -Y 方向を照らす
    return light;
}

const keyLight = addDirectionalLight([-5, 7, 8], 0xfff0d8, 0.85, {
    castShadows: true,
    shadowType: pc.SHADOW_PCF5_32F,
    shadowResolution: 2048,
    shadowDistance: 30,
    shadowBias: 0.2,
    normalOffsetBias: 0.06
});
addDirectionalLight([7, 4, -7], 0xffdfb8, 0.55);
addDirectionalLight([-7, 2, -6], 0xbfe4ff, 0.4);

// ---------------------------------------------------------------------------
// カメラ・背景・足元の影
// ---------------------------------------------------------------------------
const FOV = 26;
const BACKDROP_DISTANCE = 180;
const camera = new pc.Entity('camera');
camera.addComponent('camera', {
    fov: FOV,
    nearClip: 0.5,
    farClip: 260,
    clearColor: new pc.Color(...srgb(0x8fcedb)),
    toneMapping: pc.TONEMAP_NEUTRAL,
    gammaCorrection: pc.GAMMA_SRGB,
    layers: [pc.LAYERID_WORLD]
});
app.root.addChild(camera);

const backdropInner = linear(0xe0f6f4);
const backdropOuter = linear(0x62b2ca);
const backdrop = addMesh('backdrop', gridMesh(96, 40, (u, v) => {
    const a = -u * TAU;
    return [Math.cos(a) * v, Math.sin(a) * v, 0];
}, (p, u, v) => mix(backdropInner, backdropOuter, smooth(0, 1, v))),
materials.backdrop, camera, false);
backdrop.setLocalPosition(0, 0, -BACKDROP_DISTANCE);

const shadowColor = linear(0x1c5a70);
const groundShadow = addMesh('ground-shadow', gridMesh(72, 32, (u, v) => {
    const a = -u * TAU;
    return [Math.sin(a) * v, 0, Math.cos(a) * v];
}, (p, u, v) => [...shadowColor, 0.55 * Math.pow(1 - v * v, 2)]),
materials.groundShadow, app.root, false);
groundShadow.setLocalPosition(0, -3.05, 0);
groundShadow.setLocalScale(2.7, 1, 2.2);

// ---------------------------------------------------------------------------
// 視点操作：ドラッグで回転、ホイール／ピンチでズーム
// ---------------------------------------------------------------------------
const target = new pc.Vec3(0, 0.45, 0);
const goal = { yaw: -5, pitch: 4, zoom: 1 };
const view = { ...goal };
const pointers = new Map();

const setZoom = value => {
    goal.zoom = clamp(value, 0.5, 1.8);
};
const pinchDistance = () => {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
};

canvas.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = 'grabbing';
});

canvas.addEventListener('pointermove', e => {
    const previous = pointers.get(e.pointerId);
    if (!previous) return;
    const current = { x: e.clientX, y: e.clientY };

    if (pointers.size === 1) {
        goal.yaw -= (current.x - previous.x) * 0.35;
        goal.pitch = clamp(goal.pitch + (current.y - previous.y) * 0.35, -85, 85);
        pointers.set(e.pointerId, current);
    } else if (pointers.size === 2) {
        const before = pinchDistance();
        pointers.set(e.pointerId, current);
        setZoom(goal.zoom * before / Math.max(1, pinchDistance()));
    } else {
        pointers.set(e.pointerId, current);
    }
});

const releasePointer = e => {
    pointers.delete(e.pointerId);
    if (pointers.size === 0) canvas.style.cursor = 'grab';
};
canvas.addEventListener('pointerup', releasePointer);
canvas.addEventListener('pointercancel', releasePointer);
canvas.addEventListener('lostpointercapture', releasePointer);

canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
    setZoom(goal.zoom * Math.exp(clamp(e.deltaY * unit, -240, 240) * 0.001));
}, { passive: false });

window.addEventListener('resize', () => app.resizeCanvas());

function updateCamera(dt) {
    const k = 1 - Math.exp(-12 * dt);
    for (const key of Object.keys(view)) view[key] += (goal[key] - view[key]) * k;

    // 画面比に応じて、ひげの先と耳の両方が収まる距離を選ぶ
    const aspect = device.width / Math.max(1, device.height);
    const tan = Math.tan(FOV * Math.PI / 360);
    const fit = Math.max(3.65 / tan, 4.4 / (tan * aspect)) + 1.3;
    const distance = fit * view.zoom;

    const yaw = view.yaw * Math.PI / 180;
    const pitch = view.pitch * Math.PI / 180;
    camera.setPosition(
        target.x + distance * Math.sin(yaw) * Math.cos(pitch),
        target.y + distance * Math.sin(pitch),
        target.z + distance * Math.cos(yaw) * Math.cos(pitch)
    );
    camera.lookAt(target);

    keyLight.light.shadowDistance = distance + 6;
    const halfHeight = BACKDROP_DISTANCE * tan * 1.45;
    backdrop.setLocalScale(halfHeight * aspect, halfHeight, 1);
}

app.resizeCanvas();
updateCamera(0);
app.on('update', updateCamera);
