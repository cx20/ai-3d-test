// Cat No.5 — ティーカップの子猫
var createScene = function () {
    const B = BABYLON,
        V = B.Vector3,
        M = B.MeshBuilder,
        scene = new B.Scene(engine);
    scene.useRightHandedSystem = true;
    const rgb = (hex) => B.Color3.FromHexString("#" + hex);
    const camera = new B.ArcRotateCamera("Orbit", 1.313, 1.342, 10, new V(0, 1.249, 0), scene);
    camera.attachControl(canvas, true);
    camera.panningSensibility = 0;
    camera.wheelDeltaPercentage = 0.07;
    camera.pinchDeltaPercentage = 0.006;
    camera.fov = 0.405;
    camera.minZ = 0.05;
    camera.lowerBetaLimit = 0.14;
    camera.upperBetaLimit = 2.32;
    let distance = camera.radius;
    function fit() {
        const zoom = camera.radius / distance;
        distance =
            (4.219 / (2 * Math.tan(camera.fov / 2))) *
            Math.max(1, (0.93 * engine.getRenderHeight()) / engine.getRenderWidth());
        camera.lowerRadiusLimit = distance * 0.28;
        camera.upperRadiusLimit = distance * 2;
        camera.radius = distance * zoom;
    }
    fit();
    const resize = engine.onResizeObservable.add(fit);
    scene.onDisposeObservable.add(() => engine.onResizeObservable.remove(resize));
    const sky = new B.Layer("Sky", null, scene, true);
    const texture = (sky.texture = new B.DynamicTexture("Dusk", { width: 1024, height: 1024 }, scene, false));
    const ctx = texture.getContext(),
        wash = ctx.createLinearGradient(0, 0, 0, 1024);
    wash.addColorStop(0, "#b78cbe");
    wash.addColorStop(1, "#ffe4d5");
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, 1024, 1024);
    let seed = 746;
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    texture.update();
    const ambient = new B.HemisphericLight("Skylight", new V(0, 1, 0), scene);
    ambient.diffuse = rgb("b2c9f5");
    ambient.groundColor = rgb("61799e");
    ambient.intensity = 0.78;
    function sun(name, direction, hex, intensity) {
        const lamp = new B.DirectionalLight(name, new V(...direction), scene);
        lamp.diffuse = rgb(hex);
        lamp.intensity = intensity;
    }
    sun("Key", [0.66, -0.98, -0.65], "fff1dd", 0.46);
    sun("Edge", [-0.83, -0.4, 0.77], "cbefff", 0.34);
    const materials = new Map();
    function place(m, p, color, parent = null) {
        m.position.set(...p);
        m.parent = parent;
        if (!materials.has(color)) {
            const mat = new B.StandardMaterial(color, scene);
            mat.diffuseColor = rgb(color);
            mat.specularColor = new B.Color3(0.055, 0.055, 0.055);
            mat.specularPower = 45;
            materials.set(color, mat);
        }
        m.material = materials.get(color);
        return m;
    }
    function group(name, p, roll = 0) {
        const node = new B.TransformNode(name, scene);
        node.position.set(...p);
        node.rotation.z = roll;
        return node;
    }
    function ball(name, p, r, color, parent) {
        const m = M.CreateSphere(name, { diameter: 2, segments: 14 }, scene);
        m.scaling.set(...(typeof r === "number" ? [r, r, r] : r));
        return place(m, p, color, parent);
    }
    function drum(name, p, top, bottom, h, color, parent) {
        return place(
            M.CreateCylinder(
                name,
                { height: h, diameterTop: 2 * top, diameterBottom: 2 * bottom, tessellation: 64 },
                scene
            ),
            p,
            color,
            parent
        );
    }

    function ring(name, p, r, thickness, color, parent) {
        return place(
            M.CreateTorus(name, { diameter: 2 * r, thickness, tessellation: r < 0.4 ? 32 : 72 }, scene),
            p,
            color,
            parent
        );
    }
    function line(name, points, r, color, parent) {
        const path = B.Curve3.CreateCatmullRomSpline(
            points.map((p) => new V(...p)),
            9,
            false
        ).getPoints();
        return place(
            M.CreateTube(name, { path, radius: r, tessellation: 16, cap: B.Mesh.CAP_ALL }, scene),
            [0, 0, 0],
            color,
            parent
        );
    }
    function shadow(x, y, z, w, d) {
        const spot = M.CreateGround("Soft contact shadow", { width: w, height: d }, scene);
        spot.position.set(x, y, z);
        const mat = (spot.material = new B.StandardMaterial("Shadow", scene));
        mat.disableLighting = true;
        mat.emissiveColor = rgb("16243b");
        const tex = (mat.opacityTexture = new B.DynamicTexture("Contact", 128, scene, false));
        const c = tex.getContext(),
            g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
        g.addColorStop(0, "#000c");
        g.addColorStop(0.52, "#0006");
        g.addColorStop(1, "#0000");
        c.fillStyle = g;
        c.fillRect(0, 0, 128, 128);
        tex.hasAlpha = true;
        tex.update();
    }

    // The coat and its tapered tufts share a color field and surface normals.
    const { sin, cos, PI, sqrt, abs, pow, exp, max, min } = Math,
        tau = 2 * PI;
    const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
        sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
        mul = (p, k) => [p[0] * k, p[1] * k, p[2] * k],
        cross = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a],
        unit = (p) => mul(p, 1 / (Math.hypot(...p) || 1)),
        mix = (a, b, t) => add(mul(a, 1 - t), mul(b, t)),
        clamp = (x) => max(0, min(1, x));
    const palette = new Map();
    function dye(hex) {
        if (typeof hex !== "string") return hex;
        if (!palette.has(hex)) palette.set(hex, rgb(hex).asArray());
        return palette.get(hex);
    }
    const coatLight = new B.ShaderMaterial(
        "Felt",
        scene,
        {
            vertexSource: `
 precision highp float;
 attribute vec3 position,normal;
 attribute vec4 color;
 uniform mat4 world,worldViewProjection;
 varying vec3 P,N,C;
 void main(){
 P=vec3(world*vec4(position,1.));
 N=normalize(mat3(world)*normal);
 C=color.rgb;
 gl_Position=worldViewProjection*vec4(position,1.);
 }`,
            fragmentSource: `
 precision highp float;
 varying vec3 P,N,C;
 uniform vec3 eye;
 void main(){
 vec3 n=normalize(N),v=normalize(eye-P);
 float key=smoothstep(-.65,1.,dot(n,normalize(vec3(-.58,.88,.68))));
 float edge=pow(1.-clamp(dot(n,v),0.,1.),3.);
 float rim=max(dot(n,normalize(vec3(.66,.7,-.62))),0.);
 vec3 shade=mix(vec3(.54,.57,.72),vec3(1.11,1.027,.935),key);
 shade+=vec3(.17,.12,.086)*max(0.,-n.y)+vec3(.26,.36,.44)*pow(rim,4.);
 vec3 color=C*shade+(.07+.15*rim)*edge*vec3(.94,.92,1.);
 gl_FragColor=vec4(color,1.);
 }`,
        },
        { attributes: ["position", "normal", "color"], uniforms: ["world", "worldViewProjection", "eye"] }
    );
    coatLight.backFaceCulling = false;
    scene.onBeforeRenderObservable.add(() => coatLight.setVector3("eye", camera.position));
    function patch(name, parent, cols, rows, sample, hair = 0) {
        const positions = [],
            normals = [],
            colors = [],
            indices = [];
        function vertex(p, n, c) {
            positions.push(...p);
            normals.push(...n);
            colors.push(...c, 1);
        }
        for (let j = 0; j <= rows; j++)
            for (let i = 0; i <= cols; i++) {
                const [p, n, c] = sample(i / cols, j / rows);
                vertex(p, n, dye(c));
                if (j < rows && i < cols) {
                    const a = j * (cols + 1) + i,
                        b = a + cols + 1;
                    indices.push(a, a + 1, b, b, a + 1, b + 1);
                }
            }
        for (let k = 0; k < hair; k++) {
            const [p, n, color, flow, len] = sample(random(), random());
            const v = unit(
                add(
                    flow,
                    add(mul(n, 0.43 + random() * 0.53), [
                        random() * 0.66 - 0.33,
                        random() * 0.66 - 0.33,
                        random() * 0.66 - 0.33,
                    ])
                )
            );
            const side = mul(
                unit(cross(v, [random() - 0.5, random() - 0.5, random() - 0.5])),
                0.0035 + 0.006 * random()
            );
            const c = mul(dye(color), 0.82 + random() * 0.31);
            const a = positions.length / 3,
                start = add(p, mul(n, -0.003));
            vertex(sub(start, side), n, c);
            vertex(add(start, side), n, c);
            vertex(add(p, mul(v, len * (0.57 + random() * 0.82))), unit(add(n, mul(v, 0.19))), mul(c, 1.076));
            indices.push(a, a + 1, a + 2);
        }
        const m = new B.Mesh(name, scene),
            data = new B.VertexData();
        Object.assign(data, { positions, normals, colors, indices });
        data.applyToMesh(m);
        m.parent = parent;
        m.material = coatLight;
        m.isPickable = false;
        return m;
    }
    function plush(name, parent, origin, radii, pattern, length = 0.048, count = 4200, shape = null) {
        const [a, b, c] = radii;
        return patch(
            name,
            parent,
            count > 11000 ? 144 : count >= 2000 ? 52 : 26,
            count > 11000 ? 84 : count >= 2000 ? 32 : 16,
            (u, v) => {
                const t = u * tau,
                    y = 2 * v - 1,
                    r = sqrt(max(0, 1 - y * y)),
                    x = r * sin(t),
                    z = r * cos(t);
                const n = unit([x / a, y / b, z / c]);
                const local = shape ? shape(x, y, z) : [a * x, b * y, c * z];
                const shade = typeof pattern === "function" ? pattern(x, y, z) : pattern;
                const direction =
                    name === "Head" ? [x * 1.1, -0.75 + 1.5 * y, -0.43] : [x * 0.35, -0.94, -0.32];
                return [add(origin, local), n, shade, direction, length];
            },
            count
        );
    }
    const cream = "fff3de",
        ink = "231a28";
    function paw(parent, p, color, scale = 1) {
        const pad = group("Paw", p);
        pad.parent = parent;
        pad.scaling.setAll(scale);
        plush("Paw", pad, [0, 0.019, -0.035], [0.214, 0.155, 0.237], color, 0.031, 1250);
        for (let j = -1; j <= 1; j++)
            plush(
                "Toe",
                pad,
                [j * 0.118, -0.013, 0.116 - 0.038 * abs(j)],
                [0.092, 0.117, 0.133],
                color,
                0.021,
                270
            );
        return pad;
    }
    function tail(parent, points, width, paint) {
        const base = group("Tail", points[0]);
        base.parent = parent;
        const path = B.Curve3.CreateCatmullRomSpline(
            points.map((p) => new V(...sub(p, points[0]))),
            15,
            false
        ).getPoints();
        const last = path.length - 1,
            axes = [];
        let d = new V(0, 0, 1);
        for (let i = 0; i <= last; i++) {
            const t = path[min(i + 1, last)].subtract(path[max(0, i - 1)]).normalize();
            if (abs(V.Dot(d, t)) > 0.999) d = V.Right();
            const b = V.Cross(t, d).normalize();
            d = V.Cross(b, t).normalize();
            axes.push([t.asArray(), d.asArray(), b.asArray()]);
        }
        patch(
            "Tail fur",
            base,
            42,
            last,
            (u, v) => {
                let s = v * last,
                    i = min(last - 1, Math.floor(s)),
                    f = s - i;
                const p = mix(path[i].asArray(), path[i + 1].asArray(), f);
                const [t, a, b] = axes[i].map((ax, j) => mix(ax, axes[i + 1][j], f));
                const n = add(mul(a, cos(tau * u)), mul(b, sin(tau * u)));
                const cap = clamp((v - 0.929) / 0.071),
                    r = width * (1 - 0.19 * v) * sqrt(1 - cap * cap);
                return [add(p, mul(n, r)), unit(add(n, mul(t, cap * 3))), paint(v), t, 0.054];
            },
            9200
        );
        return base;
    }
    // Ear cups taper upwards. An inset on the front gives the warm inner ear.
    function ear(parent, s, outer) {
        patch(
            "Ear",
            parent,
            80,
            42,
            (u, v) => {
                const a = tau * u,
                    r = pow(1 - v, 0.74),
                    x = sin(a),
                    z = cos(a);
                const p = [
                    s * (0.468 + 0.238 * v) + 0.316 * r * x,
                    0.354 + 0.708 * v + 0.035 * s * x * r,
                    0.015 + 0.207 * r * z - 0.062 * v,
                ];
                const inside =
                    clamp((0.69 - abs(x)) * 16) *
                    clamp((v - 0.145) * 20) *
                    clamp((0.895 - v) * 26) *
                    (z > 0 ? 1 : 0);
                p[2] -= 0.058 * inside * r;
                const n = unit([x, 0.39 - 0.245 * x * s, z]);
                return [
                    p,
                    n,
                    mix(dye(outer), mix(dye("c36272"), dye("ffc6b6"), v), inside),
                    [0.34 * s, 1, -0.27],
                    0.033,
                ];
            },
            2300
        );
    }
    function eye(parent, s, iris, closed) {
        const x = 0.333 * s;
        if (closed) {
            const path = [];
            for (let i = -5; i <= 5; i++) {
                const f = i / 5,
                    dx = x + f * 0.133,
                    dy = -0.071 + closed * (0.047 - 0.088 * f * f);
                path.push([dx, dy, faceDepth(dx, dy) + 0.013]);
            }
            line("Eyelid", path, 0.021, ink, parent);
            return;
        }
        const center = group("Eye", [x, -0.05, faceDepth(x, -0.05) - 0.023]);
        center.parent = parent;
        center.rotation.y = s * 0.291;
        // Concentric curved bands for the limbal ring, iris and pupil.
        patch("Iris", center, 72, 44, (u, v) => {
            const x = sin(tau * u) * v,
                y = cos(tau * u) * v;
            const pupil = ((x + s * 0.058) / 0.589) ** 2 + ((y - 0.11) / 0.792) ** 2 < 1;
            const color =
                v > 0.91
                    ? "221b26"
                    : pupil
                      ? "181626"
                      : mix(dye(iris), dye("201b2b"), clamp(0.43 + y * 0.61));
            return [[0.144 * x, 0.168 * y, 0.103 * sqrt(1 - v * v)], unit([x, y, sqrt(1 - v * v)]), color];
        });
        for (const [x, y, r] of [
            [-0.048, 0.069, 0.034],
            [0.052, 0.012, 0.014],
        ]) {
            const m = ball("Catchlight", [x, y, 0.094], r, "fffeff", center);
            m.material.disableLighting = true;
            m.material.emissiveColor = B.Color3.White();
        }
    }
    function faceDepth(x, y) {
        return 0.708 * sqrt(max(0.001, 1 - (x / 0.868) ** 2 - (y / 0.735) ** 2)) + 0.015;
    }
    function kitten(p, tilt, turn, pattern, ears, iris, muzzle = cream, closed = 0) {
        const head = group("Head", p, tilt);
        head.rotation.y = turn;
        plush(
            "Head",
            head,
            [0, 0, 0],
            [0.868, 0.735, 0.708],
            (x, y, z) => {
                let c = dye(pattern(x, y, z));
                if (z > 0) {
                    const d = (abs(x) - 0.386) ** 2 + (y + 0.063) ** 2;
                    c = mul(c, 1 - 0.33 * exp(-d * 27));
                }
                return mul(c, 0.82 + 0.18 * clamp((y + 1) * 2));
            },
            0.038,
            23400,
            (x, y, z) => [0.868 * x * (1 - 0.11 * y), 0.735 * y, 0.708 * z]
        );
        for (const s of [-1, 1]) {
            ear(head, s, ears[s === 1 ? 1 : 0]);
            eye(head, s, iris, closed);
            plush("Whisker pad", head, [s * 0.109, -0.232, 0.64], [0.163, 0.124, 0.095], muzzle, 0.016, 500);
            for (let i = 0; i < 3; i++) {
                const y = -0.205 - i * 0.047;
                const pts = [
                    [s * 0.182, y, 0.724],
                    [s * 0.509, y + 0.028 - i * 0.039, 0.75],
                    [s * 0.79, y + 0.048 - i * 0.079, 0.685],
                    [s * (1.059 - 0.035 * i), y + 0.029 - i * 0.124, 0.585],
                ];
                const path = B.Curve3.CreateCatmullRomSpline(
                    pts.map((a) => new V(...a)),
                    6,
                    false
                ).getPoints();
                place(
                    M.CreateTube(
                        "Whisker",
                        {
                            path,
                            radiusFunction: (j) => 0.008 * (1 - (0.88 * j) / (path.length - 1)),
                            tessellation: 6,
                        },
                        scene
                    ),
                    [0, 0, 0],
                    "fff5e9",
                    head
                );
                ball("Freckle", [s * (0.164 + 0.023 * (i % 2)), y, 0.737], 0.012, "936159", head);
            }
            line(
                "Mouth",
                [
                    [0, -0.22, 0.744],
                    [s * 0.021, -0.263, 0.743],
                    [s * 0.074, -0.284, 0.741],
                    [s * 0.116, -0.268, 0.735],
                ],
                0.011,
                ink,
                head
            );
        }
        const nose = ball("Nose", [0, -0.183, 0.744], [0.077, 0.055, 0.042], "df7776", head);
        const pos = nose.getVerticesData("position");
        for (let i = 0; i < pos.length; i += 3) pos[i] *= 1 + pos[i + 1] * 0.548;
        nose.updateVerticesData("position", pos);
        return head;
    }

    const blue = "337797",
        aqua = "6bc7cc",
        gold = "f2ac52",
        porcelain = "fff2e2";
    function pottery(name, profile, base) {
        const m = place(
            M.CreateLathe(
                name,
                {
                    shape: profile.map(([r, y]) => new V(r, y, 0)),
                    tessellation: 100,
                    closed: false,
                    sideOrientation: B.Mesh.DOUBLESIDE,
                },
                scene
            ),
            [0, 0, 0],
            base
        );
        m.material.specularPower = 86;
        m.material.specularColor = new B.Color3(0.36, 0.36, 0.36);
        return m;
    }
    pottery(
        "Saucer",
        [
            [0, -0.084],
            [1.061, -0.084],
            [1.598, 0.029],
            [1.752, 0.134],
            [1.747, 0.186],
            [1.693, 0.192],
            [1.266, 0.048],
            [0.721, 0.038],
            [0, 0.038],
        ],
        porcelain
    );
    ring("Gilt rim", [0, 0.174, 0], 1.751, 0.024, gold);
    ring("Painted line", [0, 0.158, 0], 1.603, 0.03, blue);
    shadow(0, 0.051, 0, 2.472, 2.257);
    pottery(
        "Teacup",
        [
            [0, 0.055],
            [0.641, 0.055],
            [0.704, 0.137],
            [0.779, 0.188],
            [0.95, 0.375],
            [1.038, 0.671],
            [1.067, 1.212],
            [0.997, 1.212],
            [0.958, 0.61],
            [0.862, 0.412],
            [0, 0.21],
        ],
        blue
    );
    ring("Foot", [0, 0.098, 0], 0.658, 0.076, gold);
    ring("Rim", [0, 1.212, 0], 1.039, 0.085, porcelain);
    ring("Gold", [0, 1.153, 0], 1.064, 0.023, gold);
    ring("Stripe", [0, 0.464, 0], 0.983, 0.066, aqua);
    ring("Gold", [0, 0.391, 0], 0.96, 0.022, gold);
    line(
        "Handle",
        [
            [0.974, 0.995, 0],
            [1.357, 1.137, 0],
            [1.633, 1.034, 0],
            [1.661, 0.772, 0],
            [1.34, 0.469, 0],
            [0.934, 0.405, 0],
        ],
        0.093,
        blue
    );
    for (let i = 0; i < 18; i++) {
        const a = (i * tau) / 18,
            mark = group("Decoration", [1.046 * sin(a), 0.788, 1.046 * cos(a)]);
        mark.rotation.y = a;
        if (i % 2) {
            for (let j = -1; j <= 1; j++)
                ball("Pearl", [0, 0.104 * j, 0.009 * j], [0.025, 0.024, 0.019], gold, mark);
        } else {
            ball("Paw print", [0, -0.035, 0], [0.088, 0.068, 0.019], porcelain, mark);
            for (let j = -1; j <= 1; j++)
                ball(
                    "Print",
                    [0.076 * j, 0.072 - 0.029 * abs(j), 0.006],
                    [0.032, 0.045, 0.021],
                    porcelain,
                    mark
                );
        }
    }
    const biscuit = group("Biscuit", [0.673, 0.401, 1.119], -0.426);
    biscuit.rotation.x = 0.832;
    drum("Shortbread", [0, 0, 0], 0.319, 0.332, 0.105, "c77835", biscuit);
    for (let i = 0; i < 14; i++) {
        const angle = (tau * i) / 14;
        ball(
            "Flute",
            [0.282 * sin(angle), 0.008, 0.282 * cos(angle)],
            [0.064, 0.054, 0.064],
            "e99951",
            biscuit
        );
    }
    ball("Chocolate", [0, 0.054, 0.036], [0.122, 0.022, 0.091], "592e24", biscuit);
    for (let s of [-1, 0, 1])
        ball(
            "Chocolate",
            [s * 0.117, 0.052, -0.132 + abs(s) * 0.054],
            [0.051, 0.02, 0.065],
            "592e24",
            biscuit
        );
    // Seal point kitten, dark extremities and blue eyes
    const cocoa = "5b4147",
        soft = "ffefdc";
    plush("Body", null, [0, 1.134, -0.081], [0.827, 0.567, 0.789], soft, 0.073, 10100);
    const head = kitten(
        [-0.026, 1.947, 0.231],
        -0.127,
        0.076,
        (x, y, z) => {
            const d = Math.hypot(x * 1.084, (y + 0.147) * 1.112);
            let mask = clamp((0.92 - d + 0.044 * sin(19 * x + 3 * y)) * 3.4) * clamp(1.82 * z);
            if (z > 0) mask *= 1 - 0.285 * exp(-x * x * 57);
            return mix(dye(soft), dye(cocoa), mask);
        },
        [cocoa, cocoa],
        "46cdff",
        "d9aca0"
    );
    head.scaling.setAll(1.051);
    for (let s of [-1, 1]) {
        const foot = paw(null, [s * 0.445, 1.329, 0.947], "ad8270", 1.059);
        foot.rotation.x = 0.433;
        foot.rotation.y = s * 0.237;
    }
    tail(
        null,
        [
            [-0.671, 1.079, -0.243],
            [-0.952, 1.346, -0.158],
            [-1.24, 1.269, 0.054],
            [-1.33, 0.849, 0.243],
            [-1.349, 0.445, 0.369],
            [-1.183, 0.302, 0.592],
            [-0.958, 0.353, 0.749],
        ],
        0.151,
        (t) => mix(dye("d9b391"), dye(cocoa), clamp(1.63 * t))
    );
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        let t = 0;
        scene.onBeforeRenderObservable.add(() => {
            t += min(engine.getDeltaTime(), 60) * 0.001;
            head.rotation.z = -0.127 + 0.119 * sin(t * 1.49);
            head.rotation.y = 0.076 + 0.121 * sin(t * 0.86);
        });
    }
    return scene;
};
