'use strict';

// ============================================================
// 雪だるまの夕景 — PlayCanvas Engine 2.25.0 (グローバル変数 pc)
// 形状・質感はすべてコードで生成しています。
// ============================================================

// ---------- 基本設定 ----------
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

// ---------- 数学ヘルパー ----------
const TAU = Math.PI * 2;
const DEG = 180 / Math.PI;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const smoothstep = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
};
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
];
const normalize = (a) => mul(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

// 方位角 yaw (0 = 正面 +Z) と仰角 elev から方向ベクトルを作る
const direction = (yaw, elev) => [
    Math.sin(yaw) * Math.cos(elev), Math.sin(elev), Math.cos(yaw) * Math.cos(elev)
];

// 毎回同じ景色になる擬似乱数
let randomState = 20251;
function random() {
    randomState = (randomState + 0x6D2B79F5) | 0;
    let t = Math.imul(randomState ^ (randomState >>> 15), 1 | randomState);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function hash(x, y, z) {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

// -1〜1 の3次元バリューノイズ
function noise(x, y, z) {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
    const fade = (t) => t * t * (3 - 2 * t);
    const fx = fade(x - ix), fy = fade(y - iy), fz = fade(z - iz);
    const row = (j, k) => mix(hash(ix, iy + j, iz + k), hash(ix + 1, iy + j, iz + k), fx);
    return mix(mix(row(0, 0), row(1, 0), fy), mix(row(0, 1), row(1, 1), fy), fz) * 2 - 1;
}

// 継ぎ目なく繰り返せる2次元ノイズ (u, v は 0〜1)
function tileNoise(u, v, period, seed) {
    const x = u * period, y = v * period;
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = smoothstep(0, 1, x - ix), fy = smoothstep(0, 1, y - iy);
    const h = (i, j) => hash((ix + i) % period, (iy + j) % period, seed);
    return mix(mix(h(0, 0), h(1, 0), fx), mix(h(0, 1), h(1, 1), fx), fy);
}

// ---------- メッシュ生成 ----------
const createGeo = () => ({ p: [], n: [], uv: [], c: [], i: [] });
const WHITE = [1, 1, 1];

function pushVertex(g, p, n, u, v, color = WHITE) {
    g.p.push(p[0], p[1], p[2]);
    g.n.push(n[0], n[1], n[2]);
    g.uv.push(u, v);
    g.c.push(color[0], color[1], color[2], 1);
}

function pushGrid(g, base, columns, rows) {
    for (let j = 0; j < rows; j++) {
        for (let i = 0; i < columns; i++) {
            const a = base + j * (columns + 1) + i;
            const c = a + columns + 1;
            g.i.push(a, a + 1, c + 1, a, c + 1, c);
        }
    }
}

// パラメトリック曲面。dP/du × dP/dv が外向きになる関数 fn を渡す
function addSurface(g, nu, nv, fn, { uvScale = [1, 1], uvFn = null, color = null } = {}) {
    const base = g.p.length / 3;
    const e = 1e-3;
    for (let j = 0; j <= nv; j++) {
        for (let i = 0; i <= nu; i++) {
            const u = i / nu, v = j / nv;
            const p = fn(u, v);
            const vc = clamp(v, 2 * e, 1 - 2 * e);
            const du = sub(fn(u + e, vc), fn(u - e, vc));
            const dv = sub(fn(u, vc + e), fn(u, vc - e));
            const uv = uvFn ? uvFn(p) : [u * uvScale[0], v * uvScale[1]];
            pushVertex(g, p, normalize(cross(du, dv)), uv[0], uv[1],
                typeof color === 'function' ? color(p, u, v) : color || WHITE);
        }
    }
    pushGrid(g, base, nu, nv);
    return g;
}

// 回転体。profile は [半径, 高さ] を下から上へ。急な角は自動で硬いエッジになる
function addLathe(g, profile, segments = 48, color = WHITE) {
    const normals = [];
    for (let i = 0; i < profile.length - 1; i++) {
        const dr = profile[i + 1][0] - profile[i][0];
        const dy = profile[i + 1][1] - profile[i][1];
        const l = Math.hypot(dr, dy) || 1;
        normals.push([dy / l, -dr / l]);
    }
    const blend = (a, b) => {
        if (!b || a[0] * b[0] + a[1] * b[1] < 0.7) return a;
        const l = Math.hypot(a[0] + b[0], a[1] + b[1]);
        return [(a[0] + b[0]) / l, (a[1] + b[1]) / l];
    };
    normals.forEach((normal, i) => {
        const base = g.p.length / 3;
        const ends = [
            [profile[i], blend(normal, normals[i - 1])],
            [profile[i + 1], blend(normal, normals[i + 1])]
        ];
        ends.forEach(([point, n], row) => {
            for (let k = 0; k <= segments; k++) {
                const s = Math.sin(k / segments * TAU), c = Math.cos(k / segments * TAU);
                pushVertex(g, [point[0] * s, point[1], point[0] * c],
                    [n[0] * s, n[1], n[0] * c], k / segments, row, color);
            }
        });
        pushGrid(g, base, segments, 1);
    });
    return g;
}

// Catmull-Rom 曲線
function curvePoint(points, t) {
    const x = clamp(t, 0, 1) * (points.length - 1);
    const i = Math.min(Math.floor(x), points.length - 2);
    const f = x - i;
    const at = (k) => points[clamp(k, 0, points.length - 1)];
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    return [0, 1, 2].map((k) => 0.5 * (
        2 * b[k] + (c[k] - a[k]) * f +
        (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f +
        (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f
    ));
}

// 曲線に沿ったチューブ。radius(t, 角度) で太さを指定
function addTube(g, points, radius, { sides = 10, steps = 24, color = WHITE } = {}) {
    const base = g.p.length / 3;
    let normal = null;
    for (let j = -1; j <= steps + 1; j++) {
        const t = clamp(j / steps, 0, 1);
        const center = curvePoint(points, t);
        const tangent = normalize(sub(curvePoint(points, t + 0.01), curvePoint(points, t - 0.01)));
        if (!normal) normal = Math.abs(tangent[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
        normal = normalize(sub(normal, mul(tangent, dot(normal, tangent))));
        const binormal = cross(tangent, normal);
        const cap = j < 0 ? -1 : j > steps ? 1 : 0;
        for (let i = 0; i <= sides; i++) {
            const a = (i % sides) / sides * TAU;
            const out = add(mul(normal, Math.cos(a)), mul(binormal, Math.sin(a)));
            const r = cap ? 0 : radius(t, a);
            pushVertex(g, add(center, mul(out, r)), cap ? mul(tangent, cap) : out,
                i / sides, t * 4, color);
        }
    }
    pushGrid(g, base, sides, steps + 2);
    return g;
}

// 凹凸のある楕円体 (石・雪の塊・結び目など)
function addLump(g, center, size, { seed = 0, amount = 0.1, frequency = 2, nu = 20, nv = 14, uvScale = [2, 1] } = {}) {
    return addSurface(g, nu, nv, (u, v) => {
        const d = direction(u * TAU, (v - 0.5) * Math.PI);
        const k = 1 + amount * noise(d[0] * frequency + seed, d[1] * frequency + seed * 1.7, d[2] * frequency - seed);
        return [center[0] + d[0] * size[0] * k, center[1] + d[1] * size[1] * k, center[2] + d[2] * size[2] * k];
    }, { uvScale });
}

function buildMesh(g) {
    const mesh = new pc.Mesh(device);
    mesh.setPositions(g.p);
    mesh.setNormals(g.n);
    mesh.setUvs(0, g.uv);
    mesh.setColors(g.c);
    mesh.setIndices(g.i);
    mesh.update();
    return mesh;
}

function addEntity(parent, source, material, { position, euler, scale, cast = true, receive = true } = {}) {
    const entity = new pc.Entity();
    const mesh = source instanceof pc.Mesh ? source : buildMesh(source);
    entity.addComponent('render', { meshInstances: [new pc.MeshInstance(mesh, material)] });
    entity.render.castShadows = cast;
    entity.render.receiveShadows = receive;
    if (position) entity.setLocalPosition(position[0], position[1], position[2]);
    if (euler) entity.setLocalEulerAngles(euler[0], euler[1], euler[2]);
    if (scale) entity.setLocalScale(scale, scale, scale);
    parent.addChild(entity);
    return entity;
}

// ---------- 質感 ----------
// 高さ関数からタイル状の法線マップを数値的に生成する
function createNormalMap(size, height, strength) {
    const h = new Float32Array(size * size);
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) h[y * size + x] = height(x / size, y / size);
    }
    const at = (x, y) => h[((y + size) % size) * size + (x + size) % size];
    const data = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const n = normalize([
                (at(x - 1, y) - at(x + 1, y)) * strength,
                (at(x, y - 1) - at(x, y + 1)) * strength,
                1
            ]);
            const o = (y * size + x) * 4;
            for (let k = 0; k < 3; k++) data[o + k] = Math.round((n[k] * 0.5 + 0.5) * 255);
            data[o + 3] = 255;
        }
    }
    return new pc.Texture(device, {
        width: size,
        height: size,
        format: pc.PIXELFORMAT_RGBA8,
        mipmaps: true,
        minFilter: pc.FILTER_LINEAR_MIPMAP_LINEAR,
        magFilter: pc.FILTER_LINEAR,
        addressU: pc.ADDRESS_REPEAT,
        addressV: pc.ADDRESS_REPEAT,
        anisotropy: 4,
        levels: [data]
    });
}

const snowNormal = createNormalMap(256, (u, v) =>
    tileNoise(u, v, 12, 1) * 0.5 + tileNoise(u, v, 32, 2) * 0.3 + tileNoise(u, v, 90, 3) * 0.2, 4);

// V字の編み目
const knitNormal = createNormalMap(64, (u, v) => {
    const strand = Math.abs(Math.sin(Math.PI * (v + Math.abs(u - 0.5))));
    return Math.sqrt(strand) * Math.sqrt(Math.abs(Math.sin(TAU * u)));
}, 4);

function createMaterial(color, gloss, options = {}) {
    const material = new pc.StandardMaterial();
    material.diffuse = new pc.Color(color[0], color[1], color[2]);
    material.useMetalness = true;
    material.metalness = 0;
    material.gloss = gloss;
    Object.assign(material, options);
    material.update();
    return material;
}

const materials = {
    snow: createMaterial([0.94, 0.96, 1.0], 0.36, { normalMap: snowNormal, bumpiness: 0.45, diffuseVertexColor: true }),
    ground: createMaterial([0.83, 0.88, 0.97], 0.34, { normalMap: snowNormal, bumpiness: 0.5 }),
    coal: createMaterial([0.075, 0.075, 0.09], 0.62),
    hat: createMaterial([0.06, 0.06, 0.075], 0.52),
    band: createMaterial([0.62, 0.05, 0.06], 0.45),
    scarf: createMaterial([0.80, 0.055, 0.065], 0.25, { normalMap: knitNormal, bumpiness: 0.8 }),
    carrot: createMaterial([0.96, 0.40, 0.07], 0.42),
    bark: createMaterial([0.32, 0.19, 0.11], 0.2),
    needles: createMaterial([1, 1, 1], 0.28, { diffuseVertexColor: true }),
    metal: createMaterial([0.27, 0.18, 0.12], 0.66, { metalness: 0.15 }),
    wax: createMaterial([0.95, 0.86, 0.68], 0.4, {
        emissive: new pc.Color(1, 0.55, 0.22), emissiveIntensity: 0.5
    }),
    flame: createMaterial([0, 0, 0], 0, {
        emissive: new pc.Color(1, 0.74, 0.32), emissiveIntensity: 5
    }),
    glass: createMaterial([0.9, 0.6, 0.3], 0.9, {
        emissive: new pc.Color(1, 0.55, 0.18), emissiveIntensity: 0.6,
        opacity: 0.3, blendType: pc.BLEND_NORMAL, depthWrite: false
    }),
    flake: createMaterial([1, 1, 1], 0.2, {
        emissive: new pc.Color(0.8, 0.86, 1), emissiveIntensity: 0.6
    }),
    sky: createMaterial([0, 0, 0], 0, {
        emissive: new pc.Color(1, 1, 1), emissiveVertexColor: true,
        useLighting: false, useFog: false, cull: pc.CULLFACE_NONE
    }),
    halo: createMaterial([0, 0, 0], 0, {
        emissive: new pc.Color(1, 1, 1), emissiveVertexColor: true,
        useLighting: false, useFog: false, cull: pc.CULLFACE_NONE,
        blendType: pc.BLEND_ADDITIVE, depthWrite: false
    })
};

// ---------- 空と雪原 ----------
const TREE = [-2.5, -1.9];
const LANTERN = [1.95, 1.05];

function groundHeight(x, z) {
    const r = Math.hypot(x, z);
    const mound = (cx, cz, height, width) =>
        height * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (width * width));
    const drifts = 0.17 * noise(x * 0.35, 3.1, z * 0.35) + 0.05 * noise(x * 1.1, 8.4, z * 1.1);
    const hills = smoothstep(16, 52, r) * (3.4 + 3.6 * noise(x * 0.06, 5.5, z * 0.06));
    return drifts * smoothstep(0.8, 3.5, r) + hills +
        mound(0, 0, 0.13, 1.35) + mound(TREE[0], TREE[1], 0.16, 0.9) + mound(LANTERN[0], LANTERN[1], 0.05, 0.5);
}

function buildEnvironment() {
    const ground = addSurface(createGeo(), 160, 130, (u, v) => {
        const r = 75 * Math.pow(Math.max(0, 1 - v), 2.5);
        const x = r * Math.sin(u * TAU), z = r * Math.cos(u * TAU);
        return [x, groundHeight(x, z), z];
    }, { uvFn: (p) => [p[0] * 0.55, p[2] * 0.55] });
    addEntity(app.root, ground, materials.ground, { cast: false });

    const toLinear = (c) => c.map((x) => Math.pow(x, 2.2));
    const stops = [
        [0.00, toLinear([0.95, 0.71, 0.62])],
        [0.09, toLinear([0.80, 0.64, 0.72])],
        [0.26, toLinear([0.46, 0.50, 0.74])],
        [0.85, toLinear([0.14, 0.22, 0.46])]
    ];
    const skyColor = (p) => {
        const y = p[1] / 120;
        for (let i = 1; i < stops.length; i++) {
            if (y < stops[i][0]) {
                return mix3(stops[i - 1][1], stops[i][1], smoothstep(stops[i - 1][0], stops[i][0], y));
            }
        }
        return stops[stops.length - 1][1];
    };
    const dome = addSurface(createGeo(), 32, 96,
        (u, v) => mul(direction(u * TAU, (v - 0.5) * Math.PI), 120), { color: skyColor });
    addEntity(app.root, dome, materials.sky, { cast: false, receive: false });
}

// ---------- 雪だるま ----------
const BALLS = {
    bottom: { y: 0.98, r: 1.12, seed: 3 },
    middle: { y: 2.38, r: 0.84, seed: 11 },
    head: { y: 3.55, r: 0.64, seed: 23 }
};

// わずかにいびつな雪玉の表面。飾りの配置にも同じ関数を使う
function ballSurface(ball, d, offset = 0) {
    const s = ball.seed;
    const r = offset + ball.r * (1 +
        0.022 * noise(d[0] * 1.7 + s, d[1] * 1.7, d[2] * 1.7 - s) +
        0.007 * noise(d[0] * 6 + s, d[1] * 6, d[2] * 6 - s));
    return [d[0] * r, ball.y + d[1] * r * 0.95, d[2] * r];
}

function buildSnowman() {
    const root = new pc.Entity('Snowman');
    app.root.addChild(root);

    // 胴体と頭。頭にはほんのり頬の赤みを付ける
    const cheeks = [-1, 1].map((side) => ballSurface(BALLS.head, direction(side * 0.66, -0.08)));
    for (const ball of Object.values(BALLS)) {
        const color = ball !== BALLS.head ? null : (p) => {
            const d = Math.min(...cheeks.map((c) => Math.hypot(...sub(p, c))));
            return mix3(WHITE, [1, 0.5, 0.5], 0.55 * Math.exp(-(d * d) / 0.012));
        };
        addEntity(root, addSurface(createGeo(), 80, 56,
            (u, v) => ballSurface(ball, direction(u * TAU, (v - 0.5) * Math.PI)),
            { uvScale: [6, 3], color }), materials.snow);
    }

    // 石の目と笑った口
    const addStone = (yaw, elev, size, seed) => {
        const stone = addLump(createGeo(), [0, 0, 0], [size, size * 1.05, size * 0.62],
            { seed, amount: 0.22, frequency: 1.8 });
        addEntity(root, stone, materials.coal, {
            position: ballSurface(BALLS.head, direction(yaw, elev), size * 0.18),
            euler: [-elev * DEG, yaw * DEG, 0]
        });
    };
    addStone(-0.35, 0.29, 0.083, 1);
    addStone(0.35, 0.29, 0.083, 5);
    for (let i = 0; i < 7; i++) {
        const t = i / 3 - 1;
        addStone(t * 0.47, -0.41 + 0.25 * t * t, 0.038 + 0.005 * (i % 2), 9 + i * 3);
    }

    // にんじんの鼻 (輪状の溝と、わずかな曲がり)
    const carrot = addSurface(createGeo(), 28, 60, (u, v) => {
        const groove = 1 - 0.07 * Math.pow(Math.abs(Math.sin(v * 21 + Math.sin(u * TAU) * 0.6)), 8);
        const r = 0.108 * Math.pow(Math.max(0, 1 - v), 0.78) * groove + 0.002;
        return [
            r * Math.sin(u * TAU) + 0.025 * v * v,
            v * 0.6,
            r * Math.cos(u * TAU) + 0.045 * v * v
        ];
    });
    addEntity(root, carrot, materials.carrot, {
        position: ballSurface(BALLS.head, direction(0, 0.03), -0.05),
        euler: [90 - 3, 0, 0]
    });

    // 縁と4つ穴のあるボタン
    const button = buildMesh(addLathe(createGeo(), [
        [0, -0.03], [0.08, -0.03], [0.092, -0.005], [0.09, 0.022],
        [0.078, 0.032], [0.066, 0.024], [0.055, 0.014], [0, 0.014]
    ], 36));
    const thread = createGeo();
    for (const side of [-1, 1]) {
        addTube(thread, [[side * 0.02, 0.012, -0.026], [side * 0.02, 0.026, 0], [side * 0.02, 0.012, 0.026]],
            () => 0.006, { sides: 6, steps: 8 });
    }
    const threadMesh = buildMesh(thread);
    const buttonPlaces = [
        [BALLS.middle, 0.42], [BALLS.middle, 0.02], [BALLS.middle, -0.36], [BALLS.bottom, 0.55]
    ];
    for (const [ball, elev] of buttonPlaces) {
        const placement = {
            position: ballSurface(ball, direction(0, elev), 0.018),
            euler: [90 - elev * DEG, 0, 0]
        };
        addEntity(root, button, materials.coal, placement);
        addEntity(root, threadMesh, materials.band, placement);
    }

    buildHat(root);
    buildScarf(root);
    buildArms(root);
}

function buildHat(parent) {
    const hat = new pc.Entity('Hat');
    hat.setLocalPosition(0.02, 3.97, -0.02);
    hat.setLocalEulerAngles(-5, 0, -6);
    parent.addChild(hat);

    addEntity(hat, addLathe(createGeo(), [
        [0, 0], [0.58, 0], [0.66, 0.02], [0.705, 0.055], [0.71, 0.075], [0.69, 0.085],
        [0.64, 0.06], [0.57, 0.045], [0.475, 0.045], [0.458, 0.28], [0.468, 0.52],
        [0.49, 0.71], [0.485, 0.735], [0.46, 0.75], [0, 0.75]
    ], 72), materials.hat);
    addEntity(hat, addLathe(createGeo(), [
        [0.45, 0.05], [0.487, 0.06], [0.476, 0.19], [0.45, 0.2]
    ], 72), materials.band);

    // 帽子の上とつばに積もった雪
    const snow = addSurface(createGeo(), 44, 14, (u, v) => {
        const a = v * Math.PI / 2;
        const s = Math.sin(u * TAU), c = Math.cos(u * TAU);
        const r = 0.465 * Math.cos(a) * (1 + 0.06 * noise(s * 2.4, 2, c * 2.4));
        return [r * s, 0.735 + 0.125 * Math.pow(Math.sin(a), 0.7) + 0.02 * noise(r * s * 6, 7, r * c * 6), r * c];
    }, { uvScale: [4, 1] });
    for (const [start, end] of [[0.65, 2.3], [3.5, 5.0]]) {
        const arc = [];
        for (let i = 0; i <= 6; i++) {
            const a = mix(start, end, i / 6);
            arc.push([Math.sin(a) * 0.59, 0.062, Math.cos(a) * 0.59]);
        }
        addTube(snow, arc, (t, a) => 0.06 * Math.pow(Math.sin(Math.PI * clamp(t, 0.01, 0.99)), 0.5) *
            (1 + 0.18 * noise(t * 7, a, start)), { sides: 12, steps: 28 });
    }
    addEntity(hat, snow, materials.snow);
}

function buildScarf(parent) {
    const scarf = createGeo();

    // 首に巻いた2重の輪
    const addRing = (y, radius, thickness, tilt, seed) => addSurface(scarf, 24, 120, (u, v) => {
        const a = u * TAU, theta = v * TAU;
        const s = Math.sin(theta), c = Math.cos(theta);
        const fold = 1 + 0.10 * noise(s * 2.2 + seed, seed, c * 2.2);
        const r = radius + thickness * fold * Math.cos(a);
        return [r * s, y + tilt * s + 0.012 * Math.sin(theta * 3 + seed) - thickness * 0.95 * fold * Math.sin(a), r * c];
    }, { uvScale: [10, 60] });
    addRing(2.99, 0.565, 0.115, 0.025, 2);
    addRing(3.10, 0.52, 0.105, -0.025, 6);

    // 胴の丸みに沿って垂れる端。断面は薄い角丸の帯
    const addTail = (yaw, sway, endElev, width) => {
        const frame = (v) => {
            const angle = yaw + sway * v + 0.03 * Math.sin(v * 7);
            const d = direction(angle, mix(0.95, endElev, v));
            return { center: ballSurface(BALLS.middle, d, 0.06), out: d, side: [Math.cos(angle), 0, -Math.sin(angle)] };
        };
        const rounded = (x) => Math.sign(x) * Math.pow(Math.abs(x), 0.65);
        addSurface(scarf, 28, 48, (u, v) => {
            const f = frame(v);
            const end = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(2 * v - 1), 24)));
            const x = rounded(Math.cos(u * TAU)) * width * end;
            const y = rounded(Math.sin(u * TAU)) * 0.042 * end;
            return add(f.center, add(mul(f.side, x), mul(f.out, y)));
        }, { uvScale: [10, 14] });

        // フリンジ
        const f = frame(0.99);
        for (let i = 0; i < 8; i++) {
            const x = (i / 7 * 2 - 1) * width * 0.88;
            const start = add(f.center, mul(f.side, x));
            const drift = (random() - 0.5) * 0.035;
            addTube(scarf, [
                start,
                add(start, add(mul(f.side, drift * 0.4), [0, -0.06, 0])),
                add(start, add(mul(f.side, drift), [0, -0.13 - random() * 0.025, 0]))
            ], (t) => 0.013 + 0.004 * t, { sides: 7, steps: 6 });
        }
    };
    addTail(0.46, 0.03, -0.12, 0.135);
    addTail(0.72, 0.24, 0.22, 0.125);
    addLump(scarf, [0.34, 3.03, 0.55], [0.15, 0.14, 0.12], { seed: 4, amount: 0.12, uvScale: [16, 8] });
    addEntity(parent, scarf, materials.scarf);
}

