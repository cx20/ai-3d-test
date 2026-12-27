(() => {
    "use strict";

    const canvas = document.getElementById("app");
    document.documentElement.style.cssText = "width:100%;height:100%;margin:0;overflow:hidden";
    document.body.style.cssText = "width:100%;height:100%;margin:0;overflow:hidden;background:#182d50";
    canvas.style.cssText = "display:block;width:100%;height:100%;touch-action:none;cursor:grab";

    const app = new pc.Application(canvas, {
        graphicsDeviceOptions: {
            deviceTypes: ["webgl2"],
            antialias: true,
            alpha: false,
            powerPreference: "high-performance"
        }
    });

    const device = app.graphicsDevice;
    device.maxPixelRatio = Math.min(window.devicePixelRatio || 1, 2);

    const PI = Math.PI;
    const TAU = PI * 2;
    const { sin, cos, sqrt, abs, min, max, pow, floor } = Math;

    let seed = 1272026;

    function random() {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    }

    const range = (a, b) => a + (b - a) * random();
    const clamp = (x, a = 0, b = 1) => max(a, min(b, x));
    const mix = (a, b, t) => a + (b - a) * t;
    const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

    function cross(a, b) {
        return [
            a[1] * b[2] - a[2] * b[1],
            a[2] * b[0] - a[0] * b[2],
            a[0] * b[1] - a[1] * b[0]
        ];
    }

    function unit(a) {
        const l = sqrt(dot(a, a));
        return l > 1e-10 ? mul(a, 1 / l) : [0, 1, 0];
    }

    function lerp3(a, b, t) {
        return [
            mix(a[0], b[0], t),
            mix(a[1], b[1], t),
            mix(a[2], b[2], t)
        ];
    }

    function rgb(hex) {
        return [
            ((hex >> 16) & 255) / 255,
            ((hex >> 8) & 255) / 255,
            (hex & 255) / 255
        ];
    }

    function rotateY(p, a) {
        return [
            p[0] * cos(a) + p[2] * sin(a),
            p[1],
            p[2] * cos(a) - p[0] * sin(a)
        ];
    }

    function rotateZ(p, a) {
        return [
            p[0] * cos(a) - p[1] * sin(a),
            p[0] * sin(a) + p[1] * cos(a),
            p[2]
        ];
    }

    function rotateX(p, a) {
        return [
            p[0],
            p[1] * cos(a) - p[2] * sin(a),
            p[1] * sin(a) + p[2] * cos(a)
        ];
    }

    const UP = [0, 1, 0];
    const SUN = unit([-0.72, 0.91, 0.48]);
    const SHADOW_X = unit(cross(UP, SUN));
    const SHADOW_Y = cross(SUN, SHADOW_X);
    const SHADOW_CENTER = [0, 2, 0];
    const SHADOW_WIDTH = 11;
    const SHADOW_SIZE = 1536;

    const SNOW = rgb(0xf4f9ff);
    const ICE = rgb(0xcbdff2);
    const COAL = rgb(0x262838);
    const HAT = rgb(0x202338);
    const RED = rgb(0xd4263c);
    const DARK_RED = rgb(0x961b32);
    const GOLD = rgb(0xdba452);
    const WOOD = rgb(0x704632);
    const PINE = rgb(0x16534e);
    const BRONZE = rgb(0x514035);

    const MAT = {
        NORMAL: 0,
        SNOW: 1,
        METAL: 2,
        GLASS: 3,
        LIGHT: 4,
        WOOL: 5,
        WOOD: 6,
        PINE: 7,
        GROUND: 8,
        SKY: 9
    };

    const snowmanX = 0.20;
    const treeX = -1.99;
    const treeZ = -1.54;
    const lanternX = 1.91;
    const lanternZ = 0.84;

    function groundHeight(x, z) {
        const d = sqrt(x * x + z * z);
        const f = clamp((d - 2.1) / 6);
        return (
            -0.025 +
            0.018 * sin(x * 2.1 + z * 0.7) * cos(z * 2.3) +
            0.012 * sin(x * 3.7 - z * 1.8) +
            f * (
                0.20 * sin(x * 0.63 + z * 0.18) +
                0.17 * cos(z * 0.53 - x * 0.22) +
                0.09 * sin(x * 1.05 + z * 0.72)
            ) +
            max(0, d - 7) * 0.024
        );
    }

    const lanternY = groundHeight(lanternX, lanternZ) + 0.025;
    const lampPosition = [lanternX, lanternY + 0.49, lanternZ];

    // Geometry is assembled in world space to keep the scene lightweight.
    const positions = [];
    const normals = [];
    const colors = [];
    const surfaceData = [];
    const indices = [];

    const shadowDepth = new Float32Array(SHADOW_SIZE * SHADOW_SIZE);
    shadowDepth.fill(-100);

    let castsShadow = true;

    function projectShadow(p) {
        const q = sub(p, SHADOW_CENTER);
        return [
            (dot(q, SHADOW_X) / SHADOW_WIDTH + 0.5) * SHADOW_SIZE - 0.5,
            (dot(q, SHADOW_Y) / SHADOW_WIDTH + 0.5) * SHADOW_SIZE - 0.5,
            dot(q, SUN)
        ];
    }

    function shadowTriangle(a, b, c) {
        const x0 = max(0, Math.ceil(min(a[0], b[0], c[0])));
        const x1 = min(SHADOW_SIZE - 1, floor(max(a[0], b[0], c[0])));
        const y0 = max(0, Math.ceil(min(a[1], b[1], c[1])));
        const y1 = min(SHADOW_SIZE - 1, floor(max(a[1], b[1], c[1])));

        if (x0 > x1 || y0 > y1) return;

        const bx = b[0] - a[0];
        const by = b[1] - a[1];
        const cx = c[0] - a[0];
        const cy = c[1] - a[1];
        const det = bx * cy - by * cx;

        if (abs(det) < 1e-8) return;

        const inv = 1 / det;
        const dz1 = b[2] - a[2];
        const dz2 = c[2] - a[2];

        for (let y = y0; y <= y1; y++) {
            const dy = y - a[1];
            let u = ((x0 - a[0]) * cy - dy * cx) * inv;
            let v = (dy * bx - (x0 - a[0]) * by) * inv;

            for (let x = x0; x <= x1; x++) {
                if (u >= -0.0001 && v >= -0.0001 && u + v <= 1.0001) {
                    const i = y * SHADOW_SIZE + x;
                    const depth = a[2] + u * dz1 + v * dz2;
                    if (depth > shadowDepth[i]) shadowDepth[i] = depth;
                }

                u += cy * inv;
                v -= by * inv;
            }
        }
    }

    function surface(columns, rows, sample, baseColor, material, options = {}) {
        const closed = options.closed !== false;
        const stride = columns + 1;
        const start = positions.length / 3;
        const points = [];
        const projected = [];

        for (let j = 0; j <= rows; j++) {
            for (let i = 0; i <= columns; i++) {
                const u = i / columns;
                const v = j / rows;
                const p = sample(u, v);

                points.push(p);
                if (castsShadow) projected.push(projectShadow(p));
            }
        }

        function get(i, j) {
            if (closed) {
                if (i < 0) i += columns;
                if (i > columns) i -= columns;
            } else {
                i = clamp(i, 0, columns);
            }
            return points[clamp(j, 0, rows) * stride + i];
        }

        for (let j = 0; j <= rows; j++) {
            for (let i = 0; i <= columns; i++) {
                const k = j * stride + i;
                const p = points[k];
                const u = i / columns;
                const v = j / rows;

                let du = sub(get(i + 1, j), get(i - 1, j));
                let dv = sub(get(i, j + 1), get(i, j - 1));

                if (dot(du, du) < 1e-14) {
                    const row = j === 0 ? 1 : rows - 1;
                    du = sub(get(i + 1, row), get(i - 1, row));
                }

                let n = options.normal
                    ? options.normal(p, u, v)
                    : unit(cross(du, dv));

                if (options.flip) n = mul(n, -1);

                const color = typeof baseColor === "function"
                    ? baseColor(p, u, v, n)
                    : baseColor;

                const ao = options.ao ? options.ao(p, u, v, n) : 1;
                const detail = options.detail ? options.detail(p, u, v) : v;

                positions.push(p[0], p[1], p[2]);
                normals.push(n[0], n[1], n[2]);
                colors.push(color[0], color[1], color[2], ao);
                surfaceData.push(material, detail);

                if (i < columns && j < rows) {
                    const a = k;
                    const b = k + 1;
                    const c = k + stride;
                    const d = c + 1;

                    if (options.flip) {
                        indices.push(start + a, start + c, start + b);
                        indices.push(start + b, start + c, start + d);
                    } else {
                        indices.push(start + a, start + b, start + c);
                        indices.push(start + b, start + d, start + c);
                    }

                    if (castsShadow) {
                        shadowTriangle(projected[a], projected[b], projected[c]);
                        shadowTriangle(projected[b], projected[d], projected[c]);
                    }
                }
            }
        }
    }

    function ellipsoid(center, radius, color, material = MAT.NORMAL, options = {}) {
        const transform = options.transform || (p => p);
        const roughness = options.roughness || 0;
        const phase = options.phase || 0;

        surface(
            options.columns || 32,
            options.rows || 20,
            (u, v) => {
                const a = u * TAU;
                const b = (v - 0.5) * PI;
                const x = sin(a) * cos(b);
                const y = sin(b);
                const z = cos(a) * cos(b);

                const r = 1 + roughness * (
                    0.48 * sin(5.1 * x + 3.4 * y + phase) * cos(4.8 * z - y) +
                    0.29 * sin(8.3 * z + 6.1 * y + phase) * cos(7.3 * x) +
                    0.23 * cos(11.2 * x - 9.1 * z + phase) * sin(8.3 * y + 2)
                );

                return add(center, transform([
                    x * radius[0] * r,
                    y * radius[1] * r,
                    z * radius[2] * r
                ]));
            },
            color,
            material,
            options
        );
    }

    function sphere(center, r, color, material = MAT.NORMAL, options = {}) {
        ellipsoid(center, [r, r, r], color, material, options);
    }

    function lathe(center, profile, color, material, options = {}) {
        const transform = options.transform || (p => p);
        const segments = options.columns || 48;

        surface(
            segments,
            profile.length - 1,
            (u, v) => {
                const i = Math.round(v * (profile.length - 1));
                const ring = profile[i];
                const a = TAU * u + (options.angle || 0);
                const r = ring[0];

                return add(center, transform([
                    sin(a) * r,
                    ring[1],
                    cos(a) * r * (options.zScale || 1)
                ]));
            },
            color,
            material,
            options
        );
    }

    function tube(path, radii, color, material = MAT.NORMAL, options = {}) {
        const frames = [];
        let previousX = options.axis || null;

        for (let i = 0; i < path.length; i++) {
            const tangent = unit(sub(
                path[min(i + 1, path.length - 1)],
                path[max(0, i - 1)]
            ));

            let x;
            if (previousX) {
                x = sub(previousX, mul(tangent, dot(previousX, tangent)));
                if (dot(x, x) < 1e-7) x = null;
            }

            if (!x) {
                x = cross(tangent, abs(tangent[1]) > 0.92 ? [0, 0, 1] : UP);
            }

            x = unit(x);
            const z = unit(cross(x, tangent));
            frames.push([x, z]);
            previousX = x;
        }

        surface(
            options.columns || 12,
            path.length - 1,
            (u, v) => {
                const i = Math.round(v * (path.length - 1));
                const a = u * TAU;
                const r = typeof radii === "number" ? radii : radii[i];
                const rx = Array.isArray(r) ? r[0] : r;
                const rz = Array.isArray(r) ? r[1] : r;

                return add(path[i], add(
                    mul(frames[i][0], sin(a) * rx),
                    mul(frames[i][1], cos(a) * rz)
                ));
            },
            color,
            material,
            options
        );

        if (options.caps !== false) {
            for (const end of [0, path.length - 1]) {
                const r = typeof radii === "number" ? radii : radii[end];
                const rx = Array.isArray(r) ? r[0] : r;
                const rz = Array.isArray(r) ? r[1] : r;

                if (rx <= 0.00001 || rz <= 0.00001) continue;

                const frame = frames[end];
                const n = unit(sub(path[end], path[end === 0 ? 1 : end - 1]));

                surface(
                    options.columns || 12,
                    1,
                    (u, v) => {
                        const a = u * TAU;
                        return add(path[end], add(
                            mul(frame[0], sin(a) * rx * v),
                            mul(frame[1], cos(a) * rz * v)
                        ));
                    },
                    color,
                    material,
                    { normal: () => n, flip: false }
                );
            }
        }
    }

    function rod(a, b, r, color, material = MAT.NORMAL, columns = 10) {
        tube([a, b], r, color, material, { columns });
    }

    function ring(center, major, minor, color, material, transform = p => p) {
        surface(
            48,
            12,
            (u, v) => {
                const a = u * TAU;
                const b = v * TAU;
                const r = major + minor * cos(b);
                return add(center, transform([r * sin(a), minor * sin(b), r * cos(a)]));
            },
            color,
            material
        );
    }

    function box(center, size, color, material, yaw = 0) {
        const axes = [
            rotateY([size[0] / 2, 0, 0], yaw),
            [0, size[1] / 2, 0],
            rotateY([0, 0, size[2] / 2], yaw)
        ];

        for (let k = 0; k < 3; k++) {
            for (const sign of [-1, 1]) {
                const offset = mul(axes[k], sign);
                const a = axes[(k + 1) % 3];
                const b = axes[(k + 2) % 3];

                surface(
                    1, 1,
                    (u, v) => add(center, add(offset, add(
                        mul(a, (2 * u - 1) * sign),
                        mul(b, 2 * v - 1)
                    ))),
                    color,
                    material,
                    { closed: false, normal: () => unit(offset) }
                );
            }
        }
    }

    // Snowballs and the soft contact shadows between them.
    const balls = [
        { c: [snowmanX, 0.835, 0], r: [1.035, 0.978, 0.985] },
        { c: [snowmanX + 0.012, 2.063, 0.005], r: [0.814, 0.807, 0.797] },
        { c: [snowmanX - 0.015, 3.195, 0.025], r: [0.683, 0.671, 0.668] }
    ];

    function bodyOcclusion(p, own) {
        let ao = 1;
        for (let i = 0; i < balls.length; i++) {
            if (i === own) continue;
            const b = balls[i];
            const q = sub(p, b.c);
            const d = sqrt(
                pow(q[0] / b.r[0], 2) +
                pow(q[1] / b.r[1], 2) +
                pow(q[2] / b.r[2], 2)
            );
            ao *= 1 - 0.27 * Math.exp(-max(0, d - 1) * 8);
        }

        if (own === 0) ao *= 0.72 + 0.28 * clamp(p[1] / 0.38);
        if (own === 1) ao *= 1 - 0.16 * Math.exp(-pow((p[1] - 2.60) / 0.14, 2));
        if (own === 2) ao *= 1 - 0.20 * clamp((p[1] - 3.46) / 0.26);

        return ao;
    }

    const faceAngle = -0.24;
    const head = balls[2].c;
    const facePoint = p => add(head, rotateY(p, faceAngle));

    for (let i = 0; i < balls.length; i++) {
        const ball = balls[i];

        ellipsoid(
            ball.c,
            ball.r,
            p => {
                if (i !== 2) return SNOW;

                const q = rotateY(sub(p, head), -faceAngle);
                const cheek = Math.exp(
                    -pow((abs(q[0]) - 0.385) / 0.145, 2) -
                    pow((q[1] + 0.112) / 0.096, 2)
                ) * clamp(q[2] * 3);

                return lerp3(SNOW, rgb(0xf6a6a0), cheek * 0.64);
            },
            MAT.SNOW,
            {
                columns: 88,
                rows: 56,
                roughness: 0.016,
                phase: i * 3.4,
                ao: p => bodyOcclusion(p, i)
            }
        );
    }

    function faceZ(x, y) {
        return 0.668 * sqrt(max(0, 1 - (x / 0.683) ** 2 - (y / 0.671) ** 2));
    }

    // Irregular polished stones for the eyes and smile.
    function pebble(x, y, radius, depth, color, phase) {
        const z = faceZ(x, y);
        const p = facePoint([x, y, z + depth * 0.26]);
        const normal = unit([x / 0.683, y / 0.671, z / 0.668]);
        const axisX = unit(cross(UP, normal));
        const axisY = cross(normal, axisX);

        const transform = q => rotateY(add(
            mul(axisX, q[0]),
            add(mul(axisY, q[1]), mul(normal, q[2]))
        ), faceAngle);

        ellipsoid(p, [radius, radius * 1.055, depth], color, MAT.METAL, {
            columns: 24,
            rows: 16,
            roughness: 0.095,
            transform,
            phase
        });

        return { p, transform };
    }

    for (const s of [-1, 1]) {
        const eye = pebble(s * 0.238, 0.112 + s * 0.008, 0.084, 0.060, COAL, s + 4);
        sphere(
            add(eye.p, eye.transform([-0.023, 0.030, 0.052])),
            0.014,
            rgb(0xfff4d9),
            MAT.LIGHT,
            { columns: 12, rows: 8 }
        );
    }

    for (let i = -4; i <= 4; i++) {
        const t = i / 4;
        pebble(
            0.323 * t,
            -0.255 + 0.139 * t * t + 0.008 * sin(i * 2.8),
            0.032 + 0.006 * abs(t) + 0.003 * sin(i * 3.1),
            0.026,
            rgb(0x34303a),
            6 + i * 2
        );
    }

    // A slightly crooked carrot with a ridged, tapered surface.
    const carrotBase = facePoint([0, -0.022, 0.614]);
    const carrotAxis = unit(rotateY([-0.27, 0.095, 1], faceAngle));
    const carrotX = unit(cross(UP, carrotAxis));
    const carrotY = cross(carrotAxis, carrotX);

    function carrotPoint(t, a, extra = 0) {
        const r = (
            0.119 * pow(max(0, 1 - t), 0.79) *
            (1 + 0.035 * sin(a * 5 + 3 * t) + 0.028 * sin(36 * t + sin(a * 3))) +
            0.004
        ) + extra;

        const c = add(carrotBase, add(
            mul(carrotAxis, t * 0.535),
            mul(carrotY, 0.024 * sin(t * PI) - 0.017 * t * t)
        ));

        return add(c, add(mul(carrotX, r * sin(a)), mul(carrotY, r * cos(a))));
    }

    surface(
        40, 38,
        (u, v) => carrotPoint(v, u * TAU),
        (p, u, v) => lerp3(rgb(0xe65a19), rgb(0xffa531), v * 0.85),
        MAT.NORMAL,
        { flip: true }
    );

    sphere(carrotPoint(1, 0), 0.005, rgb(0xfca335), MAT.NORMAL, {
        columns: 8, rows: 6
    });

    for (let i = 0; i < 8; i++) {
        const t = 0.12 + i * 0.095;
        const a = range(-1.5, 2.8);
        const path = [];

        for (let j = 0; j <= 8; j++) {
            path.push(carrotPoint(t + 0.006 * sin(j * 0.6), a + j * 0.13, 0.0007));
        }

        tube(path, [0, 0.002, 0.003, 0.003, 0.003, 0.003, 0.002, 0.001, 0],
            rgb(0xbf4817), MAT.NORMAL, { columns: 5, caps: false });
    }

    // The top hat has a curved brim, satin band, piping and holly.
    const hatCenter = add(head, [0.012, 0.521, 0.005]);
    const hatRotation = p => rotateY(rotateZ(rotateX(p, -0.059), 0.115), faceAngle);
    const hatPoint = p => add(hatCenter, hatRotation(p));

    lathe(hatCenter, [
        [0, -0.046], [0.70, -0.046], [0.827, -0.041],
        [0.882, -0.028], [0.904, -0.007], [0.905, 0.020],
        [0.890, 0.040], [0.856, 0.051], [0.72, 0.048],
        [0.58, 0.036], [0, 0.036]
    ], HAT, MAT.NORMAL, { transform: hatRotation, columns: 80 });

    lathe(hatCenter, [
        [0.555, 0.029], [0.585, 0.045], [0.592, 0.082],
        [0.580, 0.275], [0.575, 0.50], [0.593, 0.755],
        [0.608, 0.827], [0.603, 0.851], [0.585, 0.870],
        [0.540, 0.878], [0, 0.880]
    ], (p, u, v) => {
        const sheen = 0.025 * pow(0.5 + 0.5 * cos(u * TAU * 2 - 0.8), 4);
        return add(HAT, [sheen, sheen, sheen * 1.25]);
    }, MAT.NORMAL, { transform: hatRotation, columns: 80 });

    lathe(hatCenter, [
        [0.586, 0.064], [0.602, 0.072], [0.604, 0.092],
        [0.595, 0.239], [0.588, 0.250], [0.579, 0.251]
    ], DARK_RED, MAT.WOOL, { transform: hatRotation, columns: 72 });

    for (const y of [0.083, 0.233]) {
        ring(hatPoint([0, y, 0]), y < 0.1 ? 0.602 : 0.595, 0.0075,
            rgb(0xe3ae67), MAT.METAL, hatRotation);
    }

    // A dusting of snow rests on the crown and one side of the brim.
    surface(
        72, 12,
        (u, v) => {
            const a = u * TAU;
            const r = (1 - v) * (0.56 + 0.017 * sin(5 * a) + 0.012 * cos(9 * a));
            const y = 0.873 + 0.040 * sqrt(max(0, 1 - (1 - v) ** 2))
                + 0.006 * sin(a * 4) * (1 - v);

            return hatPoint([sin(a) * r, y, cos(a) * r]);
        },
        SNOW,
        MAT.SNOW
    );

    for (let i = 0; i < 9; i++) {
        const a = -1.65 + i * 0.16;
        const r = range(0.67, 0.785);
        ellipsoid(
            hatPoint([r * sin(a), 0.050, r * cos(a)]),
            [range(0.073, 0.115), range(0.015, 0.032), range(0.065, 0.105)],
            SNOW,
            MAT.SNOW,
            { columns: 16, rows: 8, transform: hatRotation, roughness: 0.045 }
        );
    }

    function hollyLeaf(origin, direction, width) {
        const d = unit(direction);
        const side = unit(cross(d, [0, 0, 1]));

        surface(
            12, 20,
            (u, v) => {
                const w = (2 * u - 1) * width * pow(sin(PI * v), 0.65) *
                    (0.86 + 0.14 * cos(v * 8 * PI));
                const p = add(origin, add(mul(direction, v), mul(side, w)));
                p[2] += 0.042 * sin(v * PI) - 0.018 * abs(2 * u - 1);
                return hatPoint(p);
            },
            (p, u, v) => lerp3(rgb(0x124535), rgb(0x397e51), 0.5 + 0.4 * v),
            MAT.PINE,
            { closed: false, flip: true }
        );

        const vein = [];
        for (let i = 0; i <= 8; i++) {
            const t = i / 8;
            const p = add(origin, mul(direction, t));
            p[2] += 0.045 * sin(t * PI) + 0.004;
            vein.push(hatPoint(p));
        }
        tube(vein, 0.005, rgb(0x7fa35d), MAT.NORMAL, { columns: 5 });
    }

    const holly = [0.345, 0.145, 0.506];

    hollyLeaf(holly, [0.225, 0.167, -0.103], 0.086);
    hollyLeaf(holly, [-0.016, 0.264, 0.012], 0.078);
    hollyLeaf(holly, [0.267, -0.015, -0.123], 0.071);

    for (const p of [[0.330, 0.152, 0.531], [0.405, 0.155, 0.475], [0.365, 0.222, 0.506]]) {
        sphere(hatPoint(p), 0.054, rgb(0xdf2031), MAT.METAL, { columns: 20, rows: 12 });
    }

    // The scarf wraps fully around the neck; both tails follow the torso.
    const scarfPoint = p => add([snowmanX, 0, 0], rotateY(p, faceAngle));

    surface(
        112, 36,
        (u, v) => {
            const a = TAU * u;
            const b = TAU * v;
            const edge = Math.sign(sin(b)) * pow(abs(sin(b)), 0.68);
            const out = Math.sign(cos(b)) * pow(abs(cos(b)), 0.72);

            const y = 2.711 + 0.155 * edge + 0.040 * sin(a + 0.48) +
                0.017 * sin(3 * a + b * 0.3);

            const r = 0.609 + 0.106 * out - 0.033 * edge +
                0.012 * sin(3 * a + 0.4) + 0.004 * cos(66 * a);

            return scarfPoint([r * sin(a), y, r * cos(a)]);
        },
        (p, u, v) => {
            const light = 0.5 + 0.5 * sin(TAU * v);
            return lerp3(rgb(0xb51b35), rgb(0xe63143), light * 0.83);
        },
        MAT.WOOL,
        { ao: (p, u, v) => 0.88 + 0.12 * cos(v * TAU) }
    );

    for (const s of [-1, 1]) {
        const path = [];

        for (let i = 0; i <= 100; i++) {
            const a = TAU * i / 100;
            const y = 2.711 + s * 0.109 + 0.040 * sin(a + 0.48) + 0.017 * sin(3 * a);
            const r = 0.690 - 0.023 * s + 0.012 * sin(3 * a + 0.4);
            path.push(scarfPoint([r * sin(a), y, r * cos(a)]));
        }

        tube(path, 0.009, rgb(0xf36b64), MAT.WOOL, { columns: 6, caps: false });
    }

    function scarfTail(x0, length, width, lean, phase) {
        const path = [];
        const radii = [];
        const count = 42;

        for (let i = 0; i <= count; i++) {
            const t = i / count;
            const y = 2.736 - length * t;
            const x = x0 + lean * t + 0.034 * sin(t * PI + phase);

            const torso = 0.80 * sqrt(max(0, 1 -
                ((y - 2.063) / 0.807) ** 2 - (x / 0.814) ** 2));

            const base = 0.985 * sqrt(max(0, 1 -
                ((y - 0.835) / 0.978) ** 2 - (x / 1.035) ** 2));

            const z = max(torso, base, 0.625 - 0.10 * t) +
                0.096 + 0.037 * sin(t * PI * 1.3 + phase) +
                0.065 * t * t;

            path.push(scarfPoint([x, y, z]));
            radii.push([width * (1 + 0.05 * sin(t * 6 + phase)), 0.046]);
        }

        tube(
            path,
            radii,
            (p, u, v) => {
                if ((v > 0.783 && v < 0.84) || (v > 0.881 && v < 0.918)) {
                    return rgb(0xffd9a1);
                }
                return lerp3(RED, rgb(0xe93545), 0.45 + 0.35 * cos(u * TAU * 2));
            },
            MAT.WOOL,
            {
                axis: rotateY([1, 0, 0], faceAngle),
                columns: 28,
                detail: (p, u, v) => v,
                caps: false
            }
        );

        const end = path[path.length - 1];
        const xAxis = rotateY([1, 0, 0], faceAngle);

        for (let i = -4; i <= 4; i++) {
            const p = add(end, mul(xAxis, i * width / 4.5));
            const l = range(0.082, 0.129);

            tube([
                p,
                add(p, [0.009 * sin(i), -l * 0.55, 0.010]),
                add(p, [0.015 * sin(i * 2.1), -l, 0.019])
            ], [0.016, 0.014, 0.009], i % 3 ? RED : rgb(0xe94b53),
            MAT.WOOL, { columns: 7 });
        }
    }

    scarfTail(-0.376, 1.034, 0.130, -0.124, 0.1);
    scarfTail(-0.151, 0.768, 0.112, 0.043, 0.7);

    ellipsoid(scarfPoint([-0.31, 2.679, 0.641]), [0.211, 0.163, 0.119],
        rgb(0xd92c40), MAT.WOOL, {
            columns: 36,
            rows: 22,
            transform: p => rotateY(rotateZ(p, -0.25), faceAngle),
            roughness: 0.036
        });

    // Wooden buttons with raised rims, inset holes and golden thread.
    function button(ballIndex, y, angle, radius) {
        const b = balls[ballIndex];
        const h = (y - b.c[1]) / b.r[1];
        const rr = sqrt(max(0, 1 - h * h));
        const normal = unit([sin(angle) * rr, h, cos(angle) * rr]);
        const x = unit(cross(UP, normal));
        const z = cross(x, normal);

        const center = add(b.c, [
            b.r[0] * normal[0],
            b.r[1] * normal[1],
            b.r[2] * normal[2]
        ]);

        const transform = p => add(mul(x, p[0]), add(mul(normal, p[1]), mul(z, p[2])));
        const point = p => add(center, transform(p));

        lathe(center, [
            [0, -0.020], [radius * 0.83, -0.020],
            [radius, -0.005], [radius, 0.023],
            [radius * 0.91, 0.039], [radius * 0.76, 0.042],
            [radius * 0.67, 0.028], [0, 0.026]
        ], rgb(0x49302a), MAT.NORMAL, { columns: 32, transform });

        ring(point([0, 0.035, 0]), radius * 0.84, 0.0065,
            rgb(0x9a6641), MAT.NORMAL, transform);

        for (const s of [-1, 1]) {
            ellipsoid(point([s * radius * 0.29, 0.027, 0]),
                [0.017, 0.007, 0.017], rgb(0x231d22), MAT.NORMAL,
                { columns: 12, rows: 8, transform });
        }

        tube([
            point([-radius * 0.29, 0.031, 0]),
            point([0, 0.046, 0.002]),
            point([radius * 0.29, 0.031, 0])
        ], 0.007, rgb(0xd4a16a), MAT.WOOL, { columns: 7 });
    }

    button(1, 2.296, faceAngle + 0.16, 0.094);
    button(1, 1.916, faceAngle + 0.13, 0.101);
    button(0, 1.409, faceAngle + 0.08, 0.105);
    button(0, 0.982, faceAngle + 0.06, 0.109);

    // Branches are continuous tapered tubes, with smaller forked twigs.
    function branch(points, radii, color = WOOD) {
        const path = points.map(p => add([snowmanX, 0, 0], p));

        tube(path, radii, (p, u, v) => {
            const f = 0.91 + 0.075 * sin(u * TAU * 5 + v * 4) + 0.035 * cos(u * TAU * 9);
            return mul(color, f);
        }, MAT.WOOD, { columns: 13 });

        for (let i = 1; i < path.length - 1; i++) {
            sphere(path[i], radii[i] * 1.025, color, MAT.WOOD, {
                columns: 12, rows: 8, roughness: 0.06
            });
        }

        const end = path[path.length - 1];
        sphere(end, radii[radii.length - 1] * 0.98, rgb(0xa67749),
            MAT.WOOD, { columns: 10, rows: 7 });
    }

    branch([
        [-0.57, 2.136, 0.015], [-0.86, 2.185, 0.015],
        [-1.066, 2.354, 0.041], [-1.304, 2.397, 0.055],
        [-1.535, 2.562, 0.038], [-1.716, 2.691, 0.002]
    ], [0.085, 0.072, 0.061, 0.050, 0.038, 0.019]);

    branch([
        [-1.288, 2.392, 0.055], [-1.341, 2.622, 0.068],
        [-1.322, 2.795, 0.086], [-1.391, 2.915, 0.066]
    ], [0.047, 0.034, 0.024, 0.012]);

    branch([
        [-1.528, 2.555, 0.038], [-1.705, 2.539, 0.072],
        [-1.847, 2.574, 0.094]
    ], [0.034, 0.022, 0.011]);

    branch([
        [-1.343, 2.627, 0.067], [-1.487, 2.747, 0.065],
        [-1.518, 2.827, 0.051]
    ], [0.025, 0.017, 0.009]);

    branch([
        [0.578, 2.135, 0.008], [0.856, 2.177, 0.017],
        [1.068, 2.294, 0.004], [1.274, 2.535, -0.026],
        [1.520, 2.668, -0.035], [1.701, 2.819, -0.022]
    ], [0.084, 0.073, 0.061, 0.051, 0.038, 0.019]);

    branch([
        [1.271, 2.524, -0.026], [1.264, 2.727, -0.043],
        [1.340, 2.911, -0.068], [1.326, 3.017, -0.077]
    ], [0.044, 0.033, 0.021, 0.011]);

    branch([
        [1.511, 2.665, -0.036], [1.708, 2.638, -0.018],
        [1.880, 2.702, 0.001]
    ], [0.034, 0.022, 0.011]);

    branch([
        [1.697, 2.816, -0.022], [1.746, 2.963, -0.040]
    ], [0.020, 0.009]);

    branch([
        [1.266, 2.733, -0.043], [1.151, 2.829, -0.061],
        [1.105, 2.932, -0.035]
    ], [0.025, 0.016, 0.009]);

    for (const p of [
        [-1.180, 2.424, 0.048], [-1.573, 2.626, 0.021],
        [1.406, 2.660, -0.033], [0.958, 2.292, 0.013]
    ]) {
        ellipsoid(add([snowmanX, 0, 0], p), [0.112, 0.031, 0.043],
            SNOW, MAT.SNOW, {
                columns: 18, rows: 10,
                transform: q => rotateZ(q, p[0] > 0 ? 0.46 : 0.36),
                roughness: 0.08
            });
    }

    // Snow-laden fir. Each tier has a scalloped underside and a rolled snow lip.
    const treeBase = groundHeight(treeX, treeZ);
    const treePoint = p => add([treeX, treeBase, treeZ], p);
    const treeLights = [];

    lathe(treePoint([0, 0, 0]), [
        [0.175, -0.05], [0.147, 0.25], [0.112, 1.25],
        [0.079, 2.50], [0.024, 3.95]
    ], rgb(0x593c32), MAT.WOOD, { columns: 18 });

    const tiers = [
        [0.42, 1.52, 1.132, 13, 0.19],
        [0.95, 1.47, 1.013, 12, 1.06],
        [1.47, 1.39, 0.889, 11, 0.52],
        [1.96, 1.29, 0.749, 10, 1.28],
        [2.43, 1.16, 0.618, 9, 0.34],
        [2.86, 1.03, 0.488, 8, 1.13],
        [3.24, 0.91, 0.357, 7, 0.67]
    ];

    function tierPoint(tier, a, t, snow, lip = 0) {
        const [base, height, radius, lobes, phase] = tier;
        const lobe = 0.5 + 0.5 * cos(a * lobes + phase);
        const secondary = sin(a * 3 + phase * 4) * 0.045 +
            cos(a * 5 - phase) * 0.028;

        const skirt = pow(max(0, 1 - t), 1.45);
        const wave = (0.094 * lobe + secondary) * skirt;

        let r = radius * (
            0.027 + 0.947 * pow(max(0, 1 - t), 1.36) +
            wave
        );

        let y = base + height * t -
            radius * (0.128 * lobe + 0.027 * sin(a * 5 + phase)) * skirt;

        if (snow) {
            r += 0.043 * (1 - t) + lip * radius;
            y += 0.122 * (1 - t * 0.42) + 0.013 * sin(a * 6 + phase) * skirt;
        }

        const drift = 0.031 * sin((base + height * t) * 2.6);
        return treePoint([r * sin(a) + drift, y, r * cos(a)]);
    }

    for (let k = 0; k < tiers.length; k++) {
        const tier = tiers[k];
        const [base, height, radius, lobes, phase] = tier;
        const segments = lobes * 9;

        surface(
            segments, 17,
            (u, v) => tierPoint(tier, u * TAU, v, false),
            (p, u, v) => {
                const f = 0.75 + 0.15 * sin(u * TAU * lobes + phase) +
                    0.10 * cos(u * TAU * 3 + phase);
                return lerp3(rgb(0x0b393c), PINE, clamp(f + v * 0.18));
            },
            MAT.PINE,
            { ao: (p, u, v) => 0.75 + 0.25 * (1 - v) }
        );

        surface(
            segments, 4,
            (u, v) => {
                const p = tierPoint(tier, u * TAU, 0, false);
                const center = treePoint([0, base + 0.20, 0]);
                return lerp3(center, p, v);
            },
            rgb(0x103b3c),
            MAT.PINE,
            { ao: (p, u, v) => 0.55 + v * 0.35 }
        );

        surface(
            segments, 22,
            (u, v) => {
                const a = TAU * u;
                if (v < 0.14) {
                    const t = v / 0.14;
                    const p = tierPoint(tier, a, 0, true, -0.049 + 0.068 * sin(t * PI * 0.65));
                    p[1] -= 0.058 * cos(t * PI * 0.5);
                    return p;
                }
                const t = (v - 0.14) / 0.86;
                return tierPoint(tier, a, t, true, 0.011 * (1 - t));
            },
            (p, u, v) => lerp3(ICE, SNOW, 0.64 + 0.33 * v),
            MAT.SNOW,
            {
                ao: (p, u, v) => 0.86 + 0.14 * sin(min(1, v * 3) * PI / 2)
            }
        );

        for (let j = 0; j < lobes; j++) {
            const a = (TAU * j - phase) / lobes;
            const p = tierPoint(tier, a, 0.021, true);
            const w = radius * range(0.105, 0.156);

            ellipsoid(add(p, [0, 0.012, 0]), [w, w * 0.47, w * 0.85],
                SNOW, MAT.SNOW, {
                    columns: 16,
                    rows: 10,
                    roughness: 0.083,
                    phase: j,
                    transform: q => rotateY(rotateX(q, -0.22), a)
                });

            if (k < 6 && (j + k) % 2 === 0) {
                const light = tierPoint(tier, a + 0.07, 0.015, false);
                light[0] += 0.044 * sin(a);
                light[2] += 0.044 * cos(a);
                light[1] += 0.012;

                treeLights.push(light);

                sphere(light, 0.027 + random() * 0.008, rgb(0xffc472), MAT.LIGHT, {
                    columns: 12, rows: 8
                });
            }
        }
    }

    ellipsoid(treePoint([0, 4.155, 0]), [0.066, 0.122, 0.066],
        SNOW, MAT.SNOW, { columns: 20, rows: 12, roughness: 0.06 });

    // A brass lantern with four luminous panes and a curved carrying handle.
    const lanternAngle = -0.34;
    const lanternPoint = p => add([lanternX, lanternY, lanternZ], rotateY(p, lanternAngle));

    function lanternBox(p, size, color, material = MAT.METAL) {
        box(lanternPoint(p), size, color, material, lanternAngle);
    }

    function lanternRod(a, b, r, color = BRONZE) {
        rod(lanternPoint(a), lanternPoint(b), r, color, MAT.METAL, 10);
    }

    lanternBox([0, 0.063, 0], [0.625, 0.115, 0.625], BRONZE);
    lanternBox([0, 0.131, 0], [0.558, 0.050, 0.558], GOLD);
    lanternBox([0, 0.163, 0], [0.515, 0.034, 0.515], rgb(0x392f2a));
    lanternBox([0, 0.477, 0], [0.431, 0.604, 0.431], rgb(0xffb54e), MAT.GLASS);

    for (const x of [-1, 1]) {
        for (const z of [-1, 1]) {
            lanternRod([x * 0.242, 0.158, z * 0.242],
                [x * 0.242, 0.809, z * 0.242], 0.031);

            for (const y of [0.205, 0.754]) {
                sphere(lanternPoint([x * 0.242, y, z * 0.242]),
                    0.036, GOLD, MAT.METAL, { columns: 12, rows: 8 });
            }
        }
    }

    for (let i = 0; i < 4; i++) {
        const sidePoint = p => lanternPoint(rotateY(p, i * PI / 2));

        for (const s of [-1, 1]) {
            rod(sidePoint([s * 0.216, 0.188, 0.228]),
                sidePoint([-s * 0.216, 0.772, 0.228]),
                0.010, rgb(0x795335), MAT.METAL, 8);
        }

        sphere(sidePoint([0, 0.480, 0.231]), 0.024,
            rgb(0xb88143), MAT.METAL, { columns: 12, rows: 8 });
    }

    lanternBox([0, 0.804, 0], [0.561, 0.066, 0.561], BRONZE);
    lanternBox([0, 0.845, 0], [0.623, 0.038, 0.623], GOLD);

    function lanternRoof(y0, y1, r0, r1, color, material) {
        for (let k = 0; k < 4; k++) {
            const a = k * PI / 2;
            surface(
                8, 5,
                (u, v) => {
                    const r = mix(r0, r1, v);
                    return lanternPoint(rotateY([(2 * u - 1) * r, mix(y0, y1, v), r], a));
                },
                color,
                material,
                { closed: false }
            );
        }
    }

    lanternRoof(0.863, 1.036, 0.31, 0.112, rgb(0x433b35), MAT.METAL);
    lanternRoof(0.894, 1.059, 0.299, 0.108, SNOW, MAT.SNOW);
    lanternBox([0, 1.052, 0], [0.237, 0.044, 0.237], BRONZE);

    lathe(lanternPoint([0, 1.063, 0]), [
        [0.091, 0], [0.093, 0.033], [0.070, 0.054],
        [0.067, 0.095], [0.082, 0.111], [0.072, 0.132], [0, 0.139]
    ], GOLD, MAT.METAL, { columns: 24 });

    const handle = [];
    for (let i = 0; i <= 28; i++) {
        const a = PI * i / 28;
        handle.push(lanternPoint([
            -0.268 * cos(a),
            0.822 + 0.612 * sin(a),
            0
        ]));
    }
    tube(handle, 0.018, BRONZE, MAT.METAL, { columns: 10 });

    for (const s of [-1, 1]) {
        sphere(lanternPoint([s * 0.27, 0.827, 0]), 0.045, GOLD,
            MAT.METAL, { columns: 14, rows: 10 });
    }

    // Small snow banks and scattered clumps anchor the objects to the ground.
    function snowClump(x, z, rx, ry, rz) {
        ellipsoid([x, groundHeight(x, z) - 0.013, z],
            [rx, ry, rz], SNOW, MAT.SNOW, {
                columns: 20, rows: 12,
                roughness: 0.10,
                phase: range(0, 20),
                ao: (p, u, v) => 0.79 + 0.21 * clamp(v * 1.4)
            });
    }

    for (let i = 0; i < 22; i++) {
        const a = i * TAU / 22 + range(-0.10, 0.10);
        const r = range(0.75, 0.98);
        const size = range(0.105, 0.238);

        snowClump(
            snowmanX + sin(a) * r,
            cos(a) * r,
            size, size * range(0.32, 0.61), size * range(0.75, 1.3)
        );
    }

    for (let i = 0; i < 14; i++) {
        const a = TAU * i / 14;
        const r = range(0.42, 0.93);
        const size = range(0.17, 0.34);

        snowClump(treeX + sin(a) * r, treeZ + cos(a) * r,
            size, size * 0.52, size * 1.1);
    }

    for (let i = 0; i < 9; i++) {
        const a = TAU * i / 9 + 0.18;
        const r = range(0.30, 0.40);
        const size = range(0.071, 0.153);

        snowClump(lanternX + sin(a) * r, lanternZ + cos(a) * r,
            size, size * 0.51, size);
    }

    for (let i = 0; i < 54; i++) {
        const a = random() * TAU;
        const r = range(1.6, 5.7);
        const x = sin(a) * r;
        const z = cos(a) * r;
        const size = range(0.027, 0.105);

        snowClump(x, z, size, size * 0.47, size * 0.86);
    }

    // A few dry grass blades emerge through the snow.
    for (const [x, z] of [
        [-1.36, 0.82], [1.28, 1.53], [2.38, 0.09],
        [-2.59, 0.04], [0.91, -1.81], [-1.51, -1.92]
    ]) {
        const y = groundHeight(x, z);
        for (let i = 0; i < 6; i++) {
            const a = random() * TAU;
            const h = range(0.085, 0.215);
            const dx = sin(a) * range(0.04, 0.113);
            const dz = cos(a) * range(0.04, 0.113);

            tube([
                [x + dx * 0.2, y - 0.02, z + dz * 0.2],
                [x + dx * 0.6, y + h * 0.64, z + dz * 0.6],
                [x + dx, y + h, z + dz]
            ], [0.009, 0.006, 0.001], rgb(0x99794e), MAT.WOOD,
            { columns: 5, caps: false });
        }
    }

    castsShadow = false;

    // Snow field with denser tessellation near the main subject.
    surface(
        176, 176,
        (u, v) => {
            const a = 2 * u - 1;
            const b = 1 - 2 * v;
            const x = a * (6 + 36 * a * a);
            const z = b * (6 + 36 * b * b);
            return [x, groundHeight(x, z), z];
        },
        SNOW,
        MAT.GROUND,
        { closed: false }
    );

    // Distant, softly colored fir silhouettes surround the scene.
    function distantFir(x, z, h, width, tint) {
        const y = groundHeight(x, z) - 0.12;
        const phase = random() * TAU;

        lathe([x, y, z], [
            [0.045 * h, 0], [0.032 * h, h * 0.40]
        ], rgb(0x344961), MAT.NORMAL, { columns: 7 });

        for (let k = 0; k < 4; k++) {
            const base = 0.12 + k * 0.184;
            const radius = width * (1 - k * 0.183);
            const length = h * (0.438 - k * 0.024);

            surface(
                13, 5,
                (u, v) => {
                    const a = TAU * u;
                    const r = radius * (1 - v) ** 1.25 *
                        (1 + 0.11 * sin(5 * a + phase + k));
                    return [
                        x + r * sin(a),
                        y + h * base + v * length -
                            0.055 * h * (1 - v) * (0.5 + 0.5 * cos(5 * a + phase)),
                        z + r * cos(a)
                    ];
                },
                (p, u, v) => lerp3(tint, rgb(0xbcd3e7), v > 0.23 ? 0.55 : 0.13),
                MAT.PINE
            );
        }
    }

    for (let layer = 0; layer < 3; layer++) {
        const count = 40 + layer * 19;

        for (let i = 0; i < count; i++) {
            const a = TAU * (i + random() * 0.7) / count;
            const r = range(10.5 + layer * 5.3, 14.3 + layer * 6.1);
            const h = range(1.6, 4.5) * (1 + layer * 0.14);

            distantFir(
                sin(a) * r,
                cos(a) * r,
                h,
                h * range(0.18, 0.285),
                lerp3(rgb(0x285363), rgb(0x526c86), random())
            );
        }
    }

    // Large inverted sphere for the procedural twilight sky.
    ellipsoid([0, 0, 0], [85, 85, 85], [1, 1, 1], MAT.SKY, {
        columns: 72,
        rows: 40,
        flip: true
    });

    // Static orthographic depth atlas, generated entirely from the triangles.
    const shadowTexture = new pc.Texture(device, {
        name: "Winter shadows",
        width: SHADOW_SIZE,
        height: SHADOW_SIZE,
        format: pc.PIXELFORMAT_RGBA8,
        mipmaps: false,
        minFilter: pc.FILTER_NEAREST,
        magFilter: pc.FILTER_NEAREST,
        addressU: pc.ADDRESS_CLAMP_TO_EDGE,
        addressV: pc.ADDRESS_CLAMP_TO_EDGE
    });

    const pixels = shadowTexture.lock();

    for (let i = 0; i < shadowDepth.length; i++) {
        const d = Math.round(clamp((shadowDepth[i] + 12) / 24) * 65535);

        pixels[i * 4] = d >> 8;
        pixels[i * 4 + 1] = d & 255;
        pixels[i * 4 + 2] = 0;
        pixels[i * 4 + 3] = 255;
    }

    shadowTexture.unlock();

    const vertexGLSL = `
        attribute vec3 aPosition;
        attribute vec3 aNormal;
        attribute vec4 aColor;
        attribute vec2 aSurface;

        uniform mat4 matrix_model;
        uniform mat4 matrix_viewProjection;

        varying vec3 vWorld;
        varying vec3 vNormal;
        varying vec4 vColor;
        varying vec2 vSurface;

        void main(void) {
            vec4 world = matrix_model * vec4(aPosition, 1.0);
            vWorld = world.xyz;
            vNormal = mat3(matrix_model) * aNormal;
            vColor = aColor;
            vSurface = aSurface;
            gl_Position = matrix_viewProjection * world;
        }
    `;

    const fragmentGLSL = `
        precision highp float;

        varying vec3 vWorld;
        varying vec3 vNormal;
        varying vec4 vColor;
        varying vec2 vSurface;

        uniform vec3 uEye;
        uniform vec3 uSun;
        uniform vec3 uLamp;
        uniform vec3 uShadowX;
        uniform vec3 uShadowY;
        uniform vec3 uShadowCenter;
        uniform sampler2D uShadowMap;
        uniform float uTime;

        const float PI = 3.14159265359;

        float sat(float x) {
            return clamp(x, 0.0, 1.0);
        }

        float hash31(vec3 p) {
            p = fract(p * 0.1031);
            p += dot(p, p.yzx + 33.33);
            return fract((p.x + p.y) * p.z);
        }

        float hash21(vec2 p) {
            vec3 p3 = fract(vec3(p.xyx) * .1031);
            p3 += dot(p3, p3.yzx + 33.33);
            return fract((p3.x + p3.y) * p3.z);
        }

        float noise3(vec3 p) {
            vec3 i = floor(p);
            vec3 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);

            float a = mix(hash31(i), hash31(i + vec3(1,0,0)), f.x);
            float b = mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x);
            float c = mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x);
            float d = mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x);

            return mix(mix(a,b,f.y), mix(c,d,f.y), f.z);
        }

        vec3 skyColor(vec3 dir) {
            float h = sat(dir.y * 1.65 + 0.075);
            float sunset = pow(sat(dot(dir, normalize(vec3(-0.8, 0.11, -0.62)))), 5.0);

            vec3 horizon = mix(vec3(0.66, 0.755, 0.855),
                               vec3(1.0, 0.735, 0.59), sunset * 0.83);

            vec3 middle = vec3(0.275, 0.445, 0.671);
            vec3 zenith = vec3(0.065, 0.119, 0.266);

            vec3 col = mix(horizon, middle, smoothstep(0.0, 0.51, h));
            col = mix(col, zenith, smoothstep(0.25, 1.0, h));

            float haze = noise3(dir * 5.0 + vec3(12.2, 1.2, 4.3));
            haze += 0.5 * noise3(dir * 11.0 + 3.4);
            col += vec3(0.082, 0.077, 0.092) *
                (haze - 0.72) * (1.0 - smoothstep(0.25, 0.85, h));

            vec2 uv = vec2(atan(dir.x, dir.z), asin(clamp(dir.y, -1.0, 1.0))) * 78.0;
            vec2 id = floor(uv);
            float star = hash21(id);
            vec2 center = vec2(hash21(id + 4.21), hash21(id + 8.34));
            float dist = length(fract(uv) - center);

            float sparkle = (1.0 - smoothstep(0.006, 0.072, dist)) *
                step(0.966, star) * smoothstep(0.13, 0.54, h);

            col += vec3(0.94, 0.95, 1.0) * sparkle *
                (0.58 + 0.23 * sin(uTime * 1.3 + star * 395.0));

            return col;
        }

        float shadowAt(vec3 p, vec3 n) {
            vec3 q = p - uShadowCenter;
            vec2 uv = vec2(dot(q, uShadowX), dot(q, uShadowY)) / ${SHADOW_WIDTH.toFixed(1)} + 0.5;

            if (min(uv.x, uv.y) < 0.005 || max(uv.x, uv.y) > 0.995) {
                return 1.0;
            }

            float depth = dot(q, uSun);
            float bias = 0.009 + 0.016 * (1.0 - max(dot(n, uSun), 0.0));
            float visible = 0.0;

            float angle = hash31(floor(p * 95.0)) * 6.283185;
            vec2 axis = vec2(cos(angle), sin(angle));
            mat2 rotate = mat2(axis.x, axis.y, -axis.y, axis.x);

            for (int i = 0; i < 16; i++) {
                float fi = float(i) + 0.5;
                float a = fi * 2.399963;
                vec2 disk = vec2(cos(a), sin(a)) * sqrt(fi / 16.0);

                vec2 offset = rotate * disk * (2.65 / ${SHADOW_SIZE.toFixed(1)});
                vec2 packed = texture2D(uShadowMap, uv + offset).rg;
                float stored = dot(packed, vec2(65280.0, 255.0)) / 65535.0 * 24.0 - 12.0;

                visible += smoothstep(stored - bias - 0.009, stored - bias + 0.005, depth);
            }

            return visible / 16.0;
        }

        float groundAO(vec3 p) {
            vec2 q = p.xz - vec2(${snowmanX.toFixed(3)}, 0.0);
            float d = length(q / vec2(1.04, 0.99));
            float a = 1.0 - 0.39 * exp(-d * d * 1.65);
            a *= 1.0 - 0.22 * exp(-pow(max(0.0, d - 0.45) * 3.6, 2.0));

            q = p.xz - vec2(${treeX.toFixed(3)}, ${treeZ.toFixed(3)});
            a *= 1.0 - 0.35 * exp(-dot(q, q) * 0.89);

            q = p.xz - uLamp.xz;
            a *= 1.0 - 0.45 * exp(-dot(q, q) * 7.6);

            return a;
        }

        void main(void) {
            vec3 p = vWorld;
            vec3 V = normalize(uEye - p);
            int material = int(floor(vSurface.x + 0.5));

            if (material == 9) {
                gl_FragColor = vec4(skyColor(-V), 1.0);
                return;
            }

            vec3 N = normalize(vNormal);
            vec3 base = vColor.rgb;
            float ao = vColor.a;

            vec3 lampDelta = uLamp - p;
            float lampDistance = max(length(lampDelta), 0.001);
            vec3 lampDir = lampDelta / lampDistance;
            float flicker = 0.985 + 0.012 * sin(uTime * 4.1) + 0.007 * sin(uTime * 7.7);

            bool snow = material == 1 || material == 8;
            bool ground = material == 8;
            bool metal = material == 2;
            bool wool = material == 5;

            if (ground) {
                ao *= groundAO(p);
            }

            if (snow) {
                float grain = noise3(p * 63.0);
                float fine = noise3(p * 137.0);
                float distanceFade = 1.0 - smoothstep(8.0, 23.0, length(uEye - p));

                base *= 1.0 + ((grain - 0.5) * 0.047 + (fine - 0.5) * 0.024) * distanceFade;

                vec3 perturb = vec3(
                    grain - 0.5,
                    fine - 0.5,
                    noise3(p * 75.0 + 17.0) - 0.5
                );

                N = normalize(N + perturb * (ground ? 0.053 : 0.038) * distanceFade);

                if (ground) {
                    float drift = noise3(p * vec3(0.7, 1.4, 1.4));
                    base *= 0.972 + drift * 0.042;
                }
            }

            if (wool) {
                float weave = sin(p.y * 278.0 + sin(p.x * 83.0) * 1.7) *
                              sin((p.x + p.z) * 240.0);
                float thread = noise3(p * 185.0);
                base *= 0.965 + 0.026 * weave + 0.067 * thread;
            }

            if (material == 6) {
                float bark = noise3(p * vec3(49.0, 17.0, 49.0));
                base *= 0.82 + 0.33 * bark;
            }

            if (material == 7) {
                base *= 0.90 + 0.15 * noise3(p * 26.0);
            }

            float nl = dot(N, uSun);
            float diffuse = max(0.0, nl);
            float sky = N.y * 0.5 + 0.5;
            float shadow = 1.0;

            if (length(p.xz) < 6.0 && nl > -0.15) {
                shadow = shadowAt(p, N);
            }

            vec3 ambient = mix(
                vec3(0.405, 0.485, 0.650),
                vec3(0.690, 0.787, 0.927),
                sky
            );

            ambient += vec3(0.049, 0.038, 0.047) * max(-N.y, 0.0);

            vec3 sunlight = vec3(1.0, 0.820, 0.620) *
                (0.52 * diffuse + 0.065 * sat(nl + 0.35)) * shadow;

            vec3 col = base * (ambient * ao + sunlight);

            float rim = pow(1.0 - sat(dot(N, V)), 3.4);
            float back = sat(dot(N, normalize(vec3(0.48, 0.46, -0.75))));

            col += vec3(0.115, 0.176, 0.235) * rim * (0.3 + 0.7 * back) *
                (snow ? 0.91 : 0.62) * ao;

            vec3 H = normalize(V + uSun);
            float spec = pow(max(0.0, dot(N, H)), metal ? 75.0 : 38.0);
            float specStrength = metal ? 0.51 : (snow ? 0.059 : 0.032);

            col += vec3(1.0, 0.871, 0.705) * spec * specStrength * shadow;

            if (metal) {
                col += vec3(0.15, 0.194, 0.247) * rim * (0.42 + 0.58 * sky);
            }

            if (snow) {
                float crystal = hash31(floor(p * 158.0));
                float glint = smoothstep(0.991, 1.0, crystal);
                glint *= pow(sat(dot(N, H) + 0.12), 12.0);
                col += vec3(0.20, 0.23, 0.26) * glint * shadow;
            }

            float lampPower = 1.0 / (1.0 + 3.7 * lampDistance * lampDistance);
            float lampFace = max(dot(N, lampDir), 0.0);
            float lampFalloff = 1.0 - smoothstep(1.3, 2.9, lampDistance);

            vec3 warm = vec3(1.0, 0.445, 0.123);
            col += warm * lampPower * lampFalloff * flicker *
                (0.24 + 1.25 * lampFace) * (0.42 + 0.58 * base);

            if (ground) {
                vec2 q = p.xz - uLamp.xz;
                col += vec3(0.29, 0.103, 0.017) * exp(-dot(q,q) * 1.9) * flicker;
            }

            if (material == 3) {
                float y = (p.y - uLamp.y) / 0.31;
                float hot = exp(-y * y * 2.1);
                float pane = 0.92 + 0.08 * noise3(p * 15.0);

                col = mix(vec3(1.0, 0.493, 0.095),
                          vec3(1.0, 0.948, 0.651), hot) * pane * flicker;
                col += vec3(0.08, 0.055, 0.016);
            }

            if (material == 4) {
                col = base * vec3(1.20, 1.20, 1.10) + vec3(0.095, 0.055, 0.025);
            }

            float distanceToEye = length(uEye - p);
            float fogDistance = max(0.0, distanceToEye - 10.0);
            float fog = 1.0 - exp(-fogDistance * fogDistance * 0.0034);

            vec3 fogColor = mix(
                vec3(0.660, 0.765, 0.872),
                skyColor(-V),
                0.64
            );

            col = mix(col, fogColor, fog * 0.95);

            // Gentle highlight compression keeps detail in the white snow.
            vec3 over = max(col - 0.885, vec3(0.0));
            col = min(col, vec3(0.885)) + over / (1.0 + over * 6.6);

            gl_FragColor = vec4(col, 1.0);
        }
    `;

    const worldMaterial = new pc.ShaderMaterial({
        uniqueName: "ProceduralWinterWorld",
        attributes: {
            aPosition: pc.SEMANTIC_POSITION,
            aNormal: pc.SEMANTIC_NORMAL,
            aColor: pc.SEMANTIC_COLOR,
            aSurface: pc.SEMANTIC_TEXCOORD0
        },
        vertexGLSL,
        fragmentGLSL
    });

    worldMaterial.cull = pc.CULLFACE_NONE;
    worldMaterial.setParameter("uSun", new Float32Array(SUN));
    worldMaterial.setParameter("uLamp", new Float32Array(lampPosition));
    worldMaterial.setParameter("uShadowX", new Float32Array(SHADOW_X));
    worldMaterial.setParameter("uShadowY", new Float32Array(SHADOW_Y));
    worldMaterial.setParameter("uShadowCenter", new Float32Array(SHADOW_CENTER));
    worldMaterial.setParameter("uShadowMap", shadowTexture);
    worldMaterial.setParameter("uTime", 0);

    function addMesh(name, mesh, material, bounds) {
        const entity = new pc.Entity(name);
        const instance = new pc.MeshInstance(mesh, material);

        instance.castShadow = false;
        instance.receiveShadow = false;

        entity.addComponent("render", {
            meshInstances: [instance],
            castShadows: false,
            receiveShadows: false
        });

        if (bounds) {
            entity.render.customAabb = bounds;
        }

        app.root.addChild(entity);
        return entity;
    }

    const worldMesh = new pc.Mesh(device);
    worldMesh.setPositions(new Float32Array(positions));
    worldMesh.setNormals(new Float32Array(normals));
    worldMesh.setColors(new Float32Array(colors));
    worldMesh.setUvs(0, new Float32Array(surfaceData));
    worldMesh.setIndices(new Uint32Array(indices));
    worldMesh.update(pc.PRIMITIVE_TRIANGLES);

    addMesh("Snowman and winter landscape", worldMesh, worldMaterial);

    positions.length = 0;
    normals.length = 0;
    colors.length = 0;
    surfaceData.length = 0;
    indices.length = 0;

    // Camera-facing particles are drawn as real depth-tested WebGL geometry.
    const particlePositions = [];
    const particleCorners = [];
    const particleColors = [];
    const particleData = [];
    const particleIndices = [];

    function particle(p, radius, color, opacity, type, phase) {
        const start = particlePositions.length / 3;
        for (const corner of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
            particlePositions.push(...p);
            particleCorners.push(...corner);
            particleColors.push(...color, opacity);
            particleData.push(radius, type, phase);
        }

        particleIndices.push(start, start + 1, start + 2, start, start + 2, start + 3);
    }

    particle(lampPosition, 0.98, [1, 0.43, 0.105], 0.22, 1, 0);
    particle(lampPosition, 0.55, [1, 0.64, 0.19], 0.35, 1, 1);

    for (let i = 0; i < treeLights.length; i++) {
        particle(treeLights[i], range(0.107, 0.165),
            [1, 0.60, 0.18], 0.56, 1, i * 1.7);
    }

    for (let i = 0; i < 620; i++) {
        const radius = range(1.1, 13.5);
        const a = random() * TAU;
        const p = [sin(a) * radius, range(-0.3, 8.7), cos(a) * radius];

        particle(p, range(0.009, 0.032),
            [0.84, 0.92, 1], range(0.32, 0.89), 0, random() * 100);
    }

    const particleMesh = new pc.Mesh(device);
    particleMesh.setPositions(new Float32Array(particlePositions));
    particleMesh.setUvs(0, new Float32Array(particleCorners));
    particleMesh.setNormals(new Float32Array(particleData));
    particleMesh.setColors(new Float32Array(particleColors));
    particleMesh.setIndices(new Uint16Array(particleIndices));
    particleMesh.update(pc.PRIMITIVE_TRIANGLES);

    const particleMaterial = new pc.ShaderMaterial({
        uniqueName: "WinterSnowAndGlow",
        attributes: {
            aPosition: pc.SEMANTIC_POSITION,
            aCorner: pc.SEMANTIC_TEXCOORD0,
            aColor: pc.SEMANTIC_COLOR,
            aData: pc.SEMANTIC_NORMAL
        },
        vertexGLSL: `
            attribute vec3 aPosition;
            attribute vec2 aCorner;
            attribute vec4 aColor;
            attribute vec3 aData;

            uniform mat4 matrix_viewProjection;
            uniform vec3 uRight;
            uniform vec3 uUp;
            uniform vec3 uEye;
            uniform float uTime;

            varying vec2 vCorner;
            varying vec4 vColor;
            varying float vKind;

            void main(void) {
                vec3 p = aPosition;
                float size = aData.x;
                float kind = aData.y;
                float phase = aData.z;

                vCorner = aCorner;
                vColor = aColor;
                vKind = kind;

                if (kind < 0.5) {
                    float speed = 0.17 + 0.19 * fract(phase * 0.713);
                    p.y = mod(p.y + 9.0 - uTime * speed, 9.0) - 0.22;
                    p.x += sin(uTime * 0.43 + phase) * 0.21 + uTime * 0.012;
                    p.x = mod(p.x + 14.0, 28.0) - 14.0;
                    p.z += cos(uTime * 0.34 + phase * 1.7) * 0.13;

                    float d = length(uEye - p);
                    vColor.a *= smoothstep(0.7, 2.75, d);
                    vColor.a *= 1.0 - smoothstep(15.0, 26.0, d);
                    vColor.a *= smoothstep(-0.08, 0.19, p.y);
                    vColor.a *= 0.85 + 0.15 * sin(uTime * 1.3 + phase);

                    size *= clamp(d * 0.16, 0.65, 1.32);
                } else {
                    p += normalize(uEye - p) * (size > 0.4 ? 0.34 : 0.051);
                    vColor.a *= 0.93 + 0.07 * sin(uTime * 2.1 + phase);
                }

                vec3 world = p + (uRight * aCorner.x + uUp * aCorner.y) * size;
                gl_Position = matrix_viewProjection * vec4(world, 1.0);
            }
        `,
        fragmentGLSL: `
            precision highp float;

            varying vec2 vCorner;
            varying vec4 vColor;
            varying float vKind;

            void main(void) {
                float r2 = dot(vCorner, vCorner);
                if (r2 > 1.0) discard;

                float intensity;

                if (vKind > 0.5) {
                    intensity = exp(-r2 * 5.5) * (1.0 - r2);
                    intensity += 0.33 * exp(-r2 * 23.0);
                } else {
                    intensity = 1.0 - smoothstep(0.09, 0.98, r2);
                }

                gl_FragColor = vec4(vColor.rgb * vColor.a * intensity, 1.0);
            }
        `
    });

    particleMaterial.blendType = pc.BLEND_ADDITIVE;
    particleMaterial.depthWrite = false;
    particleMaterial.depthTest = true;
    particleMaterial.cull = pc.CULLFACE_NONE;
    particleMaterial.setParameter("uTime", 0);

    addMesh(
        "Snowfall and lantern glow",
        particleMesh,
        particleMaterial,
        new pc.BoundingBox(new pc.Vec3(0, 4, 0), new pc.Vec3(20, 12, 20))
    );

    const camera = new pc.Entity("Orbit camera");
    camera.addComponent("camera", {
        clearColor: new pc.Color(0.12, 0.20, 0.35),
        nearClip: 0.045,
        farClip: 135,
        fov: 35.5,
        horizontalFov: false
    });

    app.root.addChild(camera);

    let yaw = -0.075;
    let pitch = 0.122;
    let zoom = 1;

    let targetYaw = yaw;
    let targetPitch = pitch;
    let targetZoom = zoom;

    let aspect = 1;
    let fitDistance = 9.65;
    let time = 0;

    const target = new pc.Vec3(-0.22, 2.24, 0);
    const eyeUniform = new Float32Array(3);
    const rightUniform = new Float32Array(3);
    const upUniform = new Float32Array(3);

    function resize() {
        const w = max(1, window.innerWidth);
        const h = max(1, window.innerHeight);

        device.maxPixelRatio = min(window.devicePixelRatio || 1, 2);

        app.setCanvasResolution(pc.RESOLUTION_AUTO);
        app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
        app.resizeCanvas(w, h);

        aspect = w / h;

        const halfFov = 35.5 * PI / 360;
        const halfHeight = max(2.87, 3.075 / aspect);

        fitDistance = halfHeight / Math.tan(halfFov);
        camera.camera.fov = 35.5;
    }

    function updateCamera() {
        const distance = fitDistance * zoom;
        const horizontal = distance * cos(pitch);

        const x = target.x + horizontal * sin(yaw);
        const y = target.y + distance * sin(pitch);
        const z = target.z + horizontal * cos(yaw);

        camera.setPosition(x, y, z);
        camera.lookAt(target);

        eyeUniform[0] = x;
        eyeUniform[1] = y;
        eyeUniform[2] = z;

        const right = camera.right;
        const up = camera.up;

        rightUniform[0] = right.x;
        rightUniform[1] = right.y;
        rightUniform[2] = right.z;

        upUniform[0] = up.x;
        upUniform[1] = up.y;
        upUniform[2] = up.z;

        worldMaterial.setParameter("uEye", eyeUniform);
        particleMaterial.setParameter("uEye", eyeUniform);
        particleMaterial.setParameter("uRight", rightUniform);
        particleMaterial.setParameter("uUp", upUniform);
    }

    const pointers = new Map();
    let pinchDistance = 0;

    function pointerDistance() {
        const p = Array.from(pointers.values());
        return p.length >= 2
            ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y)
            : 0;
    }

    canvas.addEventListener("pointerdown", event => {
        if (event.pointerType === "mouse" && event.button !== 0) return;

        canvas.setPointerCapture(event.pointerId);
        pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
        pinchDistance = pointerDistance();
        canvas.style.cursor = "grabbing";
    });

    canvas.addEventListener("pointermove", event => {
        const previous = pointers.get(event.pointerId);
        if (!previous) return;

        const dx = event.clientX - previous.x;
        const dy = event.clientY - previous.y;

        pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

        if (pointers.size === 1) {
            const scale = 4.1 / max(320, min(canvas.clientWidth, canvas.clientHeight));

            targetYaw -= dx * scale;
            targetPitch = clamp(targetPitch + dy * scale, -0.115, 1.22);
        } else if (pointers.size === 2) {
            const d = pointerDistance();

            if (pinchDistance > 0 && d > 0) {
                targetZoom = clamp(targetZoom * pinchDistance / d, 0.48, 2.25);
            }

            pinchDistance = d;
        }
    });

    function releasePointer(event) {
        pointers.delete(event.pointerId);
        pinchDistance = pointerDistance();
        if (pointers.size === 0) canvas.style.cursor = "grab";
    }

    canvas.addEventListener("pointerup", releasePointer);
    canvas.addEventListener("pointercancel", releasePointer);
    canvas.addEventListener("lostpointercapture", releasePointer);

    canvas.addEventListener("wheel", event => {
        event.preventDefault();

        const units = event.deltaMode === 1 ? 16 :
            event.deltaMode === 2 ? window.innerHeight : 1;

        targetZoom = clamp(
            targetZoom * Math.exp(clamp(event.deltaY * units, -250, 250) * 0.00115),
            0.48,
            2.25
        );
    }, { passive: false });

    window.addEventListener("resize", resize);

    resize();
    updateCamera();

    app.on("update", dt => {
        dt = min(dt, 0.05);
        time += dt;

        const smoothing = 1 - Math.exp(-14 * dt);

        yaw += (targetYaw - yaw) * smoothing;
        pitch += (targetPitch - pitch) * smoothing;
        zoom += (targetZoom - zoom) * smoothing;

        const distance = fitDistance * zoom;
        const minPitch = Math.asin(clamp((0.19 - target.y) / distance, -1, 1));
        pitch = max(pitch, minPitch);

        updateCamera();

        worldMaterial.setParameter("uTime", time);
        particleMaterial.setParameter("uTime", time);
    });

    app.start();
})();
