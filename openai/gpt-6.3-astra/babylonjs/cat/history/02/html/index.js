// Cat No.2 — 蝶を追うハチワレ
var createScene = function () {
    const B = BABYLON,
        V = B.Vector3,
        M = B.MeshBuilder,
        scene = new B.Scene(engine);
    scene.useRightHandedSystem = true;
    const rgb = (hex) => B.Color3.FromHexString("#" + hex);
    const camera = new B.ArcRotateCamera("Orbit", 1.146, 1.312, 10, new V(0, 1.007, 0), scene);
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
            (4.36 / (2 * Math.tan(camera.fov / 2))) *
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
    wash.addColorStop(0, "#78b9da");
    wash.addColorStop(1, "#fefbd6");
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, 1024, 1024);
    let seed = 509;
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
    function stick(name, a, b, r, s, color, parent) {
        const A = new V(...a),
            D = new V(...b).subtract(A);
        const m = drum(name, A.add(D.scale(0.5)).asArray(), s, r, D.length(), color, parent);
        m.rotationQuaternion = B.Quaternion.FromUnitVectorsToRef(V.Up(), D.normalize(), new B.Quaternion());
        return m;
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

    const charcoal = "29283a",
        lawn = "74ad58";
    drum("Earth", [0, -0.116, 0], 1.812, 1.656, 0.239, "8b5836");
    drum("Moss", [0, 0.018, 0], 1.793, 1.814, 0.123, lawn);
    ring("Edge", [0, 0.025, 0], 1.765, 0.106, "649855");
    shadow(0.137, 0.082, -0.122, 3.17, 2.829);
    // Crouching forequarters and raised hindquarters
    const cat = group("Kitten", [0, 0.014, 0], 0);
    cat.rotation.y = -0.191;
    const body = group("Back", [0, 0.809, -0.383], 0);
    body.parent = cat;
    body.rotation.x = 0.344;
    plush(
        "Torso",
        body,
        [0, 0, 0],
        [0.588, 0.533, 0.984],
        (x, y, z) => (y < -0.423 ? cream : charcoal),
        0.048,
        13200
    );
    for (const s of [-1, 1]) {
        plush("Thigh", cat, [s * 0.437, 0.716, -0.721], [0.319, 0.581, 0.438], charcoal, 0.046, 3700);
        paw(cat, [s * 0.465, 0.205, -0.42], cream);
        const z = s < 0 ? 1.267 : 1.022;
        const leg = group("Reaching", [s * 0.377, 0.335, 0.547]);
        leg.parent = cat;
        leg.rotation.x = 0.199;
        plush(
            "Forelimb",
            leg,
            [0, 0, 0],
            [0.188, 0.18, z - 0.434],
            (x, y, z) => (z > 0.414 ? cream : charcoal),
            0.033,
            2100
        );
        paw(cat, [s * 0.391, 0.195, z], cream, 1.102);
        shadow(s * 0.39 - 0.19 * z, 0.083, z + 0.074 * s - 0.045, 0.811, 0.751);
    }
    const head = kitten(
        [-0.189, 1.068, 0.524],
        0.133,
        -0.079,
        (x, y, z) => {
            if (z > 0 && abs(x + 0.066 * y) < 0.118 + 0.476 * clamp(0.317 - y)) return cream;
            return y < -0.783 ? cream : charcoal;
        },
        [charcoal, charcoal],
        "ffcf43"
    );
    head.rotation.x = 0.135;
    head.scaling.setAll(0.916);
    const flag = tail(
        cat,
        [
            [0, 1.015, -1.013],
            [0.189, 1.487, -1.366],
            [0.405, 1.927, -1.383],
            [0.59, 2.358, -1.135],
            [0.742, 2.514, -0.915],
            [0.914, 2.452, -0.653],
            [0.906, 2.169, -0.542],
        ],
        0.146,
        (v) => (v > 0.827 ? cream : charcoal)
    );
    // Flower patch
    function daisy(x, z, h) {
        stick("Stem", [x, 0.055, z], [x, h, z], 0.015, 0.012, "376433");
        for (let j = 0; j < 8; j++) {
            const a = (tau * j) / 8;
            const petal = ball(
                "Petal",
                [x + 0.087 * sin(a), h + 0.067 * cos(a), z + 0.041 * cos(a)],
                [0.044, 0.072, 0.035],
                "fffced"
            );
            petal.rotation.z = -a;
        }
        ball("Pollen", [x, h, z + 0.053], 0.062, "ffb70f");
    }
    daisy(1.384, 0.208, 0.476);
    daisy(1.311, 0.658, 0.296);
    daisy(-1.452, -0.14, 0.305);
    for (let j = 0; j < 45; j++) {
        const a = j * 2.4,
            r = 1.037 + random() * 0.683;
        const x = r * sin(a),
            z = r * cos(a);
        if (z > 0.71 && abs(x) < 0.95) continue;
        for (let k = -1; k <= 1; k++) {
            const leaf = ball(
                "Grass",
                [x + 0.037 * k, 0.099, z],
                [0.032, 0.069 + random() * 0.102, 0.024],
                j % 2 ? "539c46" : "a7d059"
            );
            leaf.rotation.z = -k * 0.604;
        }
    }
    // The wing pivots are on the butterfly's body.
    const butterfly = group("Butterfly", [-1.154, 0.75, 1.082], 0.189);
    butterfly.rotation.y = 0.571;
    ball("Body", [0, 0, 0], [0.032, 0.131, 0.035], "301b27", butterfly);
    const wings = [];
    for (const s of [-1, 1]) {
        line(
            "Antenna",
            [
                [0, 0.086, 0],
                [s * 0.037, 0.176, 0.01],
                [s * 0.097, 0.214, 0.012],
            ],
            0.007,
            ink,
            butterfly
        );
        ball("Tip", [s * 0.097, 0.214, 0.012], 0.016, ink, butterfly);
        const wing = group("Wing", [0, 0, 0]);
        wing.parent = butterfly;
        wings.push(wing);
        for (const [x, y, w, h, col, r] of [
            [0.143, 0.064, 0.133, 0.185, "ff8430", -0.79],
            [0.108, -0.079, 0.095, 0.109, "ffb828", 0.53],
        ]) {
            const lobe = ball("Border", [x * s, y, 0], [w, h, 0.024], "3f2033", wing);
            lobe.rotation.z = s * r;
            const fill = ball("Wing", [x * s * 0.94, y, 0.001], [w * 0.841, h * 0.819, 0.031], col, wing);
            fill.rotation.z = s * r;
            fill.material.emissiveColor = rgb(col).scale(0.5);
        }
        for (let j = 0; j < 3; j++)
            ball("Dot", [s * (0.181 + 0.031 * j), 0.195 - j * 0.041, 0.03], 0.014, "fffde1", wing);
    }
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        let t = 0;
        scene.onBeforeRenderObservable.add(() => {
            t += min(engine.getDeltaTime(), 60) * 0.001;
            wings[0].rotation.y = 0.504 + 0.48 * sin(13 * t);
            wings[1].rotation.y = -wings[0].rotation.y;
            butterfly.position.y = 0.75 + 0.083 * sin(t * 2.91);
            flag.rotation.z = 0.11 * sin(1.93 * t);
            head.rotation.x = 0.135 - 0.048 * sin(2.91 * t);
        });
    }
    return scene;
};