function buildArms(parent) {
    const wood = createGeo();
    const snow = createGeo();
    const branch = (points, r0, r1, steps = 24) => addTube(wood, points, (t, a) =>
        mix(r0, r1, t) * (1 + 0.16 * noise(t * 14, Math.cos(a) * 1.8, Math.sin(a) * 1.8 + r0 * 90)),
    { sides: 10, steps });

    // 画面右の腕
    branch([[0.66, 2.50, 0.04], [1.12, 2.72, 0.12], [1.46, 3.05, 0.14], [1.72, 3.30, 0.2]], 0.052, 0.03, 34);
    branch([[1.70, 3.28, 0.195], [1.77, 3.45, 0.22], [1.79, 3.64, 0.21]], 0.026, 0.009);
    branch([[1.70, 3.28, 0.195], [1.86, 3.39, 0.24], [1.97, 3.54, 0.28]], 0.026, 0.009);
    branch([[1.69, 3.27, 0.195], [1.86, 3.29, 0.17], [2.02, 3.34, 0.12]], 0.023, 0.008);
    branch([[1.27, 2.86, 0.13], [1.42, 2.86, 0.2], [1.56, 2.93, 0.27]], 0.024, 0.008);

    // 画面左の腕 (少し高く上げて手を振る)
    branch([[-0.66, 2.50, 0.04], [-1.10, 2.68, 0.15], [-1.42, 3.06, 0.2], [-1.62, 3.42, 0.24]], 0.052, 0.03, 34);
    branch([[-1.61, 3.40, 0.24], [-1.60, 3.59, 0.27], [-1.54, 3.76, 0.28]], 0.026, 0.009);
    branch([[-1.61, 3.40, 0.24], [-1.71, 3.58, 0.26], [-1.76, 3.77, 0.25]], 0.026, 0.009);
    branch([[-1.60, 3.39, 0.24], [-1.76, 3.47, 0.23], [-1.91, 3.57, 0.19]], 0.023, 0.008);
    branch([[-1.30, 2.90, 0.18], [-1.47, 2.93, 0.24], [-1.60, 3.02, 0.32]], 0.024, 0.008);
    addEntity(parent, wood, materials.bark);

    // 枝の上に残る雪
    const ridge = (points) => addTube(snow, points, (t, a) =>
        0.042 * Math.pow(Math.sin(Math.PI * clamp(t, 0.01, 0.99)), 0.6) * (1 + 0.25 * noise(t * 8, a, 4)),
    { sides: 10, steps: 22 });
    ridge([[0.90, 2.645, 0.085], [1.12, 2.76, 0.12], [1.36, 2.98, 0.135]]);
    ridge([[-0.88, 2.615, 0.10], [-1.10, 2.72, 0.15], [-1.31, 2.95, 0.18]]);
    addEntity(parent, snow, materials.snow);
}

