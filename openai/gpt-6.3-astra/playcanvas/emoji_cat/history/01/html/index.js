(() => {
    "use strict";

    const canvas = document.getElementById("app");

    Object.assign(document.documentElement.style, {
        width: "100%",
        height: "100%",
        overflow: "hidden"
    });

    Object.assign(document.body.style, {
        margin: "0",
        width: "100%",
        height: "100%",
        overflow: "hidden"
    });

    Object.assign(canvas.style, {
        display: "block",
        width: "100%",
        height: "100%",
        touchAction: "none",
        cursor: "grab"
    });

    const app = new pc.Application(canvas, {
        graphicsDeviceOptions: {
            antialias: true,
            alpha: false,
            preserveDrawingBuffer: false,
            powerPreference: "high-performance"
        }
    });

    app.graphicsDevice.maxPixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
    app.setCanvasResolution(pc.RESOLUTION_AUTO);

    const PI = Math.PI;
    const TAU = PI * 2;
    const sin = Math.sin;
    const cos = Math.cos;
    const sqrt = Math.sqrt;
    const pow = Math.pow;
    const abs = Math.abs;
    const exp = Math.exp;

    const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
    const mix = (a, b, t) => a + (b - a) * t;

    function smoothstep(a, b, x) {
        const t = clamp((x - a) / (b - a), 0, 1);
        return t * t * (3 - 2 * t);
    }

    function vec(x, y, z) {
        return new pc.Vec3(x, y, z);
    }

    function add(a, b) {
        return vec(a.x + b.x, a.y + b.y, a.z + b.z);
    }

    function sub(a, b) {
        return vec(a.x - b.x, a.y - b.y, a.z - b.z);
    }

    function mul(a, s) {
        return vec(a.x * s, a.y * s, a.z * s);
    }

    function cross(a, b) {
        return new pc.Vec3().cross(a, b);
    }

    function unit(a) {
        return a.clone().normalize();
    }

    function blendColor(a, b, t) {
        return [
            mix(a[0], b[0], t),
            mix(a[1], b[1], t),
            mix(a[2], b[2], t)
        ];
    }

    function bezier(a, b, c, d, t) {
        const s = 1 - t;
        return vec(
            s * s * s * a.x + 3 * s * s * t * b.x +
            3 * s * t * t * c.x + t * t * t * d.x,

            s * s * s * a.y + 3 * s * s * t * b.y +
            3 * s * t * t * c.y + t * t * t * d.y,

            s * s * s * a.z + 3 * s * s * t * b.z +
            3 * s * t * t * c.z + t * t * t * d.z
        );
    }

    // ------------------------------------------------------------
    // Camera
    // ------------------------------------------------------------

    const camera = new pc.Entity("Camera");

    camera.addComponent("camera", {
        clearColor: new pc.Color(0.12, 0.18, 0.29),
        nearClip: 0.05,
        farClip: 100,
        fov: 26,
        horizontalFov: false
    });

    app.root.addChild(camera);

    const cat = new pc.Entity("Golden Cat");
    app.root.addChild(cat);

    // ------------------------------------------------------------
    // Procedural studio lighting and surface materials
    // ------------------------------------------------------------

    const vertexGLSL = `
        attribute vec3 aPosition;
        attribute vec3 aNormal;
        attribute vec4 aColor;

        uniform mat4 matrix_model;
        uniform mat4 matrix_viewProjection;
        uniform mat3 matrix_normal;

        varying vec3 vPosition;
        varying vec3 vNormal;
        varying vec3 vColor;
        varying float vKind;
        varying vec2 vScreen;

        void main(void) {
            vKind = aColor.a * 255.0;
            vColor = aColor.rgb;
            vScreen = aPosition.xy;

            if (vKind < 0.5) {
                vPosition = vec3(0.0);
                vNormal = vec3(0.0, 0.0, 1.0);
                gl_Position = vec4(aPosition.xy, 0.99999, 1.0);
            } else {
                vec4 world = matrix_model * vec4(aPosition, 1.0);
                vPosition = world.xyz;
                vNormal = normalize(matrix_normal * aNormal);
                gl_Position = matrix_viewProjection * world;
            }
        }
    `;

    const fragmentGLSL = `
        precision highp float;

        uniform vec3 view_position;
        uniform float uAspect;
        uniform float uZoom;

        varying vec3 vPosition;
        varying vec3 vNormal;
        varying vec3 vColor;
        varying float vKind;
        varying vec2 vScreen;

        float saturate(float x) {
            return clamp(x, 0.0, 1.0);
        }

        float gaussian(vec2 p, vec2 center, vec2 radius) {
            vec2 d = (p - center) / radius;
            return exp(-dot(d, d));
        }

        float highlight(vec3 n, vec3 v, vec3 l, float power) {
            vec3 h = normalize(l + v);
            return pow(max(dot(n, h), 0.0), power);
        }

        vec3 background() {
            vec2 p = vScreen;
            p.x *= uAspect;

            float vertical = smoothstep(-1.2, 1.15, p.y);

            vec3 bottom = vec3(0.095, 0.155, 0.275);
            vec3 top = vec3(0.205, 0.355, 0.485);
            vec3 color = mix(bottom, top, vertical);

            vec2 q = p / min(1.0, uAspect);

            float glow = gaussian(
                q, vec2(-0.08, 0.10), vec2(1.14, 1.07)
            );

            color += vec3(0.135, 0.195, 0.205) * glow;

            float sideGlow = gaussian(
                q, vec2(-0.67, 0.62), vec2(0.85, 0.85)
            );

            color += vec3(0.025, 0.055, 0.055) * sideGlow;

            float vignette = smoothstep(
                0.55, 2.15, length(p * vec2(0.83, 0.92))
            );

            color *= 1.0 - 0.23 * vignette;

            float shadow = gaussian(
                q,
                vec2(0.0, -0.815 * uZoom),
                vec2(0.54, 0.073) * uZoom
            );

            color *= 1.0 - 0.235 * shadow;

            return color;
        }

        void main(void) {
            if (vKind < 0.5) {
                gl_FragColor = vec4(background(), 1.0);
                return;
            }

            vec3 N = normalize(vNormal);
            vec3 V = normalize(view_position - vPosition);

            vec3 key = normalize(vec3(-0.52, 0.82, 0.90));
            vec3 fill = normalize(vec3(0.86, 0.28, 0.65));
            vec3 rim = normalize(vec3(0.45, 0.82, -0.72));
            vec3 bounce = normalize(vec3(-0.25, -1.0, 0.32));

            float nv = saturate(dot(N, V));
            float fresnel = pow(1.0 - nv, 3.0);

            float diffuse = saturate((dot(N, key) + 0.32) / 1.32);
            float fillLight = saturate((dot(N, fill) + 0.34) / 1.34);
            float rimLight = pow(saturate(dot(N, rim)), 2.6);
            float lower = saturate(dot(N, bounce));

            vec3 base = vColor;

            // Golden coat, forehead stripes, cheeks and muzzle.
            if (vKind > 0.5 && vKind < 1.5) {
                vec3 p = vPosition;

                float front = smoothstep(0.02, 0.68, p.z);

                float theta = atan(
                    (p.y + 0.13) / 1.50,
                    p.z / 1.34
                );

                float stripes = 0.0;

                for (int i = -1; i <= 1; i++) {
                    float side = float(i);
                    float outer = abs(side);

                    float start = 0.565 + outer * 0.115;
                    float end = 2.16 - outer * 0.21;
                    float t = (theta - start) / (end - start);

                    float center = side * (
                        0.405 + 0.175 * sin(clamp(t, 0.0, 1.0) * 1.8)
                    );

                    float width = mix(0.123, 0.105, outer);
                    float dx = (p.x - center) / width;

                    float lowerTip = min(t, 0.0) * 14.0;
                    float upperTip = max(t - 1.0, 0.0) * 10.0;

                    float shape = dx * dx
                        + lowerTip * lowerTip
                        + upperTip * upperTip;

                    float taper = 0.67
                        + 0.33 * smoothstep(0.0, 0.3, t);

                    float stripe = 1.0 - smoothstep(
                        taper - 0.065, taper + 0.065, shape
                    );

                    stripe *= smoothstep(0.3, 0.56, p.y);

                    stripes = max(stripes, stripe);
                }

                vec3 stripeColor = mix(
                    vec3(0.935, 0.375, 0.045),
                    vec3(1.0, 0.535, 0.065),
                    smoothstep(0.6, 1.4, p.y)
                );

                base = mix(base, stripeColor, stripes * 0.96);

                float muzzle = max(
                    gaussian(p.xy, vec2(-0.32, -0.515), vec2(0.56, 0.385)),
                    gaussian(p.xy, vec2( 0.32, -0.515), vec2(0.56, 0.385))
                );

                base = mix(
                    base, vec3(1.0, 0.923, 0.640),
                    muzzle * front * 0.79
                );

                float cheek = gaussian(
                    vec2(abs(p.x), p.y),
                    vec2(1.105, -0.435),
                    vec2(0.35, 0.208)
                );

                base = mix(
                    base, vec3(1.0, 0.49, 0.235),
                    0.49 * cheek * front
                );

                float eyeAO = gaussian(
                    vec2(abs(p.x), p.y),
                    vec2(0.665, 0.095),
                    vec2(0.315, 0.385)
                );

                float noseAO = gaussian(
                    p.xy, vec2(0.015, -0.35), vec2(0.235, 0.125)
                );

                float earAO = gaussian(
                    vec2(abs(p.x), p.y),
                    vec2(1.22, 0.935),
                    vec2(0.265, 0.255)
                );

                base *= 1.0
                    - front * (0.185 * eyeAO + 0.16 * noseAO)
                    - 0.075 * earAO;
            }

            vec3 illumination =
                vec3(0.485, 0.425, 0.405)
                + vec3(0.515, 0.505, 0.465) * diffuse
                + vec3(0.125, 0.157, 0.195) * fillLight
                + vec3(0.085, 0.053, 0.030) * lower;

            vec3 color = base * illumination;

            float broadSpec = highlight(N, V, key, 25.0);
            float softSpec = highlight(N, V, fill, 38.0);

            // Glossy obsidian eyes.
            if (vKind > 1.5 && vKind < 2.5) {
                float sky = smoothstep(-0.45, 0.95, N.y);

                color = mix(
                    vec3(0.039, 0.022, 0.027),
                    vec3(0.115, 0.073, 0.067),
                    sky
                );

                color += vec3(0.105, 0.091, 0.082)
                    * highlight(N, V, key, 15.0);

                color += vec3(0.29, 0.34, 0.405)
                    * fresnel * 0.65;

                color += vec3(0.29, 0.21, 0.115)
                    * pow(saturate(-N.y), 4.0)
                    * (1.0 - fresnel);

                color += vec3(0.55, 0.61, 0.67)
                    * highlight(N, V, fill, 155.0);
            }
            // Polished pink nose.
            else if (vKind > 2.5 && vKind < 3.5) {
                color += vec3(0.23, 0.17, 0.17) * broadSpec;
                color += vec3(0.30, 0.23, 0.23)
                    * highlight(N, V, key, 115.0);

                color += vec3(0.11, 0.065, 0.07) * fresnel;
            }
            // Chocolate-colored mouth and whiskers.
            else if (vKind > 3.5 && vKind < 4.5) {
                color = base * (0.70 + 0.46 * diffuse);
                color += vec3(0.052, 0.035, 0.025) * broadSpec;
                color += vec3(0.035, 0.022, 0.015) * fresnel;
            }
            // Eye catchlights.
            else if (vKind > 4.5 && vKind < 5.5) {
                color = base * (0.94 + 0.06 * diffuse);
            }
            // Soft recessed inner ears.
            else if (vKind > 5.5 && vKind < 6.5) {
                color += vec3(0.065, 0.035, 0.032) * broadSpec;
                color += vec3(0.105, 0.045, 0.038) * rimLight;
                color += vec3(0.045, 0.025, 0.020) * fresnel;
            }
            // Satin-like golden head and outer ears.
            else {
                color += vec3(0.105, 0.085, 0.045) * broadSpec;
                color += vec3(0.055, 0.063, 0.065) * softSpec;

                color += vec3(0.32, 0.235, 0.115)
                    * rimLight * (0.27 + 0.73 * fresnel);

                color += vec3(0.095, 0.085, 0.065)
                    * fresnel * (0.45 + 0.55 * diffuse);
            }

            gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
        }
    `;

    const material = new pc.ShaderMaterial({
        uniqueName: "ProceduralGoldenCat",
        vertexGLSL,
        fragmentGLSL,
        attributes: {
            aPosition: pc.SEMANTIC_POSITION,
            aNormal: pc.SEMANTIC_NORMAL,
            aColor: pc.SEMANTIC_COLOR
        }
    });

    material.cull = pc.CULLFACE_NONE;
    material.depthTest = true;
    material.depthWrite = true;
    material.setParameter("uAspect", 1);
    material.setParameter("uZoom", 1);
    material.update();

    const KIND = {
        BACKGROUND: 0,
        HEAD: 1,
        EYE: 2,
        NOSE: 3,
        DARK: 4,
        LIGHT: 5,
        INNER_EAR: 6,
        FUR: 7
    };

    const GOLD = [255, 194, 43];
    const EAR_GOLD = [255, 177, 32];
    const DARK = [67, 37, 29];

    // ------------------------------------------------------------
    // Mesh construction
    // ------------------------------------------------------------

    function createMesh(name, positions, indices, colors, normals = null) {
        if (!normals) {
            normals = pc.calculateNormals(positions, indices);
        }

        const mesh = new pc.Mesh(app.graphicsDevice);

        mesh.setPositions(positions);
        mesh.setNormals(normals);
        mesh.setColors32(colors);
        mesh.setIndices(indices);
        mesh.update(pc.PRIMITIVE_TRIANGLES);

        const entity = new pc.Entity(name);
        const instance = new pc.MeshInstance(mesh, material, entity);

        entity.addComponent("render", {
            meshInstances: [instance],
            castShadows: false,
            receiveShadows: false
        });

        cat.addChild(entity);

        return instance;
    }

    function pushColor(colors, color, kind) {
        colors.push(
            Math.round(clamp(color[0], 0, 255)),
            Math.round(clamp(color[1], 0, 255)),
            Math.round(clamp(color[2], 0, 255)),
            kind
        );
    }

    function surface(name, columns, rows, sample, kind, reverse = false) {
        const positions = [];
        const colors = [];
        const indices = [];

        for (let j = 0; j <= rows; j++) {
            const v = j / rows;

            for (let i = 0; i < columns; i++) {
                const u = i / columns;
                const vertex = sample(u, v);

                positions.push(
                    vertex.p.x,
                    vertex.p.y,
                    vertex.p.z
                );

                pushColor(colors, vertex.c, kind);
            }
        }

        for (let j = 0; j < rows; j++) {
            for (let i = 0; i < columns; i++) {
                const next = (i + 1) % columns;

                const a = j * columns + i;
                const b = j * columns + next;
                const c = a + columns;
                const d = b + columns;

                if (reverse) {
                    indices.push(a, c, b, b, c, d);
                } else {
                    indices.push(a, b, c, b, d, c);
                }
            }
        }

        return createMesh(name, positions, indices, colors);
    }

    const AXIS_X = vec(1, 0, 0);
    const AXIS_Y = vec(0, 1, 0);
    const AXIS_Z = vec(0, 0, 1);

    function ellipsoid(
        name,
        center,
        radii,
        color,
        kind,
        axes = [AXIS_X, AXIS_Y, AXIS_Z],
        segments = 64,
        rings = 40
    ) {
        const [ex, ey, ez] = axes;

        return surface(name, segments, rings, (u, v) => {
            const longitude = TAU * u;
            const latitude = (v - 0.5) * (PI - 0.0002);

            const x = radii.x * cos(latitude) * sin(longitude);
            const y = radii.y * sin(latitude);
            const z = radii.z * cos(latitude) * cos(longitude);

            const p = add(
                center,
                add(mul(ex, x), add(mul(ey, y), mul(ez, z)))
            );

            return {
                p,
                c: typeof color === "function" ? color(u, v, p) : color
            };
        }, kind);
    }

    // A closed, tapered tube with a smoothly transported cross-section.
    function tube(name, path, radius, color, kind, steps = 48, sides = 16) {
        const positions = [];
        const colors = [];
        const indices = [];

        let previousAxis = null;

        for (let j = 0; j <= steps; j++) {
            const t = j / steps;
            const p = path(t);

            const tangent = unit(sub(
                path(Math.min(1, t + 0.0005)),
                path(Math.max(0, t - 0.0005))
            ));

            let axisA;

            if (previousAxis) {
                axisA = unit(sub(
                    previousAxis,
                    mul(tangent, previousAxis.dot(tangent))
                ));
            } else {
                const reference = abs(tangent.z) < 0.9 ? AXIS_Z : AXIS_Y;
                axisA = unit(cross(tangent, reference));
            }

            const axisB = unit(cross(tangent, axisA));
            previousAxis = axisA;

            const r = radius(t);
            const col = typeof color === "function" ? color(t) : color;

            for (let i = 0; i < sides; i++) {
                const a = TAU * i / sides;

                const offset = add(
                    mul(axisA, cos(a) * r),
                    mul(axisB, sin(a) * r)
                );

                const q = add(p, offset);
                positions.push(q.x, q.y, q.z);
                pushColor(colors, col, kind);
            }
        }

        for (let j = 0; j < steps; j++) {
            for (let i = 0; i < sides; i++) {
                const a = j * sides + i;
                const b = j * sides + (i + 1) % sides;
                const c = a + sides;
                const d = b + sides;

                indices.push(a, b, c, b, d, c);
            }
        }

        for (let end = 0; end <= 1; end++) {
            const p = path(end);
            const centerIndex = positions.length / 3;
            const offset = end * steps * sides;

            positions.push(p.x, p.y, p.z);

            pushColor(
                colors,
                typeof color === "function" ? color(end) : color,
                kind
            );

            for (let i = 0; i < sides; i++) {
                const a = offset + i;
                const b = offset + (i + 1) % sides;

                if (end === 0) {
                    indices.push(centerIndex, b, a);
                } else {
                    indices.push(centerIndex, a, b);
                }
            }
        }

        return createMesh(name, positions, indices, colors);
    }

    // ------------------------------------------------------------
    // Full-screen procedural backdrop
    // ------------------------------------------------------------

    const backdrop = createMesh(
        "Studio Backdrop",
        [
            -1, -1, 0,
             1, -1, 0,
             1,  1, 0,
            -1,  1, 0
        ],
        [0, 1, 2, 0, 2, 3],
        [
            0, 0, 0, 0,
            0, 0, 0, 0,
            0, 0, 0, 0,
            0, 0, 0, 0
        ],
        [
            0, 0, 1,
            0, 0, 1,
            0, 0, 1,
            0, 0, 1
        ]
    );

    backdrop.cull = false;

    // ------------------------------------------------------------
    // Rounded head
    // ------------------------------------------------------------

    const head = {
        x: 1.77,
        y: 1.50,
        z: 1.34,
        cy: -0.13
    };

    function headWidth(y) {
        const h = (y - head.cy) / head.y;
        return head.x * (1 + 0.043 * exp(-pow((h + 0.28) / 0.48, 2)));
    }

    function faceZ(x, y) {
        const h = (y - head.cy) / head.y;
        const w = headWidth(y);

        return head.z * sqrt(Math.max(
            0,
            1 - x * x / (w * w) - h * h
        ));
    }

    function facePoint(x, y, offset = 0) {
        return vec(x, y, faceZ(x, y) + offset);
    }

    function faceNormal(x, y) {
        const e = 0.001;

        return unit(vec(
            (faceZ(x - e, y) - faceZ(x + e, y)) / (2 * e),
            (faceZ(x, y - e) - faceZ(x, y + e)) / (2 * e),
            1
        ));
    }

    surface("Round Golden Head", 192, 128, (u, v) => {
        const longitude = TAU * u;
        const latitude = (v - 0.5) * (PI - 0.0001);

        const h = sin(latitude);
        const y = head.cy + head.y * h;
        const x = headWidth(y) * cos(latitude) * sin(longitude);
        const z = head.z * cos(latitude) * cos(longitude);

        const upper = smoothstep(-1, 1, h);
        const color = blendColor(
            [249, 166, 25],
            [255, 211, 61],
            0.19 + 0.81 * upper
        );

        return { p: vec(x, y, z), c: color };
    }, KIND.HEAD);

    // ------------------------------------------------------------
    // Rounded triangular ears with recessed pink interiors
    // ------------------------------------------------------------

    function cubicPoint2(a, b, c, d, t) {
        const s = 1 - t;

        return [
            s * s * s * a[0] + 3 * s * s * t * b[0] +
            3 * s * t * t * c[0] + t * t * t * d[0],

            s * s * s * a[1] + 3 * s * s * t * b[1] +
            3 * s * t * t * c[1] + t * t * t * d[1]
        ];
    }

    function closedBezier(segments, u) {
        const t = (u - Math.floor(u)) * segments.length;
        const index = Math.floor(t);
        const s = segments[index];

        return cubicPoint2(s[0], s[1], s[2], s[3], t - index);
    }

    const earOutline = [
        [
            [0.405, 1.025],
            [0.655, 0.735],
            [1.165, 0.265],
            [1.505, 0.245]
        ],
        [
            [1.505, 0.245],
            [1.695, 0.245],
            [1.715, 0.565],
            [1.700, 0.955]
        ],
        [
            [1.700, 0.955],
            [1.696, 1.285],
            [1.647, 1.735],
            [1.578, 1.894]
        ],
        [
            [1.578, 1.894],
            [1.532, 2.005],
            [1.435, 1.987],
            [1.315, 1.910]
        ],
        [
            [1.315, 1.910],
            [1.025, 1.724],
            [0.655, 1.367],
            [0.405, 1.025]
        ]
    ];

    const earCenter = [1.235, 1.115];

    function earPoint(side, u, scale, depth) {
        const outline = closedBezier(earOutline, side > 0 ? u : 1 - u);

        const x = mix(earCenter[0], outline[0], scale);
        const y = mix(earCenter[1], outline[1], scale);

        return vec(
            side * x,
            y,
            depth - 0.115 * (y - earCenter[1])
        );
    }

    function profileValue(profile, v) {
        const f = v * (profile.length - 1);
        const i = Math.min(Math.floor(f), profile.length - 2);
        const t = f - i;

        const a = profile[i];
        const b = profile[i + 1];

        return {
            scale: mix(a[0], b[0], t),
            depth: mix(a[1], b[1], t),
            color: blendColor(a[2], b[2], t)
        };
    }

    function createEar(side) {
        const label = side < 0 ? "Left" : "Right";

        const outerProfile = [
            [0.0001,  0.317, [248, 155, 38]],
            [0.260,   0.333, [249, 161, 37]],
            [0.480,   0.367, [252, 173, 36]],
            [0.610,   0.420, [255, 183, 36]],
            [0.680,   0.478, [255, 194, 48]],
            [0.740,   0.508, [255, 205, 58]],
            [0.800,   0.511, [255, 208, 62]],
            [0.855,   0.487, [255, 201, 49]],
            [0.910,   0.420, GOLD],
            [0.954,   0.326, [255, 185, 36]],
            [0.984,   0.215, EAR_GOLD],
            [1.000,   0.082, [250, 165, 26]],
            [0.998,  -0.055, [245, 155, 24]],
            [0.975,  -0.185, [246, 157, 25]],
            [0.910,  -0.307, [250, 169, 28]],
            [0.800,  -0.411, [255, 182, 34]],
            [0.620,  -0.497, [255, 193, 41]],
            [0.390,  -0.555, [255, 198, 45]],
            [0.180,  -0.583, [255, 201, 48]],
            [0.0001, -0.590, [255, 202, 49]]
        ];

        surface(
            label + " Ear",
            120,
            (outerProfile.length - 1) * 3,
            (u, v) => {
                const q = profileValue(outerProfile, v);

                return {
                    p: earPoint(side, u, q.scale, q.depth),
                    c: q.color
                };
            },
            KIND.FUR,
            true
        );

        const innerProfile = [
            [0.0001, 0.340, [255, 135, 140]],
            [0.155,  0.343, [255, 143, 147]],
            [0.300,  0.353, [255, 147, 148]],
            [0.420,  0.370, [254, 137, 140]],
            [0.510,  0.393, [251, 120, 129]],
            [0.570,  0.412, [244, 102, 114]],
            [0.615,  0.437, [235,  90, 101]],
            [0.645,  0.452, [227,  83,  87]],
            [0.658,  0.455, [223,  82,  80]]
        ];

        surface(
            label + " Inner Ear",
            120,
            (innerProfile.length - 1) * 3,
            (u, v) => {
                const q = profileValue(innerProfile, v);

                return {
                    p: earPoint(side, u, q.scale, q.depth),
                    c: q.color
                };
            },
            KIND.INNER_EAR,
            true
        );
    }

    createEar(-1);
    createEar(1);

    // ------------------------------------------------------------
    // Glossy eyes and physically modeled catchlights
    // ------------------------------------------------------------

    function createEye(side) {
        const label = side < 0 ? "Left" : "Right";
        const x = side * 0.665;
        const y = 0.105;

        const normal = faceNormal(x, y);
        const ex = unit(cross(AXIS_Y, normal));
        const ey = unit(cross(normal, ex));

        const center = add(facePoint(x, y), mul(normal, 0.025));

        const rx = 0.228;
        const ry = 0.283;
        const rz = 0.137;

        ellipsoid(
            label + " Eye",
            center,
            vec(rx, ry, rz),
            [27, 18, 20],
            KIND.EYE,
            [ex, ey, normal],
            80,
            56
        );

        function catchlight(dx, dy, radius, color) {
            const dz = rz * sqrt(Math.max(
                0,
                1 - dx * dx / (rx * rx) - dy * dy / (ry * ry)
            ));

            const surfaceNormal = unit(add(
                mul(ex, dx / (rx * rx)),
                add(
                    mul(ey, dy / (ry * ry)),
                    mul(normal, dz / (rz * rz))
                )
            ));

            const p = add(
                center,
                add(mul(ex, dx), add(mul(ey, dy), mul(normal, dz)))
            );

            const lightX = unit(cross(AXIS_Y, surfaceNormal));
            const lightY = unit(cross(surfaceNormal, lightX));

            ellipsoid(
                label + " Catchlight",
                add(p, mul(surfaceNormal, 0.004)),
                vec(radius, radius * 1.075, radius * 0.25),
                color,
                KIND.LIGHT,
                [lightX, lightY, surfaceNormal],
                36,
                24
            );
        }

        catchlight(-0.064, 0.100, 0.065, [255, 255, 251]);
        catchlight(0.071, -0.068, 0.026, [221, 237, 255]);
    }

    createEye(-1);
    createEye(1);

    // ------------------------------------------------------------
    // Rounded heart-like triangular nose
    // ------------------------------------------------------------

    const noseOutline = [
        [
            [0.000, 0.073],
            [-0.065, 0.105],
            [-0.149, 0.100],
            [-0.164, 0.051]
        ],
        [
            [-0.164, 0.051],
            [-0.183, 0.000],
            [-0.116, -0.065],
            [-0.051, -0.115]
        ],
        [
            [-0.051, -0.115],
            [-0.018, -0.142],
            [0.018, -0.142],
            [0.051, -0.115]
        ],
        [
            [0.051, -0.115],
            [0.116, -0.065],
            [0.183, 0.000],
            [0.164, 0.051]
        ],
        [
            [0.164, 0.051],
            [0.149, 0.100],
            [0.065, 0.105],
            [0.000, 0.073]
        ]
    ];

    const noseY = -0.245;
    const noseZ = faceZ(0, noseY) + 0.030;

    surface("Pink Nose", 100, 56, (u, v) => {
        const outline = closedBezier(noseOutline, u);
        const angle = 0.0001 + v * (PI - 0.0002);
        const scale = sin(angle);

        const x = outline[0] * scale;
        const y = noseY + outline[1] * scale;
        const z = noseZ + 0.117 * cos(angle);

        const c = blendColor(
            [224, 65, 83],
            [255, 145, 157],
            smoothstep(-0.14, 0.095, y - noseY)
        );

        return { p: vec(x, y, z), c };
    }, KIND.NOSE, true);

    // ------------------------------------------------------------
    // Smiling mouth
    // ------------------------------------------------------------

    function mouthPath(side, t) {
        const p = bezier(
            vec(0, -0.422, 0),
            vec(side * 0.085, -0.625, 0),
            vec(side * 0.304, -0.695, 0),
            vec(side * 0.438, -0.470, 0),
            t
        );

        return facePoint(p.x, p.y, 0.033);
    }

    tube(
        "Mouth Center",
        t => facePoint(0, mix(-0.332, -0.438, t), 0.032),
        t => mix(0.030, 0.034, t),
        DARK,
        KIND.DARK,
        16,
        20
    );

    for (const side of [-1, 1]) {
        tube(
            side < 0 ? "Left Smile" : "Right Smile",
            t => mouthPath(side, t),
            t => 0.0335 * (1 - 0.15 * t),
            DARK,
            KIND.DARK,
            56,
            20
        );

        ellipsoid(
            "Smile Tip",
            mouthPath(side, 1),
            vec(0.0285, 0.0285, 0.0285),
            DARK,
            KIND.DARK,
            undefined,
            24,
            16
        );
    }

    ellipsoid(
        "Smile Junction",
        mouthPath(1, 0),
        vec(0.034, 0.035, 0.034),
        DARK,
        KIND.DARK,
        undefined,
        28,
        18
    );

    // ------------------------------------------------------------
    // Six gently curved and tapered whiskers
    // ------------------------------------------------------------

    const whiskers = [
        {
            root: [1.045, -0.260],
            c1: [1.365, -0.195, 1.125],
            c2: [1.775, -0.025, 0.875],
            tip: [2.075, 0.065, 0.665]
        },
        {
            root: [1.085, -0.455],
            c1: [1.420, -0.455, 1.115],
            c2: [1.815, -0.415, 0.865],
            tip: [2.145, -0.415, 0.655]
        },
        {
            root: [1.015, -0.650],
            c1: [1.335, -0.735, 1.085],
            c2: [1.700, -0.875, 0.815],
            tip: [2.000, -1.010, 0.585]
        }
    ];

    for (const side of [-1, 1]) {
        whiskers.forEach((w, index) => {
            const a = facePoint(side * w.root[0], w.root[1], 0.024);
            const b = vec(side * w.c1[0], w.c1[1], w.c1[2]);
            const c = vec(side * w.c2[0], w.c2[1], w.c2[2]);
            const d = vec(side * w.tip[0], w.tip[1], w.tip[2]);

            const path = t => bezier(a, b, c, d, t);

            tube(
                `${side < 0 ? "Left" : "Right"} Whisker ${index + 1}`,
                path,
                t => 0.033 * (1 - 0.60 * pow(t, 1.45)),
                t => blendColor([82, 44, 27], [52, 32, 29], t),
                KIND.DARK,
                56,
                16
            );

            ellipsoid(
                "Whisker Root",
                a,
                vec(0.033, 0.033, 0.033),
                [82, 44, 27],
                KIND.DARK,
                undefined,
                24,
                16
            );

            ellipsoid(
                "Whisker Tip",
                d,
                vec(0.0132, 0.0132, 0.0132),
                [52, 32, 29],
                KIND.DARK,
                undefined,
                20,
                12
            );
        });
    }

    // ------------------------------------------------------------
    // Orbit controls, wheel zoom and responsive framing
    // ------------------------------------------------------------

    const target = vec(0, 0.105, 0);

    let yaw = 0;
    let pitch = 0.025;
    let desiredYaw = yaw;
    let desiredPitch = pitch;

    let zoom = 1;
    let desiredZoom = 1;
    let aspect = 1;

    const distance = 10.5;
    const pointers = new Map();

    let previousPinchDistance = 0;

    function updateCamera() {
        const halfHeight = 2.45 / Math.min(1, aspect);

        camera.camera.fov =
            2 * Math.atan(halfHeight / (distance * zoom)) * 180 / PI;

        const horizontalDistance = distance * cos(pitch);

        camera.setPosition(
            target.x + horizontalDistance * sin(yaw),
            target.y + distance * sin(pitch),
            target.z + horizontalDistance * cos(yaw)
        );

        camera.lookAt(target);

        material.setParameter("uZoom", zoom);
    }

    function resize() {
        app.resizeCanvas();

        aspect = Math.max(
            0.01,
            canvas.clientWidth / Math.max(1, canvas.clientHeight)
        );

        material.setParameter("uAspect", aspect);
        updateCamera();
    }

    function pinchDistance() {
        const points = Array.from(pointers.values());

        if (points.length < 2) {
            return 0;
        }

        return Math.hypot(
            points[0].x - points[1].x,
            points[0].y - points[1].y
        );
    }

    canvas.addEventListener("pointerdown", event => {
        if (event.pointerType === "mouse" && event.button !== 0) {
            return;
        }

        canvas.setPointerCapture(event.pointerId);

        pointers.set(event.pointerId, {
            x: event.clientX,
            y: event.clientY
        });

        previousPinchDistance = pinchDistance();
        canvas.style.cursor = "grabbing";
    });

    canvas.addEventListener("pointermove", event => {
        const previous = pointers.get(event.pointerId);

        if (!previous) {
            return;
        }

        const dx = event.clientX - previous.x;
        const dy = event.clientY - previous.y;

        pointers.set(event.pointerId, {
            x: event.clientX,
            y: event.clientY
        });

        if (pointers.size === 1) {
            const size = Math.max(
                1,
                Math.min(canvas.clientWidth, canvas.clientHeight)
            );

            const sensitivity = 4.2 / size;

            desiredYaw -= dx * sensitivity;
            desiredPitch = clamp(
                desiredPitch + dy * sensitivity,
                -PI * 0.495,
                PI * 0.495
            );
        } else if (pointers.size === 2) {
            const current = pinchDistance();

            if (previousPinchDistance > 0 && current > 0) {
                desiredZoom = clamp(
                    desiredZoom * current / previousPinchDistance,
                    0.55,
                    3.5
                );
            }

            previousPinchDistance = current;
        }
    });

    function endPointer(event) {
        pointers.delete(event.pointerId);
        previousPinchDistance = pinchDistance();

        if (pointers.size === 0) {
            canvas.style.cursor = "grab";
        }
    }

    canvas.addEventListener("pointerup", endPointer);
    canvas.addEventListener("pointercancel", endPointer);
    canvas.addEventListener("lostpointercapture", endPointer);

    canvas.addEventListener("wheel", event => {
        event.preventDefault();

        const scale =
            event.deltaMode === 1 ? 16 :
            event.deltaMode === 2 ? canvas.clientHeight : 1;

        desiredZoom = clamp(
            desiredZoom * exp(-event.deltaY * scale * 0.00125),
            0.55,
            3.5
        );
    }, { passive: false });

    canvas.addEventListener("dblclick", () => {
        desiredYaw = Math.round(yaw / TAU) * TAU;
        desiredPitch = 0.025;
        desiredZoom = 1;
    });

    window.addEventListener("resize", resize);

    app.on("update", dt => {
        const smoothing = 1 - exp(-15 * Math.min(dt, 0.1));

        yaw = mix(yaw, desiredYaw, smoothing);
        pitch = mix(pitch, desiredPitch, smoothing);
        zoom = mix(zoom, desiredZoom, smoothing);

        updateCamera();
    });

    resize();
    app.start();
})();
