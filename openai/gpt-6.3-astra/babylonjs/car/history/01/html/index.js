function createScene() {
    const scene = new BABYLON.Scene(engine);
    const V = BABYLON.Vector3;
    const PI = Math.PI;
    const TAU = PI * 2;
    const sin = Math.sin;
    const cos = Math.cos;
    const abs = Math.abs;
    const pow = Math.pow;
    const sqrt = Math.sqrt;
    const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
    const mix = (a, b, t) => a + (b - a) * t;
    const smooth = (a, b, x) => {
        const t = clamp((x - a) / (b - a), 0, 1);
        return t * t * (3 - 2 * t);
    };

    scene.clearColor = new BABYLON.Color4(0.84, 0.87, 0.91, 1);

    // ------------------------------------------------------------
    // カメラ
    // ------------------------------------------------------------

    const camera = new BABYLON.ArcRotateCamera(
        "camera",
        Math.PI * 0.295,
        Math.PI * 0.397,
        7.65,
        new V(0, 0.68, 0),
        scene
    );

    camera.attachControl(canvas, true);
    camera.lowerBetaLimit = 0.12;
    camera.upperBetaLimit = Math.PI * 0.493;
    camera.lowerRadiusLimit = 3.1;
    camera.upperRadiusLimit = 18;
    camera.wheelDeltaPercentage = 0.012;
    camera.pinchDeltaPercentage = 0.01;
    camera.panningSensibility = 0;
    camera.angularSensibilityX = 850;
    camera.angularSensibilityY = 850;
    camera.inertia = 0.83;
    camera.minZ = 0.03;
    camera.maxZ = 180;

    function updateFov() {
        const aspect = engine.getRenderWidth() /
            Math.max(1, engine.getRenderHeight());

        camera.fov = 2 * Math.atan(
            Math.tan(0.355) / Math.min(1, aspect)
        );
    }

    updateFov();
    scene.onBeforeRenderObservable.add(updateFov);

    // ------------------------------------------------------------
    // 外部の環境マップを使わないスタジオ反射シェーダー
    // ------------------------------------------------------------

    const vertexSource = `
        precision highp float;

        attribute vec3 position;
        attribute vec3 normal;

        uniform mat4 world;
        uniform mat4 worldViewProjection;

        varying vec3 vPosition;
        varying vec3 vNormal;

        void main() {
            vec4 p = world * vec4(position, 1.0);
            vPosition = p.xyz;
            vNormal = normalize(mat3(world) * normal);
            gl_Position = worldViewProjection * vec4(position, 1.0);
        }
    `;

    const fragmentSource = `
        precision highp float;

        varying vec3 vPosition;
        varying vec3 vNormal;

        uniform vec3 eye;
        uniform vec3 baseColor;
        uniform float metallic;
        uniform float gloss;
        uniform float reflection;
        uniform float emission;
        uniform float glass;

        float sat(float x) {
            return clamp(x, 0.0, 1.0);
        }

        float band(float x, float center, float width, float feather) {
            return 1.0 - smoothstep(
                width, width + feather, abs(x - center)
            );
        }

        vec3 studio(vec3 r, float blur) {
            float h = r.y;

            vec3 floorColor = vec3(0.20, 0.235, 0.28);
            vec3 horizon = vec3(0.54, 0.62, 0.72);
            vec3 ceiling = vec3(0.82, 0.87, 0.94);

            vec3 env = mix(
                floorColor,
                horizon,
                smoothstep(-0.38, 0.08, h)
            );

            env = mix(
                env,
                ceiling,
                smoothstep(0.06, 0.85, h)
            );

            float darkWall = band(
                h + 0.07 * r.x,
                0.12,
                0.115,
                0.05 + blur
            );

            env *= 1.0 - darkWall * 0.70;

            float strip1 = band(
                h + 0.15 * r.x - 0.06 * r.z,
                0.46,
                0.045,
                0.025 + blur
            );

            float strip2 = band(
                h - 0.24 * r.x,
                0.78,
                0.075,
                0.035 + blur
            );

            float strip3 = band(
                h + 0.035 * r.x,
                -0.055,
                0.012,
                0.018 + blur
            );

            float panel = band(
                r.x + 0.30 * r.z,
                -0.32,
                0.10,
                0.055 + blur
            ) * smoothstep(0.05, 0.48, h);

            env += vec3(1.0, 0.985, 0.95) * strip1 * 1.35;
            env += vec3(0.90, 0.96, 1.0) * strip2 * 0.86;
            env += vec3(0.92, 0.96, 1.0) * strip3 * 0.48;
            env += vec3(0.86, 0.92, 1.0) * panel * 0.44;

            return env;
        }

        void main() {
            vec3 N = normalize(vNormal);
            vec3 V = normalize(eye - vPosition);

            if (dot(N, V) < 0.0) {
                N = -N;
            }

            vec3 R = reflect(-V, N);

            vec3 L1 = normalize(vec3(0.48, 0.87, 0.54));
            vec3 L2 = normalize(vec3(-0.65, 0.55, -0.52));
            vec3 L3 = normalize(vec3(-0.12, 0.48, 0.90));

            float diffuse =
                0.37 +
                0.34 * sat(N.y * 0.75 + 0.25) +
                0.40 * sat(dot(N, L1)) +
                0.18 * sat(dot(N, L2)) +
                0.10 * sat(dot(N, L3));

            float nv = sat(dot(N, V));
            float fresnel = pow(1.0 - nv, 4.0);

            float spec1 = pow(
                sat(dot(N, normalize(L1 + V))),
                mix(12.0, 210.0, gloss)
            );

            float spec2 = pow(
                sat(dot(N, normalize(L2 + V))),
                mix(10.0, 130.0, gloss)
            );

            vec3 env = studio(R, (1.0 - gloss) * 0.17);

            vec3 color = baseColor * diffuse;

            vec3 reflected = env * mix(
                vec3(1.0),
                baseColor * 1.30 + vec3(0.12),
                metallic * 0.65
            );

            float reflectAmount = reflection *
                (0.32 + 0.68 * fresnel);

            color += reflected * reflectAmount;

            color += vec3(1.0, 0.98, 0.95) *
                (spec1 + spec2 * 0.65) *
                gloss * reflection * 0.58;

            color += baseColor * metallic *
                pow(sat(N.y * 0.5 + 0.5), 3.0) * 0.13;

            if (glass > 0.5) {
                color = baseColor * (0.65 + 0.25 * N.y)
                    + env * (0.18 + 0.55 * fresnel)
                    + vec3(0.015, 0.026, 0.035)
                    + spec1 * 0.38;
            }

            float lowerShade = mix(
                0.71, 1.0,
                smoothstep(0.02, 0.66, vPosition.y)
            );

            color *= lowerShade;
            color += baseColor * emission;

            color = color / (1.0 + max(color - 0.82, 0.0) * 0.48);

            gl_FragColor = vec4(color, 1.0);
        }
    `;

    const materials = [];

    function material(name, hex, metal, gloss, refl, emit = 0, glass = 0) {
        const m = new BABYLON.ShaderMaterial(
            name,
            scene,
            { vertexSource, fragmentSource },
            {
                attributes: ["position", "normal"],
                uniforms: [
                    "world",
                    "worldViewProjection",
                    "eye",
                    "baseColor",
                    "metallic",
                    "gloss",
                    "reflection",
                    "emission",
                    "glass"
                ]
            }
        );

        m.setColor3("baseColor", BABYLON.Color3.FromHexString(hex));
        m.setFloat("metallic", metal);
        m.setFloat("gloss", gloss);
        m.setFloat("reflection", refl);
        m.setFloat("emission", emit);
        m.setFloat("glass", glass);
        m.setVector3("eye", camera.position);
        m.backFaceCulling = false;

        materials.push(m);
        return m;
    }

    scene.onBeforeRenderObservable.add(() => {
        for (const m of materials) {
            m.setVector3("eye", camera.globalPosition);
        }
    });

    const paint = material("OceanBlue", "#08669A", 0.82, 0.95, 0.55);
    const paintDark = material("LowerBlue", "#07446C", 0.78, 0.90, 0.45);
    const glass = material("Glass", "#132631", 0.15, 0.98, 0.75, 0, 1);
    const blackGlass = material("BlackGlass", "#08131D", 0.12, 0.96, 0.35);
    const rubber = material("Rubber", "#202328", 0.02, 0.19, 0.045);
    const tread = material("Tread", "#16191D", 0, 0.12, 0.025);
    const black = material("Black", "#101419", 0.08, 0.35, 0.065);
    const shadow = material("Cavity", "#070A0D", 0, 0.12, 0.012);
    const trim = material("Trim", "#252C32", 0.65, 0.75, 0.31);
    const silver = material("Silver", "#A7AFB7", 0.95, 0.88, 0.54);
    const chrome = material("Chrome", "#CBD4DD", 0.98, 0.98, 0.76);
    const graphite = material("Graphite", "#424B55", 0.87, 0.78, 0.37);
    const brake = material("Brake", "#64676B", 0.85, 0.47, 0.22);
    const caliper = material("Caliper", "#C12819", 0.42, 0.70, 0.22);
    const headlamp = material("LED", "#D9F5FF", 0.17, 0.95, 0.32, 0.67);
    const lens = material("Lens", "#66899F", 0.70, 0.98, 0.66);
    const tail = material("TailLens", "#920817", 0.32, 0.95, 0.38, 0.14);
    const redLED = material("RedLED", "#FF1424", 0.15, 0.91, 0.25, 0.48);
    const amber = material("Amber", "#FF9119", 0.15, 0.90, 0.20, 0.35);

    // ------------------------------------------------------------
    // 汎用メッシュ生成
    // ------------------------------------------------------------

    function mesh(name, positions, indices, mat) {
        const normals = [];

        BABYLON.VertexData.ComputeNormals(
            positions,
            indices,
            normals
        );

        const data = new BABYLON.VertexData();
        data.positions = positions;
        data.indices = indices;
        data.normals = normals;

        const obj = new BABYLON.Mesh(name, scene);
        data.applyToMesh(obj);
        obj.material = mat;
        obj.isPickable = false;

        return obj;
    }

    function grid(name, nu, nv, fn, mat) {
        const positions = [];
        const indices = [];

        for (let j = 0; j <= nv; j++) {
            for (let i = 0; i <= nu; i++) {
                const p = fn(i / nu, j / nv);
                positions.push(p.x, p.y, p.z);

                if (i < nu && j < nv) {
                    const a = j * (nu + 1) + i;
                    const b = a + 1;
                    const c = a + nu + 1;
                    const d = c + 1;

                    indices.push(a, c, b, b, c, d);
                }
            }
        }

        return mesh(name, positions, indices, mat);
    }

    function tube(name, points, radius, mat, sides = 8) {
        const obj = BABYLON.MeshBuilder.CreateTube(
            name,
            {
                path: points,
                radius,
                tessellation: sides,
                cap: BABYLON.Mesh.CAP_ALL
            },
            scene
        );

        obj.material = mat;
        obj.isPickable = false;
        return obj;
    }

    function curve(name, n, fn, radius, mat, sides = 8) {
        const points = [];

        for (let i = 0; i <= n; i++) {
            points.push(fn(i / n));
        }

        return tube(name, points, radius, mat, sides);
    }

    function box(name, x, y, z, w, h, d, mat) {
        const obj = BABYLON.MeshBuilder.CreateBox(
            name,
            { width: w, height: h, depth: d },
            scene
        );

        obj.position.set(x, y, z);
        obj.material = mat;
        obj.isPickable = false;

        return obj;
    }

    function oval(name, x, y, z, rx, ry, rz, mat, segments = 32) {
        const obj = BABYLON.MeshBuilder.CreateSphere(
            name,
            {
                diameterX: rx * 2,
                diameterY: ry * 2,
                diameterZ: rz * 2,
                segments
            },
            scene
        );

        obj.position.set(x, y, z);
        obj.material = mat;
        obj.isPickable = false;

        return obj;
    }

    function cylinderZ(name, x, y, z, radius, depth, mat, steps = 64) {
        const obj = BABYLON.MeshBuilder.CreateCylinder(
            name,
            {
                diameter: radius * 2,
                height: depth,
                tessellation: steps
            },
            scene
        );

        obj.rotation.x = PI / 2;
        obj.position.set(x, y, z);
        obj.material = mat;
        obj.isPickable = false;

        return obj;
    }

    function cylinderX(name, x, y, z, radius, depth, mat, steps = 48) {
        const obj = BABYLON.MeshBuilder.CreateCylinder(
            name,
            {
                diameter: radius * 2,
                height: depth,
                tessellation: steps
            },
            scene
        );

        obj.rotation.z = PI / 2;
        obj.position.set(x, y, z);
        obj.material = mat;
        obj.isPickable = false;

        return obj;
    }

    // 形状を滑らかにつなぐ区分的な三次補間
    function spline(points, x) {
        if (x <= points[0][0]) return points[0][1];
        if (x >= points[points.length - 1][0]) {
            return points[points.length - 1][1];
        }

        let i = 0;

        while (i < points.length - 2 && x > points[i + 1][0]) {
            i++;
        }

        const a = points[Math.max(0, i - 1)];
        const b = points[i];
        const c = points[i + 1];
        const d = points[Math.min(points.length - 1, i + 2)];

        const dx = c[0] - b[0];
        const t = (x - b[0]) / dx;
        const t2 = t * t;
        const t3 = t2 * t;

        const m0 = (c[1] - a[1]) / (c[0] - a[0]) * dx;
        const m1 = (d[1] - b[1]) / (d[0] - b[0]) * dx;

        return (2 * t3 - 3 * t2 + 1) * b[1]
            + (t3 - 2 * t2 + t) * m0
            + (-2 * t3 + 3 * t2) * c[1]
            + (t3 - t2) * m1;
    }

    // ------------------------------------------------------------
    // 車体の基本寸法
    // X: 前後方向（+X が前）
    // Y: 高さ
    // Z: 左右方向
    // ------------------------------------------------------------

    const front = 2.34;
    const rear = -2.29;
    const axleFront = 1.425;
    const axleRear = -1.405;
    const wheelY = 0.36;
    const wheelZ = 0.833;
    const tireRadius = 0.36;
    const archRadius = 0.407;
    const sillY = 0.155;
    const axles = [axleRear, axleFront];

    const heightProfile = [
        [-2.29, 0.895],
        [-2.12, 0.962],
        [-1.80, 1.006],
        [-1.43, 1.032],
        [-1.02, 1.021],
        [-0.43, 1.005],
        [0.25, 0.992],
        [0.88, 0.995],
        [1.38, 0.999],
        [1.72, 0.975],
        [2.04, 0.920],
        [2.23, 0.863],
        [2.34, 0.814]
    ];

    const widthProfile = [
        [-2.29, 0.909],
        [-2.11, 0.956],
        [-1.69, 0.986],
        [-1.38, 0.990],
        [-0.92, 0.950],
        [-0.28, 0.929],
        [0.38, 0.931],
        [0.91, 0.951],
        [1.39, 0.989],
        [1.73, 0.976],
        [2.05, 0.947],
        [2.34, 0.892]
    ];

    const H = x => spline(heightProfile, x);
    const W = x => spline(widthProfile, x);

    function topY(x, t) {
        t = abs(t);
        return H(x)
            - 0.037 * t * t
            - 0.091 * pow(t, 12);
    }

    function shoulderY(x) {
        return topY(x, 1);
    }

    function warpX(x, y, z) {
        const frontWeight = smooth(1.91, front, x);
        const rearWeight = 1 - smooth(rear, -1.89, x);
        const corner = pow(abs(z) / 0.99, 4);

        return x
            - frontWeight * (
                0.245 * corner +
                0.065 * pow((y - 0.43) / 0.48, 2)
            )
            + rearWeight * (
                0.198 * corner +
                0.042 * pow((y - 0.47) / 0.48, 2)
            );
    }

    function bodyPoint(x, y, z) {
        return new V(warpX(x, y, z), y, z);
    }

    function sideWidth(x, y) {
        const t = clamp(
            (y - sillY) / (shoulderY(x) - sillY),
            0, 1
        );

        const waist = 0.019 * sin(PI * t);
        const sculpt = 0.020 *
            Math.exp(-pow((t - 0.29) / 0.19, 2)) *
            (1 - smooth(0.72, 1.30, abs(x)));

        return W(x) * (0.941 + 0.059 * t)
            + waist - sculpt;
    }

    function sidePoint(x, y, s, offset = 0) {
        return bodyPoint(x, y, s * (sideWidth(x, y) + offset));
    }

    function topPoint(x, t, offset = 0) {
        return bodyPoint(x, topY(x, t) + offset, W(x) * t);
    }

    // ボンネット、フェンダー上面、トランク
    grid("BodyTop", 156, 64, (u, v) => {
        return topPoint(mix(rear, front, u), v * 2 - 1);
    }, paint);

    // ------------------------------------------------------------
    // ホイールアーチを切り欠いた左右のボディ
    // ------------------------------------------------------------

    for (const s of [-1, 1]) {
        const sections = [
            [rear, axleRear - archRadius, 28],
            [axleRear + archRadius, axleFront - archRadius, 72],
            [axleFront + archRadius, front, 28]
        ];

        for (const [a, b, n] of sections) {
            grid("BodySide", n, 28, (u, v) => {
                const x = mix(a, b, u);
                const y = mix(sillY, shoulderY(x), v);
                return sidePoint(x, y, s);
            }, paint);
        }

        for (const axle of axles) {
            grid("Fender", 72, 22, (u, v) => {
                const angle = PI * (1 - u);
                const x = axle + archRadius * cos(angle);
                const low = wheelY + archRadius * sin(angle);
                const y = mix(low, shoulderY(x), v);

                return sidePoint(x, y, s);
            }, paint);

            // アーチの内側を奥に折り込む
            grid("WheelWell", 72, 8, (u, v) => {
                const angle = PI * u;
                const x = axle + archRadius * cos(angle);
                const y = wheelY + archRadius * sin(angle);

                return bodyPoint(
                    x, y,
                    s * mix(sideWidth(x, y), 0.655, v)
                );
            }, black);

            for (const direction of [-1, 1]) {
                grid("ArchReturn", 6, 6, (u, v) => {
                    const x = axle + direction * archRadius;
                    const y = mix(sillY, wheelY, u);

                    return bodyPoint(
                        x, y,
                        s * mix(sideWidth(x, y), 0.655, v)
                    );
                }, black);
            }

            grid("WheelWellBack", 72, 5, (u, v) => {
                const angle = PI * u;
                const x = axle + archRadius * cos(angle);
                const y = mix(
                    sillY,
                    wheelY + archRadius * sin(angle),
                    v
                );

                return new V(x, y, s * 0.658);
            }, shadow);

            // フェンダーの折り返しと細いハイライト
            grid("ArchLip", 80, 5, (u, v) => {
                const angle = PI * u;
                const r = archRadius + v * 0.025;
                const x = axle + r * cos(angle);
                const y = wheelY + r * sin(angle);

                return sidePoint(
                    x, y, s,
                    0.002 + 0.007 * sin(PI * v)
                );
            }, paint);

            curve("ArchEdge", 72, t => {
                const a = PI * t;
                return sidePoint(
                    axle + archRadius * cos(a),
                    wheelY + archRadius * sin(a),
                    s, 0.002
                );
            }, 0.005, trim);
        }

        // サイドシル
        grid("SideSkirt", 64, 10, (u, v) => {
            const x = mix(
                axleRear + archRadius,
                axleFront - archRadius,
                u
            );

            const y = 0.132 + v * 0.085;
            const z = sideWidth(x, Math.max(sillY, y))
                + 0.012
                + 0.021 * sin(PI * v);

            return bodyPoint(x, y, s * z);
        }, paintDark);

        curve("SkirtHighlight", 52, t => {
            const x = mix(-0.962, 0.985, t);
            return sidePoint(x, 0.187, s, 0.032);
        }, 0.006, graphite);

        // ボディ側面のキャラクターライン
        curve("CharacterLine", 92, t => {
            const x = mix(-1.94, 1.95, t);
            const y = shoulderY(x) - 0.027
                - 0.016 * sin(t * PI);

            return sidePoint(x, y, s, 0.0015);
        }, 0.0033, paintDark);
    }

    // 車体底面
    box("Underbody", 0, 0.164, 0, 4.19, 0.078, 1.30, black);

    for (const s of [-1, 1]) {
        for (const [a, b] of [
            [rear, axleRear - archRadius],
            [axleRear + archRadius, axleFront - archRadius],
            [axleFront + archRadius, front]
        ]) {
            grid("FloorEdge", 32, 4, (u, v) => {
                const x = mix(a, b, u);
                return bodyPoint(
                    x,
                    sillY,
                    s * mix(0, sideWidth(x, sillY), v)
                );
            }, black);
        }
    }

    // ------------------------------------------------------------
    // フロント・リアの閉じた曲面
    // ------------------------------------------------------------

    function endPoint(direction, t, y, offset = 0) {
        const x = direction > 0 ? front : rear;
        const maxY = topY(x, t);

        const v = clamp(
            (y - sillY) / (maxY - sillY),
            0, 1
        );

        const sideY = mix(sillY, shoulderY(x), v);
        const z = t * sideWidth(x, sideY);

        return new V(
            warpX(x, y, z) + direction * offset,
            y,
            z
        );
    }

    for (const d of [-1, 1]) {
        const x = d > 0 ? front : rear;

        grid("Bumper", 80, 38, (u, v) => {
            const t = u * 2 - 1;
            const y = mix(sillY, topY(x, t), v);

            return endPoint(d, t, y);
        }, paint);
    }

    // ------------------------------------------------------------
    // ルーフとキャビン
    // ------------------------------------------------------------

    const cabinHeight = [
        [-1.86, -0.076],
        [-1.69, 0.025],
        [-1.46, 0.162],
        [-1.20, 0.293],
        [-0.94, 0.391],
        [-0.67, 0.439],
        [-0.29, 0.457],
        [0.04, 0.452],
        [0.26, 0.427],
        [0.45, 0.367],
        [0.66, 0.276],
        [0.91, 0.155],
        [1.12, 0.038],
        [1.26, -0.071]
    ];

    const cabinH = x => spline(cabinHeight, x);

    function cabinBase(x) {
        return H(x) - 0.063;
    }

    function cabinWidth(x) {
        return 0.856
            - 0.031 * smooth(0.62, 1.29, x)
            - 0.032 * (1 - smooth(-1.86, -1.13, x));
    }

    function cabinSide(x, r, s, offset = 0) {
        const h = cabinH(x);
        const z = cabinWidth(x)
            - 0.365 * Math.max(0, h) * r
            - 0.032 * pow(r, 5);

        return new V(
            x,
            cabinBase(x) + h * r,
            s * (z + offset)
        );
    }

    function roofPoint(x, t, offset = 0) {
        const h = cabinH(x);
        const w = cabinWidth(x)
            - 0.365 * Math.max(0, h)
            - 0.032;

        const crown = 0.062 * (1 - pow(abs(t), 3.2));

        return new V(
            x,
            cabinBase(x) + h + crown + offset,
            t * w
        );
    }

    grid("RoofShell", 140, 48, (u, v) => {
        return roofPoint(mix(-1.86, 1.26, u), v * 2 - 1);
    }, paint);

    for (const s of [-1, 1]) {
        grid("CabinPillar", 140, 24, (u, v) => {
            return cabinSide(mix(-1.86, 1.26, u), v, s);
        }, paint);
    }

    // フロントガラス
    function windshield(u, v, offset = 0.006) {
        const t = (u * 2 - 1) * (0.949 - 0.021 * v);

        const lowerX = 1.101 - 0.077 * t * t;
        const upperX = 0.255 + 0.054 * t * t;

        return roofPoint(
            mix(lowerX, upperX, v),
            t,
            offset
        );
    }

    grid("Windshield", 48, 40, (u, v) => {
        return windshield(u, v);
    }, glass);

    // リアガラス
    function rearWindow(u, v, offset = 0.006) {
        const t = (u * 2 - 1) * (0.899 + v * 0.026);

        const lowerX = -1.645 + 0.073 * t * t;
        const upperX = -0.927 - 0.042 * t * t;

        return roofPoint(
            mix(lowerX, upperX, v),
            t,
            offset
        );
    }

    grid("RearWindow", 48, 36, (u, v) => {
        return rearWindow(u, v);
    }, glass);

    for (const fn of [windshield, rearWindow]) {
        for (const edge of [0, 1]) {
            curve("GlassSeal", 44, t => {
                return fn(t, edge, 0.009);
            }, 0.011, blackGlass);

            curve("GlassSeal", 44, t => {
                return fn(edge, t, 0.009);
            }, 0.012, blackGlass);
        }
    }

    // サイドウインドウ
    function sideWindow(x, v, s, offset = 0.009) {
        const h = Math.max(0.001, cabinH(x));

        const lower = 0.026
            + 0.020 * (1 - smooth(-1.43, -0.7, x));

        const upper = Math.max(lower + 0.003, h - 0.035);
        const y = mix(lower, upper, v);

        return cabinSide(x, y / h, s, offset);
    }

    for (const s of [-1, 1]) {
        const a = -1.465;
        const b = 1.025;

        grid("SideGlass", 110, 24, (u, v) => {
            const x = mix(a, b, u);
            return sideWindow(x, v, s);
        }, glass);

        for (const v of [0, 1]) {
            curve("WindowSurround", 100, t => {
                return sideWindow(mix(a, b, t), v, s, 0.013);
            }, 0.012, blackGlass);

            if (v === 0) {
                curve("WindowChrome", 100, t => {
                    const p = sideWindow(mix(a, b, t), 0, s, 0.015);
                    p.y -= 0.009;
                    return p;
                }, 0.005, silver);
            }
        }

        for (const x of [a, b]) {
            curve("WindowEdge", 14, t => {
                return sideWindow(x, t, s, 0.013);
            }, 0.012, blackGlass);
        }

        // Bピラー
        grid("BPillar", 8, 24, (u, v) => {
            const x = -0.466 + 0.091 * u + 0.062 * v;
            return sideWindow(x, v, s, 0.017);
        }, blackGlass);

        // 後部クォーターガラスの仕切り
        curve("QuarterPillar", 22, t => {
            return sideWindow(
                -1.096 + 0.104 * t,
                t,
                s,
                0.016
            );
        }, 0.012, blackGlass);

        // ルーフ端の細い継ぎ目
        curve("RoofSeam", 72, t => {
            return roofPoint(
                mix(-0.95, 0.31, t),
                s * 0.965,
                0.003
            );
        }, 0.004, paintDark);
    }

    // ------------------------------------------------------------
    // ドア、パネルライン、ドアハンドル
    // ------------------------------------------------------------

    for (const s of [-1, 1]) {
        const doorLines = [
            [
                [-0.93, 0.817],
                [-0.973, 0.710],
                [-0.972, 0.478],
                [-0.928, 0.295],
                [-0.856, 0.232],
                [-0.680, 0.219],
                [-0.401, 0.217]
            ],
            [
                [-0.401, 0.217],
                [-0.399, 0.414],
                [-0.401, 0.621],
                [-0.405, 0.834]
            ],
            [
                [-0.401, 0.217],
                [0.108, 0.214],
                [0.596, 0.217],
                [0.826, 0.231],
                [0.905, 0.283],
                [0.940, 0.462],
                [0.949, 0.665],
                [0.941, 0.823]
            ]
        ];

        for (const line of doorLines) {
            const control = line.map(p => {
                return new V(p[0], p[1], 0);
            });

            const path = BABYLON.Curve3.CreateCatmullRomSpline(
                control, 8, false
            ).getPoints();

            tube("DoorGap", path.map(p => {
                return sidePoint(
                    p.x,
                    Math.min(p.y, shoulderY(p.x) - 0.006),
                    s,
                    0.003
                );
            }), 0.0043, black);
        }

        for (const x of [-0.805, -0.182]) {
            const y = 0.751;
            const z = sideWidth(x, y);

            oval(
                "HandlePocket",
                x, y, s * (z + 0.003),
                0.107, 0.023, 0.008,
                paintDark, 20
            );

            oval(
                "DoorHandle",
                x, y + 0.007, s * (z + 0.015),
                0.088, 0.012, 0.013,
                silver, 20
            );
        }
    }

    // ボンネットのプレスライン
    for (const s of [-1, 1]) {
        curve("HoodGap", 72, t => {
            const x = mix(1.115, 2.245, t);
            const z = s * mix(0.754, 0.578, t);

            return topPoint(x, z / W(x), 0.002);
        }, 0.0041, black);

        grid("HoodCrease", 68, 8, (u, v) => {
            const x = mix(1.12, 2.19, u);
            const z = mix(0.58, 0.423, u)
                + (v - 0.5) * 0.097;

            const rise = 0.012 * sin(PI * v)
                * pow(sin(PI * u), 0.55);

            return topPoint(x, s * z / W(x), rise + 0.0007);
        }, paint);
    }

    curve("HoodFrontGap", 58, t => {
        const z = mix(-0.578, 0.578, t);
        const x = 2.245 + 0.026 * (1 - pow(z / 0.578, 2));

        return topPoint(x, z / W(x), 0.002);
    }, 0.004, black);

    curve("TrunkGap", 64, t => {
        const z = mix(-0.73, 0.73, t);
        return topPoint(-2.107, z / W(-2.107), 0.003);
    }, 0.004, black);

    // ------------------------------------------------------------
    // ドアミラー
    // ------------------------------------------------------------

    for (const s of [-1, 1]) {
        const points = [
            new V(0.824, 1.013, s * 0.815),
            new V(0.807, 1.027, s * 0.903),
            new V(0.779, 1.060, s * 0.999)
        ];

        tube("MirrorStem", points, 0.026, black, 12);

        oval(
            "MirrorBase",
            0.817, 1.020, s * 0.841,
            0.079, 0.045, 0.038,
            black
        );

        oval(
            "MirrorHousing",
            0.773, 1.091, s * 1.016,
            0.124, 0.066, 0.110,
            paint
        );

        oval(
            "MirrorLower",
            0.766, 1.069, s * 1.017,
            0.123, 0.044, 0.111,
            black
        );

        oval(
            "MirrorGlass",
            0.664, 1.090, s * 1.020,
            0.012, 0.048, 0.087,
            lens
        );

        curve("MirrorIndicator", 20, t => {
            const a = mix(-0.84, 0.84, t);

            return new V(
                0.773 + 0.120 * cos(a),
                1.085 + 0.005 * t,
                s * (1.016 + 0.108 * sin(a))
            );
        }, 0.005, headlamp);
    }

    // ------------------------------------------------------------
    // フロントグリル
    // ------------------------------------------------------------

    function grillePoint(u, v, offset = 0.018) {
        const q = u * 2 - 1;
        const width = mix(0.635, 0.512, v)
            - 0.038 * pow(abs(v * 2 - 1), 6);

        const y = 0.226
            + 0.265 * v
            + 0.022 * pow(abs(q), 5) * (1 - 2 * v);

        return endPoint(1, q * width, y, offset);
    }

    grid("GrilleInterior", 64, 26, (u, v) => {
        return grillePoint(u, v);
    }, shadow);

    for (const v of [0, 1]) {
        curve("GrilleFrame", 60, t => {
            return grillePoint(t, v, 0.026);
        }, 0.011, graphite);
    }

    for (const u of [0, 1]) {
        curve("GrilleFrame", 24, t => {
            return grillePoint(u, t, 0.026);
        }, 0.011, graphite);
    }

    for (let i = 1; i <= 7; i++) {
        curve("GrilleSlat", 42, t => {
            return grillePoint(
                mix(0.027, 0.973, t),
                i / 8,
                0.024
            );
        }, 0.0058, trim);
    }

    for (let i = -8; i <= 8; i++) {
        const u = 0.5 + i * 0.052;

        curve("GrilleFin", 10, t => {
            return grillePoint(u, mix(0.08, 0.92, t), 0.021);
        }, 0.003, black);
    }

    // フロント下部のエアインテーク
    for (const s of [-1, 1]) {
        function intake(u, v, offset = 0.017) {
            const w = 0.153
                - 0.024 * pow(abs(v * 2 - 1), 4);

            const t = s * (0.787 + (u - 0.5) * w);
            const y = 0.248 + 0.218 * v
                + 0.019 * u;

            return endPoint(1, t, y, offset);
        }

        grid("SideIntake", 20, 18, (u, v) => {
            return intake(u, v);
        }, black);

        for (const u of [0, 1]) {
            curve("IntakeFrame", 18, t => {
                return intake(u, t, 0.023);
            }, 0.008, trim);
        }

        for (let i = 1; i <= 4; i++) {
            curve("IntakeSlat", 14, t => {
                return intake(t, i / 5, 0.025);
            }, 0.006, graphite);
        }
    }

    curve("FrontSplitter", 76, t => {
        return endPoint(
            1,
            mix(-0.953, 0.953, t),
            0.169 + 0.010 * pow(abs(t * 2 - 1), 3),
            0.034
        );
    }, 0.022, graphite, 12);

    // ------------------------------------------------------------
    // ヘッドライト
    // ------------------------------------------------------------

    for (const s of [-1, 1]) {
        function lampPoint(u, v, offset = 0.020) {
            const t = s * mix(0.379, 0.961, u);

            const low = 0.554
                + 0.047 * u
                + 0.026 * pow(u, 3);

            const high = 0.684
                + 0.040 * u
                - 0.018 * pow(u, 5);

            const inset = 0.034 *
                pow(abs(u * 2 - 1), 8);

            return endPoint(
                1,
                t,
                mix(low + inset, high - inset, v),
                offset
            );
        }

        grid("HeadlightHousing", 48, 16, (u, v) => {
            return lampPoint(u, v);
        }, blackGlass);

        for (const v of [0, 1]) {
            curve("HeadlightTrim", 48, t => {
                return lampPoint(t, v, 0.025);
            }, 0.0075, trim);
        }

        for (const u of [0, 1]) {
            curve("HeadlightTrim", 12, t => {
                return lampPoint(u, t, 0.025);
            }, 0.006, trim);
        }

        for (const u of [0.30, 0.565]) {
            const p = lampPoint(u, 0.49, 0.034);

            cylinderX(
                "ProjectorBezel",
                p.x, p.y, p.z,
                0.045, 0.018,
                chrome
            );

            cylinderX(
                "ProjectorCavity",
                p.x + 0.011, p.y, p.z,
                0.037, 0.019,
                blackGlass
            );

            oval(
                "ProjectorLens",
                p.x + 0.023, p.y, p.z,
                0.017, 0.030, 0.030,
                lens, 24
            );

            oval(
                "ProjectorCore",
                p.x + 0.038, p.y + 0.006, p.z,
                0.003, 0.011, 0.016,
                headlamp, 16
            );
        }

        curve("DaytimeRunningLight", 44, t => {
            return lampPoint(
                mix(0.075, 0.94, t),
                0.846,
                0.045
            );
        }, 0.010, headlamp, 10);

        curve("LowerLED", 32, t => {
            return lampPoint(
                mix(0.55, 0.934, t),
                0.185,
                0.044
            );
        }, 0.006, headlamp);

        curve("TurnSignal", 14, t => {
            return lampPoint(
                mix(0.815, 0.945, t),
                0.475,
                0.042
            );
        }, 0.007, amber);

        // フェンダー側へ回り込むライト
        grid("HeadlightExtension", 30, 8, (u, v) => {
            const x = mix(2.015, 2.283, u);
            const t = s * mix(
                0.943 - 0.065 * u,
                0.994,
                v
            );

            return topPoint(x, t, 0.006);
        }, blackGlass);

        curve("FenderLED", 30, t => {
            const x = mix(2.040, 2.269, t);
            return topPoint(
                x,
                s * (0.954 - 0.048 * t),
                0.012
            );
        }, 0.007, headlamp);
    }

    // ------------------------------------------------------------
    // テールランプ
    // ------------------------------------------------------------

    grid("RearLightPanel", 80, 12, (u, v) => {
        const t = mix(-0.953, 0.953, u);

        const y = 0.644
            + 0.107 * v
            + 0.025 * t * t;

        return endPoint(-1, t, y, 0.015);
    }, blackGlass);

    curve("RearLightBar", 84, t => {
        const q = mix(-0.935, 0.935, t);

        return endPoint(
            -1,
            q,
            0.717 + 0.025 * q * q,
            0.028
        );
    }, 0.009, redLED, 10);

    for (const s of [-1, 1]) {
        function tailPoint(u, v, offset = 0.026) {
            const q = s * mix(0.435, 0.969, u);
            const y = 0.606 + 0.033 * u
                + v * (0.136 - 0.021 * u);

            return endPoint(-1, q, y, offset);
        }

        grid("TailLamp", 42, 16, (u, v) => {
            return tailPoint(u, v);
        }, tail);

        for (const v of [0.27, 0.79]) {
            curve("RearLED", 38, t => {
                return tailPoint(
                    mix(0.06, 0.935, t),
                    v,
                    0.039
                );
            }, 0.010, redLED, 10);
        }

        curve("RearLEDEdge", 16, t => {
            return tailPoint(0.932, mix(0.27, 0.79, t), 0.039);
        }, 0.009, redLED);

        curve("ReverseLight", 20, t => {
            return tailPoint(
                mix(0.10, 0.39, t),
                0.49,
                0.040
            );
        }, 0.005, headlamp);

        // ボディ側面に回り込む赤いレンズ
        grid("TailWrap", 32, 12, (u, v) => {
            const x = mix(-2.271, -1.890, u);
            const y = mix(
                0.669 + 0.085 * u,
                0.772 + 0.040 * u,
                v
            );

            return sidePoint(x, y, s, 0.008);
        }, tail);

        curve("TailWrapLED", 32, t => {
            const x = mix(-2.250, -1.926, t);

            return sidePoint(
                x,
                0.747 + 0.048 * t,
                s,
                0.014
            );
        }, 0.008, redLED);

        curve("RearReflector", 22, t => {
            return endPoint(
                -1,
                s * mix(0.665, 0.857, t),
                0.358 + 0.017 * t,
                0.024
            );
        }, 0.012, tail);
    }

    // リアディフューザー
    grid("RearDiffuser", 64, 16, (u, v) => {
        const q = mix(-0.837, 0.837, u);
        const y = 0.156 + v * (0.138 + 0.028 * q * q);

        return endPoint(-1, q, y, 0.025);
    }, graphite);

    for (const z of [-0.39, -0.19, 0, 0.19, 0.39]) {
        box(
            "DiffuserFin",
            -2.218, 0.164, z,
            0.205, 0.083, 0.018,
            black
        );
    }

    for (const s of [-1, 1]) {
        const z = s * 0.624;

        cylinderX(
            "ExhaustOuter",
            -2.287, 0.241, z,
            0.065, 0.139,
            silver
        );

        cylinderX(
            "ExhaustInner",
            -2.361, 0.241, z,
            0.052, 0.012,
            shadow
        );
    }

    // トランクリッドの小さなリップ
    grid("RearLip", 64, 12, (u, v) => {
        const t = mix(-0.863, 0.863, u);
        const x = mix(-2.257, -2.106, v);

        const rise = 0.031
            * pow(1 - v, 1.6)
            * (1 - pow(abs(t), 8));

        return topPoint(x, t, rise + 0.002);
    }, paint);

    // ------------------------------------------------------------
    // ホイールとタイヤ
    // ------------------------------------------------------------

    function makeWheel(cx, s) {
        const cy = wheelY;
        const cz = s * wheelZ;

        function wheelPoint(angle, radius, depth) {
            return new V(
                cx + radius * cos(angle),
                cy + radius * sin(angle),
                cz + s * depth
            );
        }

        // タイヤ・リム用の回転体
        function lathe(name, profile, mat, segments = 96) {
            const positions = [];
            const indices = [];
            const count = profile.length;

            for (let i = 0; i < segments; i++) {
                const a = TAU * i / segments;

                for (const [radius, depth] of profile) {
                    const p = wheelPoint(a, radius, depth);
                    positions.push(p.x, p.y, p.z);
                }
            }

            for (let i = 0; i < segments; i++) {
                const next = (i + 1) % segments;

                for (let j = 0; j < count - 1; j++) {
                    const a = i * count + j;
                    const b = next * count + j;

                    indices.push(
                        a, b, a + 1,
                        a + 1, b, b + 1
                    );
                }
            }

            return mesh(name, positions, indices, mat);
        }

        // タイヤ外周は半径0.36、中心高0.36なので最下点はY=0
        lathe("Tire", [
            [0.237, -0.097],
            [0.249, -0.111],
            [0.277, -0.118],
            [0.305, -0.119],
            [0.331, -0.113],
            [0.349, -0.102],
            [0.357, -0.088],
            [tireRadius, -0.070],
            [tireRadius, 0.070],
            [0.357, 0.088],
            [0.349, 0.102],
            [0.331, 0.113],
            [0.305, 0.119],
            [0.277, 0.118],
            [0.249, 0.111],
            [0.237, 0.097],
            [0.237, -0.097]
        ], rubber, 112);

        // トレッドの縦溝
        for (const d of [-0.064, -0.022, 0.022, 0.064]) {
            lathe("TireGroove", [
                [0.36015, d - 0.0035],
                [0.36025, d + 0.0035]
            ], tread, 112);
        }

        // ショルダー部分の斜め溝
        for (let i = 0; i < 52; i++) {
            const a = TAU * i / 52;

            for (const side of [-1, 1]) {
                grid("TreadCut", 3, 1, (u, v) => {
                    const depth = side * mix(0.069, 0.102, u);
                    const radius = 0.36035
                        - 0.010 * pow(u, 2);

                    return wheelPoint(
                        a + 0.044 * u + v * 0.009,
                        radius,
                        depth
                    );
                }, tread);
            }
        }

        // サイドウォールの細い同心円
        lathe("TireSideRing", [
            [0.268, 0.1181],
            [0.270, 0.1196],
            [0.273, 0.1196],
            [0.275, 0.1180]
        ], tread);

        lathe("TireSideRing", [
            [0.310, 0.1184],
            [0.313, 0.1188],
            [0.316, 0.1176]
        ], tread);

        // ホイール内筒
        lathe("WheelBarrel", [
            [0.244, -0.103],
            [0.247, 0.105],
            [0.230, 0.111],
            [0.225, 0.090],
            [0.225, -0.103],
            [0.244, -0.103]
        ], graphite);

        // リム外周
        lathe("RimEdge", [
            [0.224, 0.101],
            [0.230, 0.112],
            [0.240, 0.116],
            [0.250, 0.112],
            [0.253, 0.106],
            [0.249, 0.098],
            [0.242, 0.101],
            [0.224, 0.101]
        ], silver);

        lathe("PolishedRim", [
            [0.238, 0.1162],
            [0.244, 0.1164]
        ], chrome);

        lathe("InnerRim", [
            [0.216, 0.094],
            [0.221, 0.103],
            [0.226, 0.105]
        ], black);

        // ブレーキディスク
        cylinderZ(
            "BrakeRotor",
            cx, cy, cz + s * 0.041,
            0.193, 0.021,
            brake, 80
        );

        cylinderZ(
            "RotorHub",
            cx, cy, cz + s * 0.056,
            0.089, 0.025,
            graphite
        );

        for (const r of [0.112, 0.145, 0.177, 0.187]) {
            lathe("RotorMachining", [
                [r, 0.0522],
                [r + 0.0018, 0.0522]
            ], silver, 80);
        }

        // ベンチレーテッドディスクの孔
        for (let i = 0; i < 24; i++) {
            const a = TAU * i / 24;

            for (const r of [0.139, 0.168]) {
                const p = wheelPoint(
                    a + (r > 0.15 ? 0.052 : 0),
                    r,
                    0.053
                );

                cylinderZ(
                    "RotorHole",
                    p.x, p.y, p.z,
                    0.0052, 0.002,
                    shadow, 8
                );
            }
        }

        // ブレーキキャリパー
        const caliperX = cx + (cx > 0 ? -0.145 : 0.145);

        oval(
            "BrakeCaliper",
            caliperX, cy + 0.022,
            cz + s * 0.069,
            0.038, 0.091, 0.025,
            caliper, 20
        );

        // 立体的な分岐スポーク
        function spoke(angle, r0, r1, w0, w1, bend, mat, depth) {
            function point(r, width, a, z) {
                return new V(
                    cx + r * cos(a) - width * sin(a),
                    cy + r * sin(a) + width * cos(a),
                    cz + s * z
                );
            }

            const a0 = angle;
            const a1 = angle + bend;

            const p = [
                point(r0, -w0, a0, depth - 0.021),
                point(r0,  w0, a0, depth - 0.021),
                point(r1,  w1, a1, depth - 0.014),
                point(r1, -w1, a1, depth - 0.014),

                point(r0, -w0, a0, depth),
                point(r0,  w0, a0, depth),
                point(r1,  w1, a1, depth + 0.008),
                point(r1, -w1, a1, depth + 0.008)
            ];

            const faces = [
                [0, 1, 2, 3],
                [4, 7, 6, 5],
                [0, 4, 5, 1],
                [1, 5, 6, 2],
                [2, 6, 7, 3],
                [3, 7, 4, 0]
            ];

            const positions = [];
            const indices = [];

            for (const face of faces) {
                const start = positions.length / 3;

                for (const index of face) {
                    const q = p[index];
                    positions.push(q.x, q.y, q.z);
                }

                indices.push(
                    start, start + 1, start + 2,
                    start, start + 2, start + 3
                );
            }

            mesh("AlloySpoke", positions, indices, mat);
        }

        for (let i = 0; i < 5; i++) {
            const a = TAU * i / 5 + 0.19;

            spoke(a, 0.042, 0.139, 0.028, 0.031, 0.036, graphite, 0.093);

            for (const branch of [-1, 1]) {
                spoke(
                    a + branch * 0.045,
                    0.097, 0.231,
                    0.018, 0.017,
                    branch * 0.166,
                    silver,
                    0.100
                );

                spoke(
                    a + branch * 0.053,
                    0.112, 0.223,
                    0.0054, 0.0050,
                    branch * 0.166,
                    chrome,
                    0.104
                );
            }

            spoke(
                a, 0.045, 0.121,
                0.016, 0.019,
                0.032,
                silver,
                0.102
            );
        }

        // センターキャップとホイールナット
        cylinderZ(
            "Hub",
            cx, cy, cz + s * 0.103,
            0.065, 0.026,
            silver
        );

        cylinderZ(
            "HubInset",
            cx, cy, cz + s * 0.119,
            0.040, 0.009,
            graphite
        );

        cylinderZ(
            "CenterCap",
            cx, cy, cz + s * 0.125,
            0.030, 0.007,
            silver
        );

        for (let i = 0; i < 5; i++) {
            const a = TAU * i / 5 + 0.19;
            const p = wheelPoint(a, 0.050, 0.119);

            cylinderZ(
                "LugPocket",
                p.x, p.y, p.z,
                0.0102, 0.006,
                black, 16
            );

            cylinderZ(
                "LugNut",
                p.x, p.y, p.z + s * 0.005,
                0.0070, 0.009,
                chrome, 6
            );
        }

        // エアバルブ
        const valve = wheelPoint(0.59, 0.215, 0.113);

        cylinderZ(
            "Valve",
            valve.x, valve.y, valve.z,
            0.005, 0.025,
            black, 10
        );
    }

    for (const axle of axles) {
        for (const s of [-1, 1]) {
            makeWheel(axle, s);
        }
    }

    // ------------------------------------------------------------
    // 床と接地影
    // すべて数式で生成し、画像やテクスチャは使用しない
    // ------------------------------------------------------------

    const groundVertex = `
        precision highp float;

        attribute vec3 position;

        uniform mat4 world;
        uniform mat4 worldViewProjection;

        varying vec3 vWorld;

        void main() {
            vWorld = (world * vec4(position, 1.0)).xyz;
            gl_Position = worldViewProjection * vec4(position, 1.0);
        }
    `;

    const groundFragment = `
        precision highp float;

        varying vec3 vWorld;

        float ellipse(vec2 p, vec2 size) {
            vec2 q = p / size;
            return exp(-dot(q, q));
        }

        float contact(vec2 p, vec2 center) {
            vec2 q = p - center;

            float core = ellipse(q, vec2(0.145, 0.118));
            float nearShadow = ellipse(q, vec2(0.245, 0.192));
            float softShadow = ellipse(q, vec2(0.40, 0.29));

            return 0.52 * core
                 + 0.29 * nearShadow
                 + 0.13 * softShadow;
        }

        void main() {
            vec2 p = vWorld.xz;

            vec3 background = vec3(0.84, 0.87, 0.91);

            float radius = length(p);

            vec3 floorColor = mix(
                vec3(0.785, 0.818, 0.856),
                background,
                smoothstep(2.0, 13.0, radius)
            );

            float broad = ellipse(
                p - vec2(-0.13, -0.09),
                vec2(2.43, 1.17)
            );

            float body = ellipse(
                p,
                vec2(1.87, 0.76)
            );

            vec2 q = abs(p / vec2(2.03, 0.785));

            float underside = exp(
                -pow(q.x, 5.0) - pow(q.y, 5.0)
            );

            float castShadow = ellipse(
                p - vec2(-0.34, -0.24),
                vec2(2.06, 0.91)
            );

            float tireShadow = 0.0;

            tireShadow += contact(p, vec2( 1.425,  0.833));
            tireShadow += contact(p, vec2( 1.425, -0.833));
            tireShadow += contact(p, vec2(-1.405,  0.833));
            tireShadow += contact(p, vec2(-1.405, -0.833));

            float shadowAmount =
                0.13 * broad +
                0.19 * body +
                0.30 * underside +
                0.095 * castShadow;

            shadowAmount = 1.0 -
                (1.0 - clamp(shadowAmount, 0.0, 0.79)) *
                (1.0 - clamp(tireShadow, 0.0, 0.96));

            vec3 shaded = mix(
                floorColor,
                vec3(0.065, 0.082, 0.105),
                shadowAmount
            );

            gl_FragColor = vec4(shaded, 1.0);
        }
    `;

    const groundMat = new BABYLON.ShaderMaterial(
        "StudioFloor",
        scene,
        {
            vertexSource: groundVertex,
            fragmentSource: groundFragment
        },
        {
            attributes: ["position"],
            uniforms: ["world", "worldViewProjection"]
        }
    );

    groundMat.backFaceCulling = false;

    const ground = BABYLON.MeshBuilder.CreateGround(
        "Ground",
        {
            width: 180,
            height: 180,
            subdivisions: 1
        },
        scene
    );

    ground.position.y = 0;
    ground.material = groundMat;
    ground.isPickable = false;

    return scene;
}