// ---------- 雪の積もったモミの木 ----------
function createTreeMeshes() {
    const green = createGeo();
    const snow = createGeo();
    const trunk = addLathe(createGeo(), [[0.19, -0.3], [0.14, 0.2], [0.11, 0.8]], 16);
    const up = [0, 1, 0];
    const dark = [0.012, 0.055, 0.034];
    const light = [0.045, 0.16, 0.085];
    const frost = [0.48, 0.60, 0.66];

    // 細い三角錐の針葉
    const addNeedle = (start, dir, length, width, color) => {
        const base = green.p.length / 3;
        const n = normalize(cross(dir, Math.abs(dir[1]) < 0.9 ? up : [1, 0, 0]));
        const b = cross(dir, n);
        for (let k = 0; k < 3; k++) {
            const a = k / 3 * TAU;
            const out = add(mul(n, Math.cos(a)), mul(b, Math.sin(a)));
            pushVertex(green, add(start, mul(out, width)), out, 0, 0, mul(color, 0.6));
        }
        pushVertex(green, add(start, mul(dir, length)), dir, 0, 1, color);
        for (let k = 0; k < 3; k++) green.i.push(base + k, base + (k + 1) % 3, base + 3);
    };

    addLathe(green, [[0, 0.5], [0.52, 0.44], [0.05, 4.15], [0, 4.35]], 20, dark);

    const TIERS = 13;
    for (let tier = 0; tier < TIERS; tier++) {
        const f = tier / (TIERS - 1);
        const y = 0.62 + f * 3.48;
        const reach = 1.22 * Math.pow(1 - f, 0.85) + 0.16;
        const count = Math.round(6 + 8 * (1 - f));
        for (let b = 0; b < count; b++) {
            const yaw = (b + (tier % 2) * 0.5) / count * TAU + (random() - 0.5) * 0.25;
            const length = reach * (0.88 + 0.22 * random());
            const forward = [Math.sin(yaw), 0, Math.cos(yaw)];
            const side = [Math.cos(yaw), 0, -Math.sin(yaw)];
            const width = 0.17 * length + 0.045;
            const spine = (t) => add(mul(forward, length * t), [0, y + length * (0.12 * t - 0.42 * t * t), 0]);
            const taper = (t) => Math.sin(Math.PI * Math.pow(clamp(t, 0, 1), 0.65));
            const seed = tier * 17 + b * 3;

            // 葉の房
            addSurface(green, 9, 7, (u, v) => {
                const s = width * taper(v);
                return add(spine(v), add(mul(side, Math.cos(u * TAU) * s), [0, Math.sin(u * TAU) * s * 0.45, 0]));
            }, { color: (p, u, v) => mix3(dark, light, v * 0.6) });

            // 房の上に積もった、ふっくらした雪
            addSurface(snow, 11, 9, (u, v) => {
                const t = mix(0.14, 0.93, v);
                const s = width * Math.pow(Math.max(0, Math.sin(Math.PI * v)), 0.55) * mix(1.02, 0.6, v) *
                    (1 + 0.24 * noise(v * 4 + seed, Math.cos(u * TAU), Math.sin(u * TAU) + seed));
                const c = add(spine(t), [0, width * 0.36 * taper(t), 0]);
                return add(c, add(mul(side, Math.cos(u * TAU) * s), [0, Math.sin(u * TAU) * s * 0.4, 0]));
            }, { uvScale: [1, 1] });

            // 房の輪郭を崩す針葉
            for (let k = 0; k < 30; k++) {
                const t = 0.2 + 0.8 * random();
                const s = random() * 2 - 1;
                const start = add(spine(t), mul(side, s * width * taper(t) * 0.8));
                const dir = normalize(add(mul(forward, 0.65), add(mul(side, s * 1.2), [0, 0.1 - 0.65 * random(), 0])));
                const color = random() < 0.13 ? frost : mix3(dark, light, 0.35 + 0.65 * random());
                addNeedle(start, dir, (0.10 + 0.09 * random()) * (0.6 + 0.4 * (1 - f)), 0.012, color);
            }
        }
    }
    for (let k = 0; k < 36; k++) {
        const a = random() * TAU;
        addNeedle([0, 4.12 + random() * 0.24, 0],
            normalize([Math.sin(a) * 0.55, 0.9, Math.cos(a) * 0.55]), 0.14, 0.012, light);
    }
    addLump(snow, [0, 4.38, 0], [0.075, 0.13, 0.075], { seed: 8, amount: 0.2 });

    return { green: buildMesh(green), snow: buildMesh(snow), trunk: buildMesh(trunk) };
}

