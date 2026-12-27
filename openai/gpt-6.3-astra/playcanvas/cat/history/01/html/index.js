(() => {
    "use strict";

    const canvas = document.getElementById("app");
    Object.assign(document.documentElement.style, {
        width: "100%", height: "100%", overflow: "hidden"
    });
    Object.assign(document.body.style, {
        margin: "0", width: "100%", height: "100%",
        overflow: "hidden", background: "#b4d1cc"
    });
    Object.assign(canvas.style, {
        display: "block", width: "100%", height: "100%",
        touchAction: "none", cursor: "grab"
    });

    const app = new pc.Application(canvas, {
        graphicsDeviceOptions: {
            deviceTypes: ["webgl2"],
            antialias: true,
            alpha: false,
            powerPreference: "high-performance"
        }
    });

    app.graphicsDevice.maxPixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
    app.setCanvasResolution(pc.RESOLUTION_AUTO);
    app.start();

    const PI = Math.PI;
    const TAU = PI * 2;
    const { sin, cos, sqrt, abs, pow, exp, max, min } = Math;
    const V = (x, y, z) => new pc.Vec3(x, y, z);
    const add = (a, b) => a.clone().add(b);
    const sub = (a, b) => a.clone().sub(b);
    const mul = (a, s) => a.clone().mulScalar(s);
    const cross = (a, b) => new pc.Vec3().cross(a, b);
    const unit = a => a.clone().normalize();
    const clamp = x => min(1, max(0, x));
    const mix = (a, b, t) => a + (b - a) * t;

    function smooth(a, b, x) {
        const t = clamp((x - a) / (b - a));
        return t * t * (3 - 2 * t);
    }

    function rgb(hex) {
        return [
            ((hex >> 16) & 255) / 255,
            ((hex >> 8) & 255) / 255,
            (hex & 255) / 255
        ];
    }

    function blend(a, b, t) {
        t = clamp(t);
        return [
            mix(a[0], b[0], t),
            mix(a[1], b[1], t),
            mix(a[2], b[2], t)
        ];
    }

    function shade(c, s) {
        return [c[0] * s, c[1] * s, c[2] * s];
    }

    const ginger = rgb(0xf39a43);
    const honey = rgb(0xffbc66);
    const rust = rgb(0xab4820);
    const darkRust = rgb(0x87351c);
    const cream = rgb(0xfff4dc);
    const white = rgb(0xfffbef);
    const brown = rgb(0x53291f);
    const black = rgb(0x19151b);
    const pink = rgb(0xf18c88);
    const red = rgb(0xc92335);
    const gold = rgb(0xffbf33);

    const world = new pc.Entity("Little marmalade");
    app.root.addChild(world);

    function material(gloss = 0.25, specular = 0.08, unlit = false) {
        const m = new pc.StandardMaterial();
        m.diffuse = new pc.Color(1, 1, 1);
        m.diffuseVertexColor = true;
        m.specular = new pc.Color(specular, specular, specular);
        m.gloss = gloss;
        m.useMetalness = false;
        m.useLighting = !unlit;
        m.cull = pc.CULLFACE_NONE;
        m.update();
        return m;
    }

    const fur = material(0.2, 0.045);
    const velvet = material(0.29, 0.075);
    const eyeMat = material(0.78, 0.25);
    const metal = material(0.72, 0.54);
    const threadMat = material(0.24, 0.045);
    const glow = material(0, 0, true);

    // Parametric surfaces with smooth normals and procedural vertex colors.
    function surface(name, nu, nv, point, color, mat = fur, options = {}) {
        const positions = [];
        const normals = [];
        const colors = [];
        const indices = [];
        const stride = nu + 1;
        const closed = options.closed !== false;
        const du = 0.00035;
        const dv = 0.00035;

        for (let j = 0; j <= nv; j++) {
            const v = j / nv;
            for (let i = 0; i <= nu; i++) {
                const u = i / nu;
                const p = point(u, v);
                const vn = min(0.9998, max(0.0002, v));

                const tangentU = sub(
                    point(closed ? u + du : min(1, u + du), vn),
                    point(closed ? u - du : max(0, u - du), vn)
                );
                const tangentV = sub(
                    point(u, min(1, vn + dv)),
                    point(u, max(0, vn - dv))
                );

                const n = cross(tangentU, tangentV).normalize();
                if (options.flip) n.mulScalar(-1);

                const c = typeof color === "function" ? color(u, v, p, n) : color;
                positions.push(p.x, p.y, p.z);
                normals.push(n.x, n.y, n.z);
                colors.push(
                    Math.round(clamp(c[0]) * 255),
                    Math.round(clamp(c[1]) * 255),
                    Math.round(clamp(c[2]) * 255),
                    255
                );

                if (i < nu && j < nv) {
                    const a = j * stride + i;
                    const b = a + 1;
                    const c0 = a + stride;
                    const d = c0 + 1;
                    if (options.flip) {
                        indices.push(a, c0, b, b, c0, d);
                    } else {
                        indices.push(a, b, c0, b, d, c0);
                    }
                }
            }
        }

        const mesh = new pc.Mesh(app.graphicsDevice);
        mesh.setPositions(positions);
        mesh.setNormals(normals);
        mesh.setColors32(new Uint8Array(colors));
        mesh.setIndices(indices);
        mesh.update(pc.PRIMITIVE_TRIANGLES);

        const entity = new pc.Entity(name);
        const instance = new pc.MeshInstance(mesh, mat);
        entity.addComponent("render", {
            meshInstances: [instance],
            castShadows: options.shadow !== false,
            receiveShadows: options.receive !== false
        });
        (options.parent || world).addChild(entity);
        return entity;
    }

    function spherePoint(center, size, u, v, yaw = 0, roll = 0) {
        const a = TAU * u;
        const b = PI * (v - 0.5);
        let x = size[0] * sin(a) * cos(b);
        let y = size[1] * sin(b);
        let z = size[2] * cos(a) * cos(b);

        const xr = x * cos(roll) - y * sin(roll);
        y = x * sin(roll) + y * cos(roll);
        x = xr;

        return V(
            center[0] + x * cos(yaw) + z * sin(yaw),
            center[1] + y,
            center[2] + z * cos(yaw) - x * sin(yaw)
        );
    }

    function oval(name, center, size, color, mat = fur, opts = {}) {
        return surface(
            name, opts.nu || 48, opts.nv || 30,
            (u, v) => spherePoint(center, size, u, v, opts.yaw, opts.roll),
            color, mat, opts
        );
    }

    function spline(points) {
        const p = points.map(a => V(...a));
        return t => {
            const f = clamp(t) * (p.length - 1);
            const i = min(p.length - 2, Math.floor(f));
            const s = f - i;
            const a = p[max(0, i - 1)];
            const b = p[i];
            const c = p[i + 1];
            const d = p[min(p.length - 1, i + 2)];
            const component = k => 0.5 * (
                2 * b[k] +
                (-a[k] + c[k]) * s +
                (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * s * s +
                (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * s * s * s
            );
            return V(component("x"), component("y"), component("z"));
        };
    }

    function tube(name, path, radius, color, mat = fur, opts = {}) {
        const ref = opts.ref || V(0, 0, 1);
        const curve = Array.isArray(path) ? spline(path) : path;

        function point(u, t) {
            const p = curve(t);
            const tangent = unit(sub(
                curve(min(1, t + 0.0005)),
                curve(max(0, t - 0.0005))
            ));
            let side = cross(tangent, ref);
            if (side.lengthSq() < 0.000001) {
                side = cross(tangent, V(1, 0, 0));
            }
            side.normalize();
            const front = cross(side, tangent).normalize();
            const a = TAU * u;
            const r = typeof radius === "function" ? radius(t) : radius;
            return add(p, add(mul(side, r * sin(a)), mul(front, r * cos(a))));
        }

        return surface(
            name, opts.sides || 12, opts.steps || 36,
            point, color, mat, opts
        );
    }

    function ring(name, center, rx, ry, radius, color, mat, plane = "xy") {
        return surface(name, 16, 72, (u, v) => {
            const a = TAU * v;
            const b = TAU * u;
            const x = (rx + radius * cos(b)) * cos(a);
            const y = (ry + radius * cos(b)) * sin(a);
            const z = radius * sin(b);
            if (plane === "xz") {
                return V(center[0] + x, center[1] + z, center[2] + y);
            }
            return V(center[0] + x, center[1] + y, center[2] - z);
        }, color, mat);
    }

    function grain(p) {
        return 0.009 * sin(p.x * 113 + p.y * 71 + p.z * 39) *
            sin(p.y * 139 - p.z * 83 + p.x * 23);
    }

    function stripe(distance, width) {
        return 1 - smooth(width * 0.72, width * 1.14, abs(distance));
    }

    // Plump pear-shaped torso, with a continuous white bib.
    surface("Body", 160, 100, (u, v) => {
        const a = u * TAU;
        const b = (v - 0.5) * PI;
        const y = sin(b);
        const r = cos(b) * (1 - 0.17 * y);
        return V(
            0.975 * r * sin(a),
            1.39 + 1.30 * y,
            -0.105 + 0.83 * r * cos(a) - 0.12 * y
        );
    }, (u, v, p) => {
        const a = TAU * u;
        const front = cos(a);
        const side = abs(sin(a));
        let c = blend(ginger, honey, 0.20 + 0.17 * front);

        const bands = [
            [1.93, 0.11], [1.61, 0.125], [1.26, 0.13],
            [0.91, 0.12], [0.60, 0.085]
        ];

        for (const [height, width] of bands) {
            const h = height + 0.19 * front + 0.045 * sin(a * 4 + height);
            const mask = stripe(p.y - h, width) *
                (1 - smooth(0.24, 0.75, front));
            c = blend(c, rust, mask * 0.85);
        }

        c = blend(c, darkRust,
            stripe(sin(a), 0.135) * smooth(0.1, 0.8, -front) * 0.67);

        const bibWidth = 0.35 + 0.20 * exp(-pow((p.y - 1.74) / 0.60, 2)) +
            0.025 * sin(p.y * 17) + 0.014 * sin(p.y * 31);
        const bib = (1 - smooth(bibWidth - 0.035, bibWidth + 0.035, abs(p.x))) *
            smooth(0.28, 0.6, front);
        c = blend(c, cream, bib);
        return shade(c, 0.91 + 0.09 * smooth(0.12, 1.5, p.y) + grain(p));
    });

    // Folded hind legs.
    for (const s of [-1, 1]) {
        oval("Hind haunch", [s * 0.71, 0.76, -0.13],
            [0.54, 0.72, 0.65], (u, v, p) => {
                const a = TAU * u;
                let c = blend(ginger, honey, 0.23);
                for (const h of [0.70, 0.98, 1.23]) {
                    const k = stripe(p.y - h - 0.11 * cos(a), 0.082) *
                        smooth(0.56, 0.96, abs(p.x));
                    c = blend(c, rust, 0.78 * k);
                }
                return shade(c, 0.86 + 0.14 * v + grain(p));
            }, fur, { nu: 84, nv: 58, roll: -s * 0.17 });

        oval("Hind paw", [s * 0.91, 0.225, 0.30],
            [0.365, 0.215, 0.43], (u, v, p) => {
                return blend(cream, honey, smooth(0.27, 0.44, p.y) * 0.72);
            }, fur, { yaw: s * 0.19 });
    }

    // The tail sweeps out behind the body and curls up beside it.
    const tailPath = spline([
        [0.29, 0.68, -0.65],
        [0.84, 0.39, -0.91],
        [1.38, 0.28, -0.72],
        [1.82, 0.265, -0.29],
        [2.03, 0.31, 0.22],
        [2.00, 0.44, 0.69],
        [1.78, 0.65, 0.99],
        [1.49, 0.84, 1.02],
        [1.35, 1.09, 0.91],
        [1.42, 1.32, 0.80]
    ]);

    tube("Striped curled tail", tailPath, t => {
        const cap = sqrt(clamp((1 - t) / 0.051));
        return (0.218 + 0.048 * sin(PI * t) - 0.031 * t) * cap;
    }, (u, t, p) => {
        let c = blend(ginger, honey, 0.22);
        const wave = t * 8.2 + 0.035 * sin(TAU * u * 2 + 4 * t);
        const band = smooth(0.23, 0.56, cos(TAU * wave));
        c = blend(c, rust, 0.89 * band);
        c = blend(c, cream, smooth(0.875, 0.891, t));
        return shade(c, 0.96 + grain(p));
    }, fur, { sides: 48, steps: 180, ref: V(0.23, 1, 0.13) });

    // Forelegs and little white socks.
    for (const s of [-1, 1]) {
        surface("Foreleg", 72, 68, (u, v) => {
            const a = TAU * u;
            const b = (v - 0.5) * PI;
            const y = sin(b);
            const r = cos(b) * (1 + 0.085 * y);
            return V(
                s * (0.405 + 0.045 * y) + 0.287 * r * sin(a),
                0.965 + 0.865 * y,
                0.505 + 0.315 * r * cos(a) - 0.13 * y
            );
        }, (u, v, p) => {
            let c = blend(ginger, honey, 0.32);
            const a = TAU * u;
            for (const h of [0.81, 1.035, 1.28, 1.50]) {
                const band = stripe(p.y - h - 0.055 * cos(a + s * 0.5), 0.056);
                c = blend(c, rust, band * 0.69);
            }
            const sock = 0.59 + 0.035 * sin(a * 3 + s) + 0.012 * sin(a * 7);
            c = blend(c, white, 1 - smooth(sock - 0.03, sock + 0.035, p.y));
            return shade(c, 0.965 + grain(p));
        });

        oval("Soft front paw", [s * 0.402, 0.225, 0.795],
            [0.344, 0.219, 0.407],
            (u, v) => blend(cream, white, 0.36 + v * 0.55),
            fur, { nu: 64, nv: 36 });

        for (let k = -1; k <= 1; k++) {
            oval("Toe", [s * 0.402 + k * 0.162, 0.183,
                1.052 - abs(k) * 0.035],
                [0.146, 0.157, 0.169], white, fur,
                { nu: 30, nv: 20 });
        }

        for (const k of [-1, 1]) {
            tube("Toe crease", [
                [s * 0.402 + k * 0.081, 0.106, 1.183],
                [s * 0.402 + k * 0.082, 0.182, 1.201],
                [s * 0.402 + k * 0.087, 0.253, 1.165],
                [s * 0.402 + k * 0.094, 0.285, 1.124]
            ], t => 0.0095 * pow(sin(PI * t), 0.45),
            rgb(0xc9a889), fur, { sides: 7, steps: 14, shadow: false });
        }
    }

    // Red leather collar with a raised stitched edge.
    surface("Scarlet collar", 120, 14, (u, v) => {
        const a = TAU * u;
        const r = 1 + 0.019 * sin(PI * v);
        return V(
            0.805 * r * sin(a),
            2.115 + 0.228 * v - 0.064 * cos(a),
            0.016 + 0.783 * r * cos(a)
        );
    }, (u, v) => blend(rgb(0x98162b), red, 0.48 + 0.52 * sin(PI * v)), velvet);

    for (const edge of [0, 1]) {
        tube("Collar piping", t => {
            const a = TAU * t;
            return V(
                0.807 * sin(a),
                2.115 + edge * 0.228 - 0.064 * cos(a),
                0.016 + 0.785 * cos(a)
            );
        }, 0.018, edge ? rgb(0xff5b51) : rgb(0x971a2b), velvet,
        { ref: V(0, 1, 0), sides: 9, steps: 100 });
    }

    // Broad, round kitten head with slightly full cheeks.
    function headPoint(u, v) {
        const a = TAU * u;
        const b = PI * (v - 0.5);
        const y = sin(b);
        const cheek = 1 + 0.077 * exp(-pow((y + 0.25) / 0.39, 2));
        return V(
            1.247 * cos(b) * sin(a) * cheek,
            3.204 + 1.115 * y,
            0.13 + 1.019 * cos(b) * cos(a) *
                (1 + 0.034 * exp(-pow((y + 0.21) / 0.4, 2)))
        );
    }

    surface("Marmalade face", 240, 150, headPoint, (u, v, p) => {
        const a = TAU * u;
        const front = cos(a);
        const x = abs(p.x);
        const y = p.y;
        const f = smooth(0.18, 0.70, front);

        let c = blend(ginger, honey, 0.21 + 0.16 * front);
        c = blend(c, rgb(0xffca7c),
            0.35 * f * exp(-pow((y - 3.06) / 0.54, 2)));

        // Crown stripes flow into an M on the forehead.
        const forehead = smooth(3.32, 3.66, y);
        const mid = 0.095 + 0.13 * smooth(3.60, 4.17, y);
        const inner = stripe(x - mid, 0.054 + 0.054 * forehead) *
            smooth(3.50 + 0.14 * smooth(0.03, 0.19, x), 3.76, y);

        const outerLine = 0.39 + 0.17 * (y - 3.49) +
            0.043 * sin((y - 3.48) * 5);
        const outer = stripe(x - outerLine, 0.083 + 0.038 * forehead) *
            smooth(3.48, 3.76, y);

        const centerMark = stripe(x, 0.052 + 0.05 * forehead) *
            smooth(3.43, 3.70, y) * (1 - smooth(3.84, 4.12, y));

        const brow = stripe(y - (3.63 + 0.32 * (x - 0.25)), 0.059) *
            smooth(0.13, 0.25, x) * (1 - smooth(0.40, 0.54, x));

        c = blend(c, rust, max(inner, outer, centerMark, brow) * f * 0.93);

        // Temple and cheek stripes wrap around both sides.
        const side = smooth(0.68, 1.13, x);
        for (const [height, slope, width] of [
            [3.52, 0.25, 0.095],
            [3.21, 0.20, 0.086],
            [2.94, 0.13, 0.074],
            [2.71, 0.09, 0.058]
        ]) {
            const line = height + slope * (x - 0.82) -
                0.15 * (1 - front);
            const mask = stripe(y - line, width * (0.5 + side * 0.7)) *
                side * smooth(-0.77, 0.06, front);
            c = blend(c, rust, mask * 0.91);
        }

        const back = smooth(0.12, -0.60, front);
        const rearWave = sin(a * 6 + 0.37 * sin(y * 5));
        c = blend(c, rust,
            stripe(rearWave, 0.33) * back * smooth(2.62, 3.68, y) * 0.83);

        const chinLine = 2.60 + 0.22 * exp(-pow(x / 0.55, 2)) +
            0.045 * sin(x * 6);
        const chin = (1 - smooth(chinLine - 0.1, chinLine + 0.12, y)) * f;
        c = blend(c, cream, chin);

        const blaze = exp(-pow(x / 0.23, 2) - pow((y - 2.99) / 0.32, 2));
        c = blend(c, cream, 0.63 * blaze * f);

        return shade(c, 0.97 + 0.03 * smooth(2.25, 3.2, y) + grain(p));
    });

    // Rounded triangular ears, with recessed rose-colored inner surfaces.
    for (const s of [-1, 1]) {
        function earPoint(u, t) {
            const a = TAU * u;
            const w = 0.515 * pow(max(0, 1 - t), 0.72) *
                (1 + 0.16 * sin(PI * t));
            const d = 0.335 * pow(max(0, 1 - t), 0.68);
            const front = max(0, cos(a));
            const hollow = 0.139 * pow(front, 4) *
                pow(sin(PI * t), 0.85);
            return V(
                s * (0.765 + 0.344 * t) + w * sin(a),
                3.685 + 1.275 * t + 0.055 * cos(a) * (1 - t),
                0.044 - 0.052 * t + d * cos(a) - hollow
            );
        }

        surface("Pointed ear", 96, 76, earPoint, (u, t, p) => {
            const a = TAU * u;
            const face = cos(a);
            const innerWidth = 0.70 * smooth(0.085, 0.31, t) *
                (1 - smooth(0.79, 0.975, t));
            const mask = (1 - smooth(innerWidth - 0.06,
                innerWidth + 0.055, abs(sin(a)))) *
                smooth(0.24, 0.57, face) *
                smooth(0.12, 0.235, t) * (1 - smooth(0.86, 0.94, t));

            let c = blend(ginger, honey, 0.37 + 0.26 * face);
            const inner = blend(rgb(0xb94e53), rgb(0xffafa6),
                0.26 + 0.62 * t + 0.12 * abs(sin(a)));
            c = blend(c, inner, mask);
            c = blend(c, rust,
                smooth(0.78, 0.98, t) * 0.56 +
                smooth(0.2, -0.5, face) *
                stripe(t - 0.48 - 0.07 * sin(a), 0.06) * 0.66);
            return shade(c, 0.98 + grain(p));
        });

        for (let k = 0; k < 6; k++) {
            const t = 0.27 + k * 0.059;
            const a = s * (0.72 + 0.035 * sin(k * 5));
            const p = earPoint(a / TAU, t);
            tube("Inner ear tuft", [
                [p.x, p.y, p.z + 0.009],
                [p.x - s * 0.056, p.y + 0.046, p.z + 0.035],
                [p.x - s * (0.09 + 0.028 * cos(k)),
                    p.y + 0.10 + 0.025 * sin(k), p.z + 0.035]
            ], t0 => 0.014 * (1 - t0), cream, fur,
            { steps: 9, sides: 6, shadow: false });
        }
    }

    // Large convex eyes with dark limbal rings, green irises and catchlights.
    for (const s of [-1, 1]) {
        const yaw = s * 0.355;
        const center = [s * 0.555, 3.208, 1.067];

        function eyeLocal(x, y, z) {
            return [
                center[0] + x * cos(yaw) + z * sin(yaw),
                center[1] + y,
                center[2] + z * cos(yaw) - x * sin(yaw)
            ];
        }

        oval("Eye outline", center, [0.333, 0.364, 0.166],
            brown, velvet, { yaw, nu: 64, nv: 42 });

        oval("Emerald eye", eyeLocal(0, -0.003, 0.020),
            [0.303, 0.333, 0.177], (u, v, p) => {
                const a = TAU * u;
                const b = PI * (v - 0.5);
                const x = sin(a) * cos(b);
                const y = sin(b);
                const r = sqrt(x * x + y * y);
                const angle = Math.atan2(y, x);
                const radial = sin(angle * 37 + r * 7) *
                    sin(angle * 19 - r * 13);

                let c = blend(rgb(0x16715b), rgb(0xb9df58),
                    clamp(0.54 - y * 0.60 + 0.08 * radial));

                c = blend(c, rgb(0x285739), smooth(0.72, 0.95, r));
                c = blend(c, rgb(0x102c28), smooth(0.89, 0.99, r));

                const pupil = sqrt(
                    pow((x + s * 0.055) / 0.395, 2) +
                    pow((y - 0.035) / 0.835, 2)
                );
                c = blend(c, rgb(0x10151a), 1 - smooth(0.96, 1.04, pupil));
                return c;
            }, eyeMat, { yaw, nu: 120, nv: 88 });

        function glint(x, y, r, c) {
            const z = 0.020 + 0.177 *
                sqrt(max(0, 1 - pow(x / 0.303, 2) - pow(y / 0.333, 2)));
            oval("Eye sparkle", eyeLocal(x, y, z + 0.005),
                [r, r * 1.08, r * 0.35], c, glow,
                { yaw, nu: 24, nv: 16, shadow: false });
        }

        glint(-0.092, 0.134, 0.061, rgb(0xfffef7));
        glint(-0.014, 0.201, 0.022, white);
        glint(0.108, -0.156, 0.023, rgb(0xc9f5dd));

        // Upper eyelid.
        tube("Upper eyelid", t => {
            const a = 0.16 + t * (PI - 0.32);
            const p = eyeLocal(0.319 * cos(a), 0.349 * sin(a), 0.038);
            return V(...p);
        }, t => 0.023 * pow(sin(PI * t), 0.55),
        brown, velvet, { sides: 9, steps: 42 });

        // Small light eyebrow markings.
        tube("Eyebrow marking", [
            [s * 0.34, 3.648, 1.038],
            [s * 0.48, 3.705, 0.973],
            [s * 0.64, 3.696, 0.884]
        ], t => 0.032 * pow(sin(PI * t), 0.48),
        rgb(0xffdb97), fur, { steps: 22, sides: 9 });
    }

    // Layered white muzzle and chin.
    oval("Chin", [0, 2.532, 0.939],
        [0.395, 0.214, 0.225], cream);

    for (const s of [-1, 1]) {
        oval("Whisker pad", [s * 0.234, 2.779, 1.066],
            [0.356, 0.255, 0.225],
            (u, v, p) => shade(blend(cream, white, 0.48 + 0.38 * v),
                1 + grain(p)), fur, { nu: 64, nv: 44 });

        for (const [x, y] of [
            [0.305, 2.827], [0.397, 2.798],
            [0.353, 2.724], [0.445, 2.738]
        ]) {
            const z = 1.066 + 0.225 * sqrt(max(0,
                1 - pow((x - 0.234) / 0.356, 2) -
                pow((y - 2.779) / 0.255, 2)));
            oval("Whisker follicle", [s * x, y, z + 0.001],
                [0.017, 0.014, 0.009], rgb(0xb88159), fur,
                { nu: 14, nv: 10, shadow: false });
        }

        for (let k = 0; k < 4; k++) {
            const h = 2.815 - k * 0.055;
            const bend = 0.22 - k * 0.138;
            const reach = [1.47, 1.64, 1.57, 1.38][k];

            tube("Ivory whisker", [
                [s * 0.346, h, 1.265],
                [s * 0.565, h + bend * 0.38, 1.328],
                [s * 0.92, h + bend * 0.83, 1.365],
                [s * reach, h + bend, 1.19 - k * 0.041]
            ], t => 0.013 * pow(1 - t, 0.62) + 0.0012,
            rgb(0xfff8e4), fur, { sides: 8, steps: 37, shadow: false });
        }
    }

    // A small rounded triangular nose.
    surface("Rose nose", 48, 34, (u, v) => {
        const a = TAU * u;
        const b = (v - 0.5) * PI;
        const y = sin(b);
        return V(
            0.149 * cos(b) * sin(a) * (1 + 0.54 * y),
            2.913 + 0.106 * y,
            1.288 + 0.081 * cos(b) * cos(a)
        );
    }, (u, v) => blend(rgb(0xb94e55), pink, 0.18 + 0.82 * v), velvet);

    for (const s of [-1, 1]) {
        oval("Nostril", [s * 0.077, 2.916, 1.353],
            [0.020, 0.012, 0.008], rgb(0x933e43), velvet,
            { roll: s * 0.24, nu: 18, nv: 12, shadow: false });
    }

    tube("Philtrum", [
        [0, 2.842, 1.304],
        [0, 2.783, 1.269],
        [0, 2.734, 1.245]
    ], 0.013, brown, velvet, { sides: 8, steps: 15, shadow: false });

    for (const s of [-1, 1]) {
        tube("Little smile", [
            [0, 2.741, 1.246],
            [s * 0.075, 2.670, 1.251],
            [s * 0.161, 2.651, 1.250],
            [s * 0.247, 2.683, 1.276]
        ], t => 0.013 * (1 - 0.65 * pow(t, 3)),
        brown, velvet, { sides: 8, steps: 25, shadow: false });
    }

    // Polished brass bell and its split-ring fitting.
    ring("Bell loop", [0, 2.070, 0.876], 0.073, 0.096,
        0.023, gold, metal);

    oval("Golden bell", [0, 1.889, 0.941],
        [0.208, 0.212, 0.208], (u, v) => {
            const y = sin((v - 0.5) * PI);
            const a = TAU * u;
            let c = blend(rgb(0xb86412), gold, 0.48 + 0.48 * y);
            c = blend(c, rgb(0xffe879),
                0.61 * exp(-pow((y - 0.36) / 0.24, 2)) *
                (0.62 + 0.38 * cos(a + 0.9)));
            c = blend(c, rgb(0x9d5013),
                0.32 * exp(-pow((y + 0.37) / 0.12, 2)));
            return c;
        }, metal, { nu: 72, nv: 48 });

    ring("Bell seam", [0, 1.870, 0.941],
        0.209, 0.209, 0.014, rgb(0xffd152), metal, "xz");

    oval("Bell aperture", [0, 1.812, 1.133],
        [0.040, 0.040, 0.014], rgb(0x54301c), velvet,
        { nu: 25, nv: 16, shadow: false });

    tube("Bell slit", [
        [0, 1.810, 1.136],
        [0, 1.764, 1.110],
        [0, 1.717, 1.062],
        [0, 1.684, 0.990]
    ], 0.011, rgb(0x54301c), velvet,
    { sides: 8, steps: 18, shadow: false });

    oval("Bell glint", [-0.069, 1.982, 1.117],
        [0.035, 0.048, 0.012], rgb(0xfff4ba), glow,
        { roll: -0.44, nu: 20, nv: 14, shadow: false });

    // A wound ball of wool made from intersecting families of actual strands.
    const yarnCenter = V(-1.469, 0.502, 1.018);
    const yarnRadius = 0.478;
    const wool = [
        rgb(0xc44d72), rgb(0xe2708d), rgb(0xd85b80),
        rgb(0xee8ca1), rgb(0xb93e68), rgb(0xdf6486)
    ];

    oval("Yarn core", [yarnCenter.x, yarnCenter.y, yarnCenter.z],
        [0.477, 0.477, 0.477], (u, v) => {
            const w = sin(93 * u + 7 * sin(10 * v)) * sin(63 * v);
            return shade(rgb(0xbe4067), 0.96 + 0.05 * w);
        }, threadMat, { nu: 88, nv: 58 });

    const bundles = [
        [0.18, 0.63, 1.00],
        [1.00, 0.27, -0.24],
        [-0.57, 1.00, 0.25],
        [0.75, 0.82, 0.50],
        [-0.92, 0.37, 0.72],
        [0.20, 1.00, -0.69],
        [0.86, -0.59, 0.62]
    ];

    bundles.forEach((axis, k) => {
        const n = unit(V(...axis));
        const a = unit(cross(n, V(0, 1, 0)));
        const b = unit(cross(n, a));

        for (let j = -4; j <= 4; j++) {
            const offset = j * 0.058 + 0.018 * sin(k * 7);
            const r = yarnRadius + 0.0020 * k;
            const strand = t => {
                const theta = TAU * t;
                const h = offset + 0.012 * sin(theta * 2 + k * 1.65);
                const ringRadius = r * sqrt(1 - h * h);
                return add(yarnCenter, add(
                    mul(n, h * r),
                    add(mul(a, ringRadius * cos(theta)),
                        mul(b, ringRadius * sin(theta)))
                ));
            };

            tube("Wound wool", strand, 0.0165,
                (u, t) => {
                    const c = wool[(k * 3 + j + 12) % wool.length];
                    const twist = sin(TAU * (u * 2 + t * 42));
                    return shade(c, 0.985 + 0.035 * twist);
                }, threadMat, {
                    sides: 7, steps: 86, ref: n, shadow: false
                });
        }
    });

    const looseYarn = spline([
        [-1.814, 0.322, 1.269],
        [-1.926, 0.126, 1.368],
        [-1.820, 0.039, 1.569],
        [-1.538, 0.034, 1.714],
        [-1.179, 0.033, 1.674],
        [-0.996, 0.033, 1.493],
        [-0.769, 0.033, 1.482],
        [-0.564, 0.033, 1.662],
        [-0.270, 0.033, 1.766],
        [0.028, 0.033, 1.686],
        [0.160, 0.033, 1.529]
    ]);

    tube("Loose yarn", looseYarn, 0.025,
        (u, v) => blend(wool[0], wool[3],
            0.46 + 0.25 * sin(TAU * (u * 2 + v * 33))),
        threadMat, { ref: V(0, 1, 0), sides: 12, steps: 150 });

    oval("Yarn end", [0.160, 0.033, 1.529],
        [0.026, 0.025, 0.026], wool[1], threadMat,
        { nu: 16, nv: 10 });

    // Seamless studio floor with soft, procedurally shaded contact areas.
    const floorColor = rgb(0xb9d7d0);
    const floorFar = rgb(0x91b9b8);
    const shadowColor = rgb(0x527473);

    function contact(x, z, cx, cz, rx, rz) {
        return exp(-pow((x - cx) / rx, 2) - pow((z - cz) / rz, 2));
    }

    surface("Studio floor", 210, 210, (u, v) => {
        const map = t => {
            const q = t * 2 - 1;
            return q * (4.8 + 100 * pow(abs(q), 7));
        };
        return V(map(u), -0.006, -map(v));
    }, (u, v, p) => {
        const x = p.x;
        const z = p.z;
        const r = sqrt(x * x + z * z);
        let c = blend(floorColor, floorFar, smooth(2.2, 12, r));
        c = blend(c, rgb(0xd6e7d8),
            0.24 * contact(x, z, -1.1, 1.8, 3.4, 3.6));

        let ao = 0.28 * contact(x, z, 0.1, -0.06, 1.31, 0.90) +
            0.15 * contact(x, z, 0.5, -0.41, 1.73, 1.15);

        for (const s of [-1, 1]) {
            ao += 0.39 * contact(x, z, s * 0.40, 0.80, 0.35, 0.40);
            ao += 0.29 * contact(x, z, s * 0.91, 0.30, 0.39, 0.44);
        }

        ao += 0.54 * contact(x, z, -1.469, 1.018, 0.46, 0.41);
        ao += 0.13 * contact(x, z, -1.35, 0.86, 0.72, 0.56);

        for (let i = 1; i <= 9; i++) {
            const q = tailPath(i * 0.057);
            ao += 0.084 * contact(x, z, q.x, q.z, 0.32, 0.34);
        }

        return blend(c, shadowColor, min(0.76, ao));
    }, material(0.12, 0.015), {
        closed: false, shadow: false
    });

    // Soft key, cool fill and warm edge light.
    app.scene.ambientLight = new pc.Color(0.58, 0.61, 0.64);

    function directional(name, position, color, intensity, shadows) {
        const entity = new pc.Entity(name);
        entity.addComponent("light", {
            type: "directional",
            color: new pc.Color(...color),
            intensity,
            castShadows: shadows,
            shadowResolution: 2048,
            shadowDistance: 16,
            shadowIntensity: 0.39,
            shadowBias: 0.18,
            normalOffsetBias: 0.035,
            shadowType: pc.SHADOW_PCF3_32F,
            numCascades: 1
        });
        app.root.addChild(entity);
        entity.setPosition(...position);
        entity.lookAt(0, 1.7, 0);
        entity.rotateLocal(90, 0, 0);
        return entity;
    }

    directional("Sunlit softbox", [-4.7, 8.5, 6.1],
        [1.0, 0.89, 0.76], 1.03, true);
    directional("Cool fill", [5.2, 4.7, 4.0],
        [0.76, 0.88, 1.0], 0.47, false);
    directional("Warm rim", [2.5, 7.8, -5.3],
        [1.0, 0.83, 0.64], 0.83, false);

    const camera = new pc.Entity("Orbit camera");
    camera.addComponent("camera", {
        clearColor: new pc.Color(0.57, 0.73, 0.72),
        nearClip: 0.055,
        farClip: 160,
        fov: 31,
        horizontalFov: false
    });
    app.root.addChild(camera);

    const target = V(0.035, 2.391, 0.19);
    let yaw = 0.13;
    let pitch = 0.137;
    let zoom = 1;
    let desiredYaw = yaw;
    let desiredPitch = pitch;
    let desiredZoom = zoom;
    let baseDistance = 10;

    function resize() {
        app.resizeCanvas();
        const aspect = max(0.1, canvas.clientWidth / max(1, canvas.clientHeight));
        const halfFov = camera.camera.fov * PI / 360;
        const halfHeight = max(2.78, 2.51 / aspect);
        baseDistance = halfHeight / Math.tan(halfFov) + 0.28;
        camera.camera.farClip = max(160, baseDistance * 4);
    }

    function updateCamera() {
        const distance = baseDistance * zoom;
        const horizontal = distance * cos(pitch);
        camera.setPosition(
            target.x + horizontal * sin(yaw),
            target.y + distance * sin(pitch),
            target.z + horizontal * cos(yaw)
        );
        camera.lookAt(target);
    }

    const pointers = new Map();
    let pinchDistance = 0;

    function pointerDistance() {
        const p = Array.from(pointers.values());
        return p.length < 2 ? 0 :
            Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
    }

    canvas.addEventListener("pointerdown", e => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        canvas.setPointerCapture(e.pointerId);
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        pinchDistance = pointerDistance();
        canvas.style.cursor = "grabbing";
    });

    canvas.addEventListener("pointermove", e => {
        const previous = pointers.get(e.pointerId);
        if (!previous) return;

        const dx = e.clientX - previous.x;
        const dy = e.clientY - previous.y;
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (pointers.size === 1) {
            desiredYaw -= dx * 0.008;
            desiredPitch = min(1.33, max(-0.095, desiredPitch + dy * 0.007));
        } else {
            const d = pointerDistance();
            if (pinchDistance > 0 && d > 0) {
                desiredZoom = min(2.4, max(0.46,
                    desiredZoom * pinchDistance / d));
            }
            pinchDistance = d;
        }
    });

    function releasePointer(e) {
        pointers.delete(e.pointerId);
        pinchDistance = pointerDistance();
        if (!pointers.size) canvas.style.cursor = "grab";
    }

    canvas.addEventListener("pointerup", releasePointer);
    canvas.addEventListener("pointercancel", releasePointer);
    canvas.addEventListener("lostpointercapture", releasePointer);

    canvas.addEventListener("wheel", e => {
        e.preventDefault();
        const scale = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 600 : 1;
        desiredZoom = min(2.4, max(0.46,
            desiredZoom * exp(e.deltaY * scale * 0.00105)));
    }, { passive: false });

    canvas.addEventListener("contextmenu", e => e.preventDefault());
    window.addEventListener("resize", resize);

    resize();
    updateCamera();

    app.on("update", dt => {
        const t = 1 - exp(-16 * min(dt, 0.1));
        yaw = mix(yaw, desiredYaw, t);
        pitch = mix(pitch, desiredPitch, t);
        zoom = mix(zoom, desiredZoom, t);
        updateCamera();
    });
})();
