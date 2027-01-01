(() => {
    "use strict";

    const canvas = document.getElementById("app");
    Object.assign(document.documentElement.style, {
        width: "100%", height: "100%", overflow: "hidden"
    });
    Object.assign(document.body.style, {
        margin: "0", width: "100%", height: "100%", overflow: "hidden"
    });
    Object.assign(canvas.style, {
        display: "block", width: "100%", height: "100%",
        touchAction: "none", cursor: "grab"
    });

    const app = new pc.Application(canvas, {
        graphicsDeviceOptions: {
            antialias: true,
            alpha: false,
            powerPreference: "high-performance"
        }
    });

    const device = app.graphicsDevice;
    const PI = Math.PI, TAU = 2 * PI;
    const { sin, cos, sqrt, abs, min, max, exp, pow } = Math;
    const clamp = (x, a, b) => max(a, min(b, x));
    const mix = (a, b, t) => a + (b - a) * t;
    const smooth = (a, b, x) => {
        const t = clamp((x - a) / (b - a), 0, 1);
        return t * t * (3 - 2 * t);
    };
    const add = (a, b) => a.map((x, i) => x + b[i]);
    const sub = (a, b) => a.map((x, i) => x - b[i]);
    const mul = (a, s) => a.map(x => x * s);
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const cross = (a, b) => [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0]
    ];
    const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));

    // ボディの断面を滑らかにつなぐ三次補間
    function curve(points, x) {
        let i = 0;
        while (i < points.length - 2 && x > points[i + 1][0]) i++;
        const a = points[max(0, i - 1)];
        const b = points[i];
        const c = points[i + 1];
        const d = points[min(points.length - 1, i + 2)];
        const w = c[0] - b[0];
        const t = clamp((x - b[0]) / w, 0, 1);
        const m = (c[1] - a[1]) * w / (c[0] - a[0]);
        const n = (d[1] - b[1]) * w / (d[0] - b[0]);
        return mix(b[1], c[1], t * t * (3 - 2 * t))
            + t * (1 - t) * ((1 - t) * m - t * n);
    }

    // 頂点カラーの第4成分で材質を指定する。
    const paint = [0.035, 0.365, 0.49, 0];
    const glass = [0.035, 0.085, 0.115, 1];
    const black = [0.025, 0.032, 0.041, 2];
    const chrome = [0.74, 0.79, 0.84, 3];
    const alloy = [0.49, 0.55, 0.61, 3];
    const gunmetal = [0.19, 0.225, 0.265, 3];
    const tire = [0.091, 0.098, 0.108, 4];
    const rubber = [0.047, 0.053, 0.06, 4];
    const whiteLED = [0.86, 0.96, 1.0, 5];
    const redLED = [1.0, 0.055, 0.028, 5];
    const amber = [1.0, 0.43, 0.055, 5];
    const floorMat = [0.84, 0.855, 0.87, 6];
    const brake = [0.38, 0.405, 0.43, 7];
    const caliper = [0.82, 0.115, 0.042, 7];
    const lens = [0.07, 0.105, 0.14, 8];
    const tailLens = [0.43, 0.012, 0.021, 8];
    const seam = [0.012, 0.023, 0.029, 2];

    // 外部環境マップを使わず、スタジオ照明と反射を解析的に生成する。
    const material = new pc.ShaderMaterial({
        uniqueName: "ProceduralAutomotiveStudio",
        attributes: {
            aPosition: pc.SEMANTIC_POSITION,
            aNormal: pc.SEMANTIC_NORMAL,
            aSurface: pc.SEMANTIC_COLOR
        },
        vertexGLSL: `
            attribute vec3 aPosition;
            attribute vec3 aNormal;
            attribute vec4 aSurface;
            uniform mat4 matrix_model;
            uniform mat4 matrix_viewProjection;
            varying vec3 vPosition;
            varying vec3 vNormal;
            varying vec4 vSurface;

            void main(void) {
                vec4 p = matrix_model * vec4(aPosition, 1.0);
                vPosition = p.xyz;
                vNormal = mat3(matrix_model) * aNormal;
                vSurface = aSurface;
                gl_Position = matrix_viewProjection * p;
            }
        `,
        fragmentGLSL: `
            precision highp float;
            varying vec3 vPosition;
            varying vec3 vNormal;
            varying vec4 vSurface;
            uniform vec3 view_position;

            float sq(float x) { return x*x; }

            float boxLight(vec3 r, vec3 center, vec3 axis,
                           vec2 extent, float blur) {
                vec3 n = normalize(center);
                vec3 u = normalize(cross(axis, n));
                vec3 v = cross(n, u);
                float z = dot(r, n);
                vec2 p = abs(vec2(dot(r,u), dot(r,v))) / max(z, 0.001);
                vec2 a = 1.0 - smoothstep(extent - blur, extent + blur, p);
                return a.x * a.y * step(0.0, z);
            }

            vec3 studio(vec3 r, float rough) {
                float h = r.y;
                vec3 sky = mix(vec3(0.125,0.155,0.19),
                               vec3(0.62,0.70,0.79),
                               smoothstep(-0.05,0.95,h));
                vec3 floorColor = mix(vec3(0.38,0.40,0.43),
                                      vec3(0.12,0.14,0.17),
                                      smoothstep(-0.85,0.0,h));
                vec3 e = mix(floorColor, sky, smoothstep(-0.08,0.07,h));
                float b = 0.023 + rough * 0.18;

                e += vec3(1.05,1.04,1.01) *
                     boxLight(r,vec3(0.2,1.0,0.38),vec3(0,0,1),
                              vec2(1.25,0.22),b);
                e += vec3(0.78,0.88,1.0) *
                     boxLight(r,vec3(-0.15,0.46,-1.0),vec3(0,1,0),
                              vec2(1.65,0.12),b);
                e += vec3(1.0,0.96,0.88) *
                     boxLight(r,vec3(0.45,0.34,1.0),vec3(0,1,0),
                              vec2(1.55,0.085),b);
                e += vec3(0.82,0.88,0.98) *
                     boxLight(r,vec3(1.0,0.18,-0.4),vec3(0,1,0),
                              vec2(0.14,0.65),b);
                e += vec3(0.68,0.76,0.9) *
                     boxLight(r,vec3(-1.0,0.24,0.22),vec3(0,1,0),
                              vec2(0.19,0.73),b);

                e *= 1.0 - 0.48 * exp(-sq((h-0.025)/0.043));
                return e;
            }

            float ellipse(vec2 p, vec2 radius) {
                p /= radius;
                return exp(-dot(p,p));
            }

            vec3 ground(vec3 p) {
                vec2 q = p.xz;
                vec2 a = abs(q) - vec2(1.36,0.821);
                float shadow = 0.28 * ellipse(q,vec2(2.07,0.93));
                shadow += 0.25 * ellipse(q,vec2(1.78,0.69));
                shadow += 0.12 * ellipse(q-vec2(-0.24,0.15),
                                         vec2(2.35,1.07));
                shadow += 0.35 * ellipse(a,vec2(0.32,0.19));
                shadow += 0.48 * ellipse(a,vec2(0.19,0.115));

                float d = length(q);
                vec3 c = mix(vec3(0.89,0.9,0.91),
                             vec3(0.765,0.795,0.825),
                             smoothstep(1.0,11.0,d));
                c += vec3(0.025) * exp(-0.12*dot(q,q));
                return c * (1.0 - min(shadow,0.86));
            }

            void main(void) {
                vec3 p = vPosition;
                float k = vSurface.a;
                vec3 base = vSurface.rgb;

                if (k > 5.5 && k < 6.5) {
                    gl_FragColor = vec4(ground(p),1.0);
                    return;
                }

                vec3 v = normalize(view_position-p);
                vec3 n = normalize(vNormal);
                if (dot(n,v)<0.0) n = -n;

                vec3 r = reflect(-v,n);
                float nv = max(dot(n,v),0.0);
                float fresnel = pow(1.0-nv,4.0);
                vec3 key = normalize(vec3(0.52,0.86,0.36));
                vec3 fill = normalize(vec3(-0.62,0.48,-0.58));
                float diffuse = 0.43 + 0.25*n.y
                    + 0.33*max(dot(n,key),0.0)
                    + 0.17*max(dot(n,fill),0.0);

                float shine = pow(max(dot(r,key),0.0),110.0);
                float soft = pow(max(dot(r,key),0.0),18.0);
                float ao = mix(0.53,1.0,smoothstep(0.0,0.48,p.y));
                vec3 c;

                if (k < 0.5) {
                    vec3 env = studio(r,0.12);
                    float flake = 0.78 + 0.29*max(n.y,0.0)
                                + 0.15*soft;
                    c = base * diffuse * flake;
                    c += base * env * 0.41;
                    c += env * (0.105 + 0.49*fresnel);
                    c += vec3(0.64*shine + 0.055*soft);
                    c *= ao;
                } else if (k < 1.5) {
                    vec3 env = studio(r,0.055);
                    c = base * (0.72 + 0.23*n.y);
                    c += env * (0.29 + 0.53*fresnel);
                    c += vec3(0.08,0.115,0.145)
                       * smoothstep(0.89,1.48,p.y);
                    c += vec3(0.38*shine);
                } else if (k < 2.5) {
                    c = base * (0.48 + diffuse*0.67)
                      + vec3(0.018*soft + 0.023*fresnel);
                    c *= ao;
                } else if (k < 3.5) {
                    vec3 env = studio(r,0.22);
                    c = base * (0.27*diffuse + 0.88*env)
                      + vec3(0.28*shine + 0.06*fresnel);
                    c *= ao;
                } else if (k < 4.5) {
                    c = base * (0.49 + 0.72*diffuse);
                    c += vec3(0.019*soft + 0.026*fresnel);
                    c *= ao;
                } else if (k < 5.5) {
                    c = base * (1.04 + 0.10*nv);
                } else if (k < 7.5) {
                    c = base * diffuse + vec3(0.13*soft + 0.08*shine);
                    c *= ao;
                } else {
                    c = base * (0.56 + 0.5*diffuse);
                    c += studio(r,0.08)*(0.12+0.34*fresnel);
                    c += vec3(0.38*shine);
                }

                c = min(c,vec3(1.0));
                gl_FragColor = vec4(c,1.0);
            }
        `
    });
    material.cull = pc.CULLFACE_NONE;
    material.update();

    // 全パーツを同じメッシュへまとめ、描画呼び出しを削減する。
    const positions = [], normals = [], surfaces = [], indices = [];
    const framingPoints = [];
    let collectBounds = true;

    function vertex(p, n, color) {
        const i = positions.length / 3;
        positions.push(...p);
        normals.push(...n);
        surfaces.push(...color);
        if (collectBounds && i % 13 === 0) framingPoints.push(p);
        return i;
    }

    function grid(nx, ny, fn, color, wrapX = false, wrapY = false) {
        const rows = [];
        for (let j = 0; j <= ny; j++) {
            const row = [];
            for (let i = 0; i <= nx; i++) row.push(fn(i / nx, j / ny));
            rows.push(row);
        }
        const start = positions.length / 3;
        for (let j = 0; j <= ny; j++) {
            for (let i = 0; i <= nx; i++) {
                const l = i === 0 ? (wrapX ? nx - 1 : 0) : i - 1;
                const r = i === nx ? (wrapX ? 1 : nx) : i + 1;
                const b = j === 0 ? (wrapY ? ny - 1 : 0) : j - 1;
                const t = j === ny ? (wrapY ? 1 : ny) : j + 1;
                const dx = sub(rows[j][r], rows[j][l]);
                const dy = sub(rows[t][i], rows[b][i]);
                let normal = cross(dx, dy);
                if (dot(normal, normal) < 1e-18) {
                    normal = [0, 1, 0];
                }
                vertex(rows[j][i], unit(normal), color);
                if (j < ny && i < nx) {
                    const a = start + j * (nx + 1) + i;
                    const c = a + nx + 1;
                    indices.push(a, a + 1, c, c, a + 1, c + 1);
                }
            }
        }
    }

    function quad(a, b, c, d, color) {
        const n = unit(cross(sub(b, a), sub(d, a)));
        const i = vertex(a, n, color);
        vertex(b, n, color);
        vertex(c, n, color);
        vertex(d, n, color);
        indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
    }

    function tube(fn, count, radius, color, sides = 6) {
        const points = Array.from({ length: count + 1 }, (_, i) => fn(i / count));
        const axes = [];
        let previous;
        for (let i = 0; i <= count; i++) {
            const tangent = unit(sub(points[min(count, i + 1)], points[max(0, i - 1)]));
            let a = previous
                ? sub(previous, mul(tangent, dot(previous, tangent)))
                : cross(tangent, abs(tangent[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]);
            if (dot(a, a) < 1e-10) a = cross(tangent, [0, 0, 1]);
            a = unit(a);
            previous = a;
            axes.push([a, unit(cross(tangent, a))]);
        }
        grid(sides, count, (u, v) => {
            const i = Math.round(v * count);
            const [a, b] = axes[i];
            const rad = typeof radius === "function" ? radius(v) : radius;
            return add(points[i], add(mul(a, rad * cos(TAU * u)),
                mul(b, rad * sin(TAU * u))));
        }, color, true);
    }

    function ellipsoid(center, radius, color, segments = 20, rings = 10) {
        grid(segments, rings, (u, v) => {
            const a = TAU * u, b = PI * (v - 0.5);
            return [
                center[0] + radius[0] * cos(a) * cos(b),
                center[1] + radius[1] * sin(b),
                center[2] + radius[2] * sin(a) * cos(b)
            ];
        }, color, true);
    }

    function box(center, size, color) {
        const p = (x, y, z) => [
            center[0] + x * size[0] / 2,
            center[1] + y * size[1] / 2,
            center[2] + z * size[2] / 2
        ];
        for (const s of [-1, 1]) {
            quad(p(s,-1,-1), p(s,1,-1), p(s,1,1), p(s,-1,1), color);
            quad(p(-1,s,-1), p(1,s,-1), p(1,s,1), p(-1,s,1), color);
            quad(p(-1,-1,s), p(1,-1,s), p(1,1,s), p(-1,1,s), color);
        }
    }

    // 車体座標: +Xが前方、Yが高さ、Zが車幅方向。単位はメートル。
    const L = 2.25;
    const axle = 1.36;
    const wheelY = 0.354;
    const wheelZ = 0.821;
    const archR = 0.401;
    const sillY = 0.155;

    const heights = [
        [-2.25,0.845],[-2.13,0.916],[-1.80,0.955],
        [-1.36,0.966],[-0.78,0.943],[0,0.931],
        [0.65,0.918],[1.10,0.889],[1.46,0.853],
        [1.85,0.809],[2.12,0.765],[2.25,0.724]
    ];
    const widths = [
        [-2.25,0.848],[-2.05,0.921],[-1.53,0.968],
        [-1.2,0.965],[-0.32,0.928],[0.42,0.927],
        [1.13,0.956],[1.48,0.963],[1.92,0.938],[2.25,0.845]
    ];

    const height = x => curve(heights, x);
    const width = x => curve(widths, x);
    const endFactor = x => smooth(1.78, L, abs(x));
    const flare = x => exp(-pow((abs(x) - axle) / 0.52, 2));

    function deckY(x, t) {
        const f = flare(x);
        const hood = smooth(0.60, 1.15, x) * (1 - smooth(2.02, 2.25, x));
        return height(x)
            + 0.070 * f * pow(t, 3)
            - 0.070 * pow(t, 8)
            + 0.017 * hood * exp(-pow((t - 0.665) / 0.105, 2))
            - 0.009 * hood * exp(-pow((t - 0.43) / 0.19, 2))
            + 0.009 * (1 - t * t);
    }

    function bodyX(x, t) {
        return x - Math.sign(x) * 0.145 * endFactor(x) * pow(abs(t), 3.1);
    }

    function deck(x, t, s, lift = 0) {
        return [bodyX(x, t), deckY(x, t) + lift, s * width(x) * t];
    }

    function side(x, y, s, offset = 0) {
        const top = deckY(x, 1);
        const u = clamp((top - y) / (top - sillY), 0, 1);
        const shoulder = 0.024 * (1 - exp(-u * 17));
        const crease = 0.008 * exp(-pow((u - 0.22) / 0.055, 2));
        const waist = -0.023 * sin(PI * u) * (1 - 0.55 * flare(x));
        const z = width(x) * (1 + shoulder + crease + waist
            - 0.031 * u - 0.022 * pow(u, 6));
        return [
            bodyX(x, 1) + Math.sign(x) * endFactor(x) * 0.034 * sin(PI * u),
            y, s * (z + offset)
        ];
    }

    function archBottom(x) {
        const d = abs(abs(x) - axle);
        return d <= archR + 1e-7
            ? wheelY + sqrt(max(0, archR * archR - d * d))
            : sillY;
    }

    const ranges = [
        [-L,-axle-archR,22,false],
        [-axle-archR,-axle+archR,48,true],
        [-axle+archR,axle-archR,64,false],
        [axle-archR,axle+archR,48,true],
        [axle+archR,L,22,false]
    ];

    for (const s of [-1, 1]) {
        grid(156, 24, (u, v) => deck(mix(-L, L, u), v, s), paint);

        for (const [a, b, n, isArch] of ranges) {
            grid(n, 20, (u, v) => {
                const x = mix(a, b, isArch ? (1 - cos(PI * u)) / 2 : u);
                const bottom = isArch ? archBottom(x) : sillY;
                const y = mix(deckY(x, 1), bottom, v);
                return side(x, y, s);
            }, paint);
        }

        for (const ax of [-axle, axle]) {
            // 立体的なホイールアーチと奥まったタイヤハウス
            function archPoint(t, radius, offset) {
                const a = PI * t;
                return side(ax + radius * cos(a),
                    wheelY + radius * sin(a), s, offset);
            }

            grid(52, 5, (u, v) => {
                const r = archR + v * 0.032;
                return archPoint(u, r, 0.002 + 0.009 * sin(PI * v));
            }, paint);

            grid(52, 3, (u, v) => {
                const p = archPoint(u, archR, 0.001);
                p[2] -= s * v * 0.24;
                return p;
            }, rubber);

            grid(48, 2, (u, v) => {
                const a = PI * u;
                return [ax + archR * v * cos(a),
                    wheelY + archR * v * sin(a), s * 0.672];
            }, black);

            for (const d of [-1, 1]) {
                const x = ax + d * archR;
                grid(2, 6, (u, v) => {
                    const p = side(x, mix(sillY, wheelY, v), s);
                    p[2] -= s * 0.24 * u;
                    return p;
                }, rubber);
                grid(3, 6, (u, v) => side(
                    x + d * 0.032 * u, mix(sillY, wheelY, v),
                    s, 0.003 + 0.007 * sin(PI * u)
                ), paint);
            }
        }

        // サイドシル
        grid(46, 5, (u, v) => {
            const x = mix(-0.953, 0.953, u);
            const p = side(x, mix(0.131, 0.235, v), s);
            p[2] += s * (0.018 + 0.025 * sin(PI * v));
            return p;
        }, paint);
        grid(42, 3, (u, v) => {
            const x = mix(-0.96, 0.96, u);
            return side(x, mix(0.125, 0.15, v), s, 0.023);
        }, gunmetal);

        // ボディのキャラクターライン
        tube(u => {
            const x = mix(-1.78, 1.82, u);
            return side(x, deckY(x, 1) - 0.092, s, 0.003);
        }, 70, u => 0.0038 * sin(PI * u), paint);

        // ボンネットのパネル境界
        tube(u => {
            const x = mix(0.89, 2.205, u);
            return deck(x, mix(0.745, 0.664, u), s, 0.002);
        }, 34, 0.0028, seam);

        tube(u => deck(mix(-2.12, -1.76, u), 0.725, s, 0.002),
            15, 0.0028, seam);
    }

    box([0,0.166,0], [4.15,0.095,1.34], black);
    box([0,0.265,0], [1.92,0.19,1.62], rubber);

    // 前後バンパーの曲面
    function fascia(sign, t, y, lift = 0) {
        const x = sign * L;
        const a = abs(t);
        const top = deckY(x, a);
        const u = clamp((top - y) / (top - sillY), 0, 1);
        const edge = side(x, y, Math.sign(t) || 1);
        const depth = 0.034 * sin(PI * u);
        return [
            bodyX(x, a) + sign * (depth + lift),
            y,
            t * mix(width(x), abs(edge[2]), a * a)
        ];
    }

    function facePatch(sign, left, right, bottom, top, color, lift, nx = 24, ny = 5) {
        grid(nx, ny, (u, v) => {
            const l = typeof left === "function" ? left(v) : left;
            const r = typeof right === "function" ? right(v) : right;
            const t = mix(l, r, u);
            const low = typeof bottom === "function" ? bottom(t) : bottom;
            const high = typeof top === "function" ? top(t) : top;
            return fascia(sign, t, mix(low, high, v), lift);
        }, color);
    }

    for (const sign of [-1, 1]) {
        grid(64, 22, (u, v) => {
            const t = 2 * u - 1;
            return fascia(sign, t, mix(sillY, deckY(sign * L, abs(t)), v));
        }, paint);

        grid(56, 4, (u, v) => {
            const t = mix(-0.98, 0.98, u);
            const p = fascia(sign, t, mix(0.135, 0.182, v), 0.013);
            p[0] += sign * 0.027 * sin(PI * v);
            return p;
        }, gunmetal);
    }

    // フロントグリルと水平フィン
    facePatch(1, v => -0.59 + 0.105 * v, v => 0.59 - 0.105 * v,
        t => 0.211 + 0.022 * t * t, t => 0.457 - 0.025 * t * t,
        black, 0.007, 38, 8);

    for (let j = 0; j < 7; j++) {
        const y = 0.233 + j * 0.032;
        const w = 0.561 - 0.014 * j;
        facePatch(1, -w, w, y, y + 0.006, gunmetal, 0.012, 24, 1);
    }

    for (const s of [-1, 1]) {
        const interval = (a, b) => s > 0 ? [a, b] : [-b, -a];
        const patch = (sign, a, b, lo, hi, mat, offset) =>
            facePatch(sign, ...interval(a, b), lo, hi, mat, offset);

        patch(1, 0.667, 0.916,
            t => 0.239 + 0.05 * (abs(t) - 0.66),
            t => 0.428 + 0.14 * (abs(t) - 0.66),
            black, 0.008);

        for (let j = 0; j < 3; j++) {
            patch(1, 0.687, 0.893,
                t => 0.267 + j * 0.054 + 0.11 * (abs(t) - 0.68),
                t => 0.276 + j * 0.054 + 0.11 * (abs(t) - 0.68),
                gunmetal, 0.014);
        }

        // ヘッドライトのハウジング、反射鏡、プロジェクター、DRL
        const headBottom = t => 0.503 + 0.065 * (abs(t) - 0.32);
        const headTop = t => 0.598 + 0.105 * (abs(t) - 0.32);
        patch(1, 0.315, 0.939, headBottom, headTop, black, 0.009);
        patch(1, 0.338, 0.921,
            t => headBottom(t) + 0.009,
            t => headTop(t) - 0.008, lens, 0.014);

        for (const t of [0.483, 0.675]) {
            const y = (headBottom(t) + headTop(t)) / 2;
            const p = fascia(1, s * t, y, 0.022);
            ellipsoid(p, [0.013,0.041,0.056], chrome, 16, 8);
            ellipsoid(add(p,[0.009,0,0]), [0.012,0.033,0.046], lens, 16, 8);
            ellipsoid(add(p,[0.018,0.004,0]),
                [0.008,0.020,0.030], whiteLED, 16, 8);
        }

        tube(u => {
            const t = mix(0.362, 0.899, u);
            return fascia(1, s * t, headTop(t) - 0.014, 0.027);
        }, 30, 0.0065, whiteLED);

        tube(u => fascia(1, s * mix(0.895,0.926,u),
            mix(headTop(0.895)-0.015,headBottom(0.926)+0.014,u),0.027),
            8, 0.006, whiteLED);

        patch(1, 0.856, 0.904,
            t => headBottom(t) + 0.012,
            t => headBottom(t) + 0.026, amber, 0.025);

        // リアコンビネーションランプ
        const rearLow = t => 0.617 + 0.044 * abs(t);
        const rearHigh = t => 0.723 + 0.050 * abs(t);
        patch(-1, 0.254, 0.941, rearLow, rearHigh, black, 0.009);
        patch(-1, 0.268, 0.921,
            t => rearLow(t) + 0.008,
            t => rearHigh(t) - 0.008, tailLens, 0.015);

        for (const dy of [0.020, 0.047]) {
            tube(u => {
                const t = mix(0.295,0.897,u);
                return fascia(-1, s*t, rearHigh(t)-dy,0.023);
            }, 32, 0.0068, redLED);
        }

        patch(-1, 0.31, 0.52,
            t => rearLow(t) + 0.012,
            t => rearLow(t) + 0.028, whiteLED, 0.021);

        patch(-1, 0.714, 0.907, 0.331, 0.352, tailLens, 0.012);
        patch(-1, 0.727, 0.895, 0.337, 0.346, redLED, 0.017);
    }

    facePatch(-1, -0.26, 0.26, 0.684, 0.729, lens, 0.009);
    facePatch(-1, -0.26, 0.26, 0.705, 0.714, redLED, 0.015);
    facePatch(-1, -0.84,0.84,0.159,
        t => 0.296 - 0.035 * t * t, black, 0.008);

    for (let i = -3; i <= 3; i++) {
        const z = i * 0.132;
        box([-2.237,0.195,z],[0.12,0.084,0.013],gunmetal);
    }

    // 左右のテールパイプ
    for (const s of [-1, 1]) {
        for (const [r, x0, x1, mat] of [
            [0.057,-2.21,-2.303,chrome],
            [0.047,-2.304,-2.26,black]
        ]) {
            grid(24, 2, (u,v) => [
                mix(x0,x1,v),
                0.227 + r * 0.77 * sin(TAU*u),
                s * 0.565 + r * cos(TAU*u)
            ],mat,true);
        }
        grid(24,1,(u,v) => {
            const r = mix(0.047,0.057,v);
            return [-2.303,0.227+r*0.77*sin(TAU*u),
                s*0.565+r*cos(TAU*u)];
        },chrome,true);
        ellipsoid([-2.263,0.227,s*0.565],[0.006,0.038,0.047],black);
    }

    // キャビン：ルーフ・ガラス・ピラーを連続した曲面から切り出す。
    const roofProfile = [
        [-1.91,-0.018],[-1.78,0.023],[-1.54,0.135],
        [-1.23,0.297],[-0.96,0.419],[-0.73,0.475],
        [-0.45,0.499],[-0.17,0.496],[0.035,0.462],
        [0.20,0.393],[0.44,0.270],[0.72,0.118],
        [0.93,0.018],[1.005,-0.019]
    ];
    const roofH = p => curve(roofProfile, p);
    const skew = p => 0.207 * smooth(0.5,1.82,-p)
        - 0.215 * smooth(-0.1,0.92,p);
    const roofX = (p,t) => p + skew(p) * t * t;
    const roofWidth = p => 0.725 + 0.101 *
        (1 - smooth(0.02,0.47,roofH(p)));

    function roof(p,t,s,lift = 0) {
        const x = roofX(p,t);
        const h = roofH(p);
        const y = height(x) + h
            - (0.023 + 0.043 * smooth(0,0.43,h)) * pow(t,3.3);
        return [x, y + lift, s * width(x) * roofWidth(p) * t];
    }

    function cabinSide(p,v,s,offset = 0) {
        const a = roof(p,1,s);
        const x = a[0];
        const b = deck(x,0.895,s,-0.009);
        return [
            x,
            mix(a[1], b[1], v) + 0.011 * sin(PI*v),
            mix(a[2], b[2], v) + s * (0.021*sin(PI*v) + offset)
        ];
    }

    for (const s of [-1,1]) {
        grid(100,18,(u,v) => roof(mix(-1.91,1.005,u),v,s),paint);
        grid(100,12,(u,v) => cabinSide(mix(-1.91,1.005,u),v,s),paint);

        function windscreen(rear) {
            const a = rear ? -1.758 : 0.064;
            const b = rear ? -0.939 : 0.912;
            const map = (u,v,inset,lift) => {
                const t = v * (0.956 - inset);
                let p = mix(a+inset,b-inset,u);
                if (rear) p += (0.063-0.046*u)*t*t;
                else p -= (0.017+0.025*u)*t*t;
                return roof(p,t,s,lift);
            };
            grid(36,20,(u,v) => map(u,v,0,0.003),black);
            grid(36,20,(u,v) => map(u,v,0.017,0.0055),glass);
            tube(u => map(u,1,0.005,0.006),32,0.005,gunmetal);
        }
        windscreen(false);
        windscreen(true);

        // サイドウインドウの外周
        function windowPoint(u,v,offset) {
            const left = mix(-1.475,-1.642,v);
            const right = mix(0.353,0.777,v);
            const p = mix(left,right,u);
            const top = 0.065 + 0.070*pow(2*u-1,4);
            const bottom = 0.902 - 0.027*cos(PI*u);
            return cabinSide(p,mix(top,bottom,v),s,offset);
        }

        grid(64,12,(u,v) => windowPoint(u,v,0.004),black);
        grid(60,12,(u,v) => windowPoint(
            mix(0.017,0.982,u),mix(0.035,0.961,v),0.0065
        ),glass);

        for (let j = 0; j < 2; j++) {
            tube(u => windowPoint(u,j,0.008),56,
                j === 0 ? 0.005 : 0.008,gunmetal);
            tube(v => windowPoint(j,v,0.008),12,0.006,gunmetal);
        }

        // Bピラー
        grid(4,12,(u,v) => {
            const t = 0.455 - 0.044*v + 0.032*(u-0.5);
            return windowPoint(t,v,0.011);
        },black);

        tube(v => windowPoint(0.469-0.044*v,v,0.012),15,0.0035,gunmetal);

        // ドアのパネルラインと埋め込み式ハンドル
        const doorPath = [
            [-0.72,0.872],[-0.753,0.738],[-0.768,0.48],
            [-0.74,0.305],[-0.65,0.257],[0.61,0.257],
            [0.714,0.301],[0.778,0.558],[0.795,0.825],
            [0.755,0.873]
        ];
        for (let j = 0; j < doorPath.length-1; j++) {
            const a = doorPath[j], b = doorPath[j+1];
            tube(u => side(mix(a[0],b[0],u),mix(a[1],b[1],u),s,0.003),
                7,0.0027,seam);
        }

        const hp = side(-0.526,0.776,s,0.008);
        ellipsoid(hp,[0.106,0.022,0.009],black,22,8);
        ellipsoid(add(hp,[0,0.003,s*0.009]),
            [0.088,0.012,0.009],alloy,22,8);

        // ドアミラー
        const base = cabinSide(0.56,0.805,s,0.006);
        const tip = [0.49,1.012,s*1.014];
        tube(t => [
            mix(base[0],tip[0],t),
            mix(base[1],tip[1],t) + 0.019*sin(PI*t),
            mix(base[2],tip[2],t)
        ],12,t => mix(0.035,0.022,t),black,10);

        ellipsoid([0.455,1.04,s*1.047],[0.119,0.053,0.103],black,24,12);
        grid(24,8,(u,v) => {
            const a=TAU*u,b=PI*0.5*v;
            return [
                0.457+0.12*cos(a)*cos(b),
                1.037+0.061*sin(b),
                s*(1.047+0.105*sin(a)*cos(b))
            ];
        },paint,true);

        ellipsoid([0.355,1.04,s*1.046],
            [0.015,0.037,0.079],chrome,18,8);

        tube(u => [
            0.473+0.071*cos(PI*u),
            1.038+0.003*sin(PI*u),
            s*(1.133+0.015*sin(PI*u))
        ],16,0.004,whiteLED);
    }

    // ルーフ後端とトランクの小さなリップ
    grid(40,5,(u,v) => {
        const t = 2*u-1;
        const x = mix(-2.196,-2.097,v);
        const p = deck(x,abs(t)*0.86,Math.sign(t)||1);
        p[1] += 0.008 + 0.024*sin(PI*v)*(1-0.35*t*t);
        return p;
    },paint);

    // ホイールはすべて同じ局所座標系で生成し、左右に反転する。
    function makeWheel(cx,s) {
        const point = (r,a,z) => [
            cx + r*cos(a), wheelY+r*sin(a), s*(wheelZ+z)
        ];

        function lathe(profile,mat,segments=56) {
            grid(segments,profile.length-1,(u,v) => {
                const [r,z] = profile[Math.round(v*(profile.length-1))];
                return point(r,TAU*u,z);
            },mat,true);
        }

        function ring(r,z,radius,mat,segments=48) {
            grid(segments,6,(u,v) =>
                point(r+radius*cos(TAU*v),TAU*u,z+radius*sin(TAU*v)),
                mat,true,true);
        }

        function disc(r1,r2,z,mat,n=48) {
            grid(n,1,(u,v) => point(mix(r1,r2,v),TAU*u,z),mat,true);
        }

        function radialCylinder(r,a,radius,z0,z1,mat,n=10) {
            const px = cx+r*cos(a);
            const py = wheelY+r*sin(a);
            const local = (u,z,k=1) => [
                px+radius*k*cos(TAU*u),
                py+radius*k*sin(TAU*u),
                s*(wheelZ+z)
            ];
            grid(n,1,(u,v) => local(u,mix(z0,z1,v)),mat,true);
            grid(n,1,(u,v) => local(u,z1,v),mat,true);
        }

        // タイヤ断面。最下点は正確にY=0。
        lathe([
            [0.243,-0.101],[0.263,-0.112],[0.295,-0.116],
            [0.323,-0.112],[0.341,-0.100],[0.351,-0.086],
            [0.354,-0.072],[0.354,-0.052],[0.349,-0.048],
            [0.349,-0.043],[0.354,-0.039],[0.354,-0.019],
            [0.349,-0.015],[0.349,-0.010],[0.354,-0.006],
            [0.354,0.015],[0.349,0.019],[0.349,0.024],
            [0.354,0.028],[0.354,0.048],[0.349,0.052],
            [0.349,0.057],[0.354,0.061],[0.353,0.074],
            [0.348,0.091],[0.337,0.104],[0.319,0.113],
            [0.292,0.117],[0.268,0.114],[0.247,0.105],
            [0.243,0.098],[0.243,-0.101]
        ],tire,72);

        for (const z of [-0.046,-0.012,0.021,0.054]) {
            lathe([[0.3495,z-0.0023],[0.3495,z+0.0023]],rubber,64);
        }
        ring(0.317,0.113,0.0018,rubber,64);
        ring(0.274,0.115,0.0016,rubber,64);
        ring(0.257,0.109,0.0022,tire,64);

        // ショルダー部の細かなトレッド
        for (let j=0;j<64;j++) {
            const a = TAU*j/64;
            for (const d of [-1,1]) {
                const p = (t,k) => point(
                    mix(0.3538,0.339,t),
                    a+0.032*t+k,
                    d*mix(0.071,0.103,t)
                );
                quad(p(0,0),p(0,0.009),p(1,0.009),p(1,0),rubber);
            }
        }

        // リムとホイール内側
        lathe([
            [0.246,-0.096],[0.25,-0.09],[0.25,0.092],
            [0.247,0.105],[0.241,0.112],[0.231,0.113],
            [0.225,0.105],[0.225,-0.094],[0.246,-0.096]
        ],gunmetal);
        ring(0.241,0.109,0.0055,chrome,64);
        ring(0.229,0.107,0.0028,alloy,64);
        disc(0.001,0.226,-0.065,black);

        // ベンチレーテッドディスクとキャリパー
        disc(0.073,0.196,0.033,brake,56);
        lathe([[0.196,0.018],[0.196,0.033]],gunmetal);
        ring(0.192,0.034,0.0014,alloy);
        ring(0.131,0.034,0.001,gunmetal);
        ring(0.158,0.034,0.0008,alloy);
        disc(0.001,0.087,0.04,gunmetal);

        for (let j=0;j<24;j++) {
            const a=TAU*j/24;
            for (const r of [0.146,0.175]) {
                const c = a+(r<0.16?0.054:0);
                const p = point(r,c,0.034);
                grid(6,1,(u,v) => [
                    p[0]+0.0044*v*cos(TAU*u),
                    p[1]+0.0044*v*sin(TAU*u),
                    p[2]
                ],black,true);
            }
        }

        const brakeAngle = cx>0 ? PI : 0;
        const bc=point(0.163,brakeAngle,0.052);
        ellipsoid(bc,[0.039,0.081,0.026],caliper,16,10);
        box(add(bc,[0,0,s*0.012]),[0.043,0.113,0.020],caliper);

        // 5組のY字型スポーク。側面と切削面を別材質にする。
        function spoke(a0,a1,r0,r1,w0,w1,z0,z1) {
            function p(t,k,depth) {
                const a=mix(a0,a1,t);
                const r=mix(r0,r1,t);
                const w=mix(w0,w1,t)*k;
                return [
                    cx+r*cos(a)-w*sin(a),
                    wheelY+r*sin(a)+w*cos(a),
                    s*(wheelZ+mix(z0,z1,t)+depth)
                ];
            }

            grid(5,2,(u,v) => p(u,2*v-1,0),alloy);
            for (const k of [-1,1]) {
                grid(5,1,(u,v) => p(u,k,mix(-0.031,0,v)),gunmetal);
                grid(5,1,(u,v) => p(u,k*mix(0.77,1,v),
                    0.002*(1-v)),chrome);
            }
            quad(p(0,-1,0),p(0,1,0),p(0,1,-0.031),
                p(0,-1,-0.031),gunmetal);
            quad(p(1,-1,0),p(1,1,0),p(1,1,-0.031),
                p(1,-1,-0.031),gunmetal);
        }

        for (let j=0;j<5;j++) {
            const a=TAU*j/5+PI/2;
            spoke(a-0.075,a+0.045,0.041,0.132,0.023,0.023,0.098,0.089);
            for (const d of [-1,1]) {
                spoke(a+0.045+d*0.062,a+0.079+d*0.192,
                    0.113,0.233,0.0125,0.014,0.091,0.108);
            }
        }

        lathe([
            [0.001,0.073],[0.064,0.073],[0.069,0.09],
            [0.065,0.103],[0.055,0.108],[0.001,0.108]
        ],gunmetal,36);
        ring(0.061,0.104,0.002,chrome,36);
        disc(0.001,0.032,0.111,alloy,32);
        ring(0.033,0.111,0.002,chrome,32);

        for (let j=0;j<5;j++) {
            const a=TAU*j/5+PI/2+PI/5;
            radialCylinder(0.047,a,0.009,0.104,0.108,black,10);
            radialCylinder(0.047,a,0.0065,0.108,0.115,chrome,6);
        }
    }

    for (const x of [-axle,axle]) {
        for (const s of [-1,1]) makeWheel(x,s);
    }

    // 無限遠に見えるスタジオ床。影は床のシェーダー内で計算する。
    collectBounds=false;
    quad([-180,0,-180],[-180,0,180],[180,0,180],[180,0,-180],floorMat);

    const mesh = new pc.Mesh(device);
    mesh.setPositions(new Float32Array(positions));
    mesh.setNormals(new Float32Array(normals));
    mesh.setColors(new Float32Array(surfaces));
    mesh.setIndices(positions.length/3 > 65535
        ? new Uint32Array(indices)
        : new Uint16Array(indices));
    mesh.update(pc.PRIMITIVE_TRIANGLES);

    const scene = new pc.Entity("Car");
    scene.addComponent("render", {
        meshInstances: [new pc.MeshInstance(mesh,material)],
        castShadows: false,
        receiveShadows: false
    });
    app.root.addChild(scene);

    positions.length=0;
    normals.length=0;
    surfaces.length=0;
    indices.length=0;

    const camera = new pc.Entity("Camera");
    camera.addComponent("camera", {
        clearColor: new pc.Color(0.765,0.795,0.825),
        nearClip: 0.045,
        farClip: 350,
        fov: 30
    });
    app.root.addChild(camera);

    let yaw=0.91;
    let pitch=0.277;
    let zoom=1;
    let aspect=1;
    let dirty=true;

    // 投影後の上下左右の境界から、縦長画面でも収まる距離を求める。
    function updateCamera() {
        const cp=cos(pitch), sp=sin(pitch);
        const cy=cos(yaw), sy=sin(yaw);
        const forward=[sy*cp,sp,cy*cp];
        const right=[cy,0,-sy];
        const up=[-sy*sp,cp,-cy*sp];
        const origin=[0,0.71,0];
        const tanV=0.268/min(1,aspect);
        const tanH=tanV*aspect;
        const tx=tanH*0.915, ty=tanV*0.905;
        camera.camera.fov=2*Math.atan(tanV)*180/PI;

        let a=-Infinity,b=-Infinity,c=-Infinity,d=-Infinity;
        for (const p of framingPoints) {
            const x=p[0],y=p[1]-origin[1],z=p[2];
            const h=x*right[0]+z*right[2];
            const v=x*up[0]+y*up[1]+z*up[2];
            const depth=x*forward[0]+y*forward[1]+z*forward[2];
            a=max(a,h+tx*depth);
            b=max(b,-h+tx*depth);
            c=max(c,v+ty*depth);
            d=max(d,-v+ty*depth);
        }

        const distance=max((a+b)/(2*tx),(c+d)/(2*ty))*zoom;
        const target=add(origin,add(mul(right,(a-b)/2),mul(up,(c-d)/2)));
        const eye=add(target,mul(forward,distance));
        camera.setPosition(...eye);
        camera.lookAt(...target);
        app.renderNextFrame=true;
    }

    function resize() {
        const w=max(1,window.innerWidth);
        const h=max(1,window.innerHeight);
        aspect=w/h;
        device.maxPixelRatio=min(
            window.devicePixelRatio || 1,
            2,
            sqrt(3200000/(w*h))
        );
        app.resizeCanvas(w,h);
        dirty=true;
    }

    app.setCanvasFillMode(pc.FILLMODE_NONE);
    app.setCanvasResolution(pc.RESOLUTION_AUTO);
    app.autoRender=false;
    window.addEventListener("resize",resize);
    resize();

    const pointers=new Map();
    let pinchDistance=0;

    function getPinch() {
        const [a,b]=Array.from(pointers.values());
        return Math.hypot(a.x-b.x,a.y-b.y);
    }

    canvas.addEventListener("pointerdown",e => {
        if (e.pointerType==="mouse" && e.button!==0) return;
        canvas.setPointerCapture(e.pointerId);
        pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
        if (pointers.size===2) pinchDistance=getPinch();
        canvas.style.cursor="grabbing";
    });

    canvas.addEventListener("pointermove",e => {
        const old=pointers.get(e.pointerId);
        if (!old) return;
        const x=e.clientX,y=e.clientY;
        pointers.set(e.pointerId,{x,y});

        if (pointers.size===1) {
            const speed=PI/max(300,min(canvas.clientWidth,canvas.clientHeight));
            yaw-=(x-old.x)*speed*1.25;
            pitch=clamp(pitch+(y-old.y)*speed,0.046,1.42);
        } else if (pointers.size===2) {
            const next=getPinch();
            if (next>2 && pinchDistance>2) {
                zoom=clamp(zoom*pinchDistance/next,0.44,2.8);
            }
            pinchDistance=next;
        }
        dirty=true;
    });

    function release(e) {
        pointers.delete(e.pointerId);
        if (pointers.size===2) pinchDistance=getPinch();
        if (!pointers.size) canvas.style.cursor="grab";
    }

    canvas.addEventListener("pointerup",release);
    canvas.addEventListener("pointercancel",release);
    canvas.addEventListener("lostpointercapture",release);

    canvas.addEventListener("wheel",e => {
        e.preventDefault();
        const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?120:1);
        zoom=clamp(zoom*exp(clamp(delta,-180,180)*0.00125),0.44,2.8);
        dirty=true;
    },{passive:false});

    canvas.addEventListener("dblclick",() => {
        yaw=0.91;
        pitch=0.277;
        zoom=1;
        dirty=true;
    });

    // 入力イベントをフレーム単位でまとめ、静止中は再描画しない。
    app.on("update",() => {
        if (!dirty) return;
        dirty=false;
        updateCamera();
    });

    app.start();
})();