function placeTree(meshes, x, z, scale, yaw, castShadows) {
    const tree = new pc.Entity('Fir');
    tree.setLocalPosition(x, groundHeight(x, z) - 0.08, z);
    tree.setLocalEulerAngles(0, yaw, 0);
    tree.setLocalScale(scale, scale, scale);
    app.root.addChild(tree);
    addEntity(tree, meshes.trunk, materials.bark, { cast: castShadows });
    addEntity(tree, meshes.green, materials.needles, { cast: castShadows });
    addEntity(tree, meshes.snow, materials.snow, { cast: castShadows });
}

function buildTrees() {
    const meshes = createTreeMeshes();
    placeTree(meshes, TREE[0], TREE[1], 1, 15, true);

    // 遠景の林
    const COUNT = 18;
    for (let i = 0; i < COUNT; i++) {
        const angle = (i + random() * 0.7) / COUNT * TAU;
        const radius = 24 + random() * 17;
        placeTree(meshes, Math.sin(angle) * radius, Math.cos(angle) * radius,
            0.9 + random() * 0.8, random() * 360, false);
    }
}

// ---------- ランタン ----------
function buildLantern() {
    const root = new pc.Entity('Lantern');
    root.setLocalPosition(LANTERN[0], groundHeight(LANTERN[0], LANTERN[1]) - 0.02, LANTERN[1]);
    root.setLocalEulerAngles(0, -18, 0);
    root.setLocalScale(1.12, 1.12, 1.12);
    app.root.addChild(root);

    const metal = createGeo();
    addLathe(metal, [
        [0, 0], [0.21, 0], [0.225, 0.02], [0.22, 0.05], [0.185, 0.07],
        [0.175, 0.11], [0.19, 0.125], [0.185, 0.145], [0, 0.145]
    ]);
    addLathe(metal, [
        [0, 0.505], [0.2, 0.505], [0.22, 0.52], [0.215, 0.54], [0.13, 0.62],
        [0.09, 0.65], [0.09, 0.70], [0.105, 0.71], [0.095, 0.735], [0, 0.755]
    ]);
    for (let i = 0; i < 6; i++) {
        const a = i / 6 * TAU;
        const at = (r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
        addTube(metal, [at(0.175, 0.13), at(0.19, 0.325), at(0.175, 0.52)], () => 0.0085, { sides: 7, steps: 12 });
    }
    const handle = [];
    for (let i = 0; i <= 12; i++) {
        const a = i / 12 * Math.PI;
        handle.push([Math.cos(a) * 0.215, 0.53 + Math.sin(a) * 0.39, 0]);
    }
    addTube(metal, handle, () => 0.0115, { sides: 8, steps: 40 });
    addEntity(root, metal, materials.metal);

    addEntity(root, addLathe(createGeo(), [[0, 0.14], [0.065, 0.14], [0.062, 0.26], [0.045, 0.27], [0, 0.262]], 24),
        materials.wax, { cast: false });
    const flame = addEntity(root, addLathe(createGeo(), [
        [0, 0], [0.026, 0.018], [0.034, 0.045], [0.027, 0.08], [0.012, 0.118], [0, 0.145]
    ], 20), materials.flame, { position: [0, 0.272, 0], cast: false, receive: false });
    addEntity(root, addLathe(createGeo(), [
        [0.145, 0.145], [0.162, 0.22], [0.168, 0.325], [0.162, 0.43], [0.145, 0.505]
    ], 40), materials.glass, { cast: false, receive: false });

    // 屋根の雪
    const snow = addSurface(createGeo(), 32, 10, (u, v) => {
        const s = Math.sin(u * TAU), c = Math.cos(u * TAU);
        const r = mix(0.215, 0.085, v) * (1 + 0.08 * noise(s * 2.5, 3, c * 2.5));
        const puff = 0.042 * Math.pow(Math.max(0, Math.sin(Math.PI * v)), 0.6);
        return [(r + puff * 0.5) * s, 0.538 + 0.115 * v + puff, (r + puff * 0.5) * c];
    }, { uvScale: [3, 1] });
    addLump(snow, [0, 0.75, 0], [0.095, 0.042, 0.095], { seed: 5 });
    addEntity(root, snow, materials.snow, { cast: false });

    const light = new pc.Entity('LanternLight');
    light.addComponent('light', {
        type: 'omni',
        color: new pc.Color(1, 0.62, 0.27),
        intensity: 0.17,
        range: 7,
        falloffMode: pc.LIGHTFALLOFF_INVERSESQUARED,
        castShadows: false
    });
    light.setLocalPosition(0, 0.36, 0);
    root.addChild(light);

    // 常にカメラを向く柔らかな光のにじみ
    const glow = addSurface(createGeo(), 40, 16, (u, v) =>
        [0.8 * v * Math.cos(u * TAU), 0.8 * v * Math.sin(u * TAU), 0], {
        color: (p, u, v) => mul([1, 0.46, 0.14], 0.42 * Math.pow(1 - v, 2.4))
    });
    const halo = addEntity(app.root, glow, materials.halo, { cast: false, receive: false });

    return { light, flame, halo, center: light.getPosition().clone() };
}

// ---------- 降る雪 ----------
function buildSnowfall() {
    const HEIGHT = 10;
    const axes = [[1, 0, 0], [0, 0, -1], [-1, 0, 0], [0, 0, 1]];
    const groups = [];
    for (let layer = 0; layer < 3; layer++) {
        const g = createGeo();
        for (let i = 0; i < 210; i++) {
            const a = random() * TAU, r = 10 * Math.sqrt(random());
            const center = [Math.sin(a) * r, random() * HEIGHT, Math.cos(a) * r];
            const size = 0.01 + random() * 0.013;
            const base = g.p.length / 3;
            for (const d of [...axes, [0, 1, 0], [0, -1, 0]]) {
                pushVertex(g, add(center, mul(d, size)), d, 0, 0);
            }
            for (let k = 0; k < 4; k++) {
                const next = (k + 1) % 4;
                g.i.push(base + k, base + next, base + 4, base + next, base + k, base + 5);
            }
        }
        const mesh = buildMesh(g);
        const group = new pc.Entity('Snowfall');
        app.root.addChild(group);
        addEntity(group, mesh, materials.flake, { cast: false, receive: false });
        addEntity(group, mesh, materials.flake, { position: [0, HEIGHT, 0], cast: false, receive: false });
        groups.push(group);
    }
    return (time) => groups.forEach((group, i) => {
        group.setLocalPosition(
            0.3 * Math.sin(time * 0.35 + i * 2),
            -((time * (0.38 + i * 0.13)) % HEIGHT),
            0.3 * Math.cos(time * 0.28 + i)
        );
    });
}

// ---------- 照明 ----------
function addSun(from, color, intensity, options = {}) {
    const light = new pc.Entity();
    light.addComponent('light', {
        type: 'directional',
        color: new pc.Color(color[0], color[1], color[2]),
        intensity,
        castShadows: false,
        ...options
    });
    const d = normalize(mul(from, -1));
    // PlayCanvas の平行光源はローカル -Y 方向を照らす
    light.setRotation(new pc.Quat().setFromDirections(new pc.Vec3(0, -1, 0), new pc.Vec3(d[0], d[1], d[2])));
    app.root.addChild(light);
    return light;
}

app.scene.ambientLight = new pc.Color(0.38, 0.45, 0.63);
app.scene.fog.type = pc.FOG_LINEAR;
app.scene.fog.color = new pc.Color(0.72, 0.64, 0.73);
app.scene.fog.start = 18;
app.scene.fog.end = 82;

const sun = addSun([-0.64, 0.58, 0.55], [1, 0.87, 0.72], 1.3, {
    castShadows: true,
    shadowType: pc.SHADOW_PCF5_32F,
    shadowResolution: Math.min(4096, device.maxTextureSize),
    shadowDistance: 24,
    shadowBias: 0.15,
    normalOffsetBias: 0.04
});
addSun([0.8, 0.35, 0.6], [0.55, 0.68, 1], 0.24);     // 影側を起こす青い補助光
addSun([0.5, 0.45, -0.85], [1, 0.72, 0.78], 0.5);    // 輪郭を際立たせる逆光

// ---------- シーン組み立て ----------
buildEnvironment();
buildSnowman();
buildTrees();
const lantern = buildLantern();
const updateSnowfall = buildSnowfall();

// ---------- カメラと操作 ----------
const camera = new pc.Entity('Camera');
camera.addComponent('camera', {
    clearColor: new pc.Color(0.5, 0.52, 0.72),
    fov: 32,
    nearClip: 0.1,
    farClip: 260,
    toneMapping: pc.TONEMAP_ACES
});
app.root.addChild(camera);

const TARGET = [-0.45, 2.42, 0];
const LIMITS = { minPitch: -0.02, maxPitch: 1.35, minDistance: 4.5, maxDistance: 17 };
const view = { yaw: -0.12, pitch: 0.075, distance: 11.3 };
const goal = { ...view };

const zoomBy = (factor) => {
    goal.distance = clamp(goal.distance * factor, LIMITS.minDistance, LIMITS.maxDistance);
};

const pointers = new Map();
const pinchDistance = () => {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
};

canvas.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    canvas.style.cursor = 'grabbing';
});

canvas.addEventListener('pointermove', (event) => {
    const last = pointers.get(event.pointerId);
    if (!last) return;
    const before = pointers.size === 2 ? pinchDistance() : 0;
    const dx = event.clientX - last.x, dy = event.clientY - last.y;
    last.x = event.clientX;
    last.y = event.clientY;
    if (pointers.size === 1) {
        goal.yaw -= dx * 0.007;
        goal.pitch = clamp(goal.pitch + dy * 0.006, LIMITS.minPitch, LIMITS.maxPitch);
    } else if (pointers.size === 2) {
        zoomBy(before / Math.max(1, pinchDistance()));
    }
});

const releasePointer = (event) => {
    pointers.delete(event.pointerId);
    if (pointers.size === 0) canvas.style.cursor = 'grab';
};
canvas.addEventListener('pointerup', releasePointer);
canvas.addEventListener('pointercancel', releasePointer);
canvas.addEventListener('lostpointercapture', releasePointer);
canvas.addEventListener('contextmenu', (event) => event.preventDefault());

canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1;
    zoomBy(Math.exp(clamp(event.deltaY * unit, -240, 240) * 0.001));
}, { passive: false });

function resize() {
    app.resizeCanvas();
    // 縦長では水平画角を固定し、左右が切れないようにする
    camera.camera.horizontalFov = window.innerWidth < window.innerHeight;
}
window.addEventListener('resize', resize);

function updateCamera(dt) {
    const k = 1 - Math.exp(-dt * 11);
    for (const key of ['yaw', 'pitch', 'distance']) view[key] += (goal[key] - view[key]) * k;

    const p = add(TARGET, mul(direction(view.yaw, view.pitch), view.distance));
    p[1] = Math.max(p[1], groundHeight(p[0], p[2]) + 0.35);
    camera.setPosition(p[0], p[1], p[2]);
    camera.lookAt(TARGET[0], TARGET[1], TARGET[2]);
    sun.light.shadowDistance = view.distance + 10;
}

// ---------- アニメーション ----------
let time = 0;
app.on('update', (dt) => {
    time += dt;
    updateCamera(dt);
    updateSnowfall(time);

    // ろうそくの揺らぎ
    const flicker = 1 + 0.09 * noise(time * 5, 1, 2) + 0.04 * noise(time * 13, 4, 6);
    lantern.light.light.intensity = 0.17 * flicker;
    lantern.flame.setLocalScale(1, 0.9 + 0.15 * flicker, 1);

    const c = lantern.center;
    const eye = camera.getPosition();
    const toEye = normalize([eye.x - c.x, eye.y - c.y, eye.z - c.z]);
    lantern.halo.setPosition(c.x + toEye[0] * 0.3, c.y + toEye[1] * 0.3, c.z + toEye[2] * 0.3);
    lantern.halo.setRotation(camera.getRotation());
    lantern.halo.setLocalScale(flicker, flicker, flicker);
});

resize();
updateCamera(0);
app.start();
