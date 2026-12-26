// 雪だるまと小鳥。Babylon.js Playground でも createScene() 単体で実行できます。
var createScene = function () {
    const standalone = canvas.id === "renderCanvas" && document.getElementById("sky") !== null;
    const B = BABYLON,
        V = B.Vector3,
        scene = new B.Scene(engine);
    scene.useRightHandedSystem = true;
    scene.clearColor = standalone ? new B.Color4(0, 0, 0, 0) : new B.Color4(0.23, 0.4, 0.57, 1);
    const { sin, cos, PI, sqrt, abs, pow, max, min } = Math,
        TAU = PI * 2;
    const camera = new B.ArcRotateCamera("Orbit", 1.28, 1.42, 11, new V(0, 1.686, 0), scene);
    camera.attachControl(canvas, true);
    camera.panningSensibility = 0;
    camera.wheelDeltaPercentage = 0.08;
    camera.pinchDeltaPercentage = 0.006;
    camera.lowerBetaLimit = 0.18;
    camera.upperBetaLimit = 2.24;
    camera.fov = 0.44;
    camera.minZ = 0.05;
    camera.lowerRadiusLimit = 3;
    let spinning = false,
        snowing = true,
        zoom = 1,
        home = 11;
    const ui = (id) => document.getElementById(id);
    function resize() {
        const aspect = engine.getRenderWidth() / engine.getRenderHeight();
        zoom = camera.radius / home;
        home = max(5.59, 4.82 / aspect) / 2 / Math.tan(camera.fov / 2);
        camera.upperRadiusLimit = home * 1.9;
        camera.radius = home * zoom;
    }
    function spin(s) {
        spinning = s;
        if (standalone) ui("spin").setAttribute("aria-pressed", String(s));
    }
    function reset() {
        spin(false);
        camera.inertialAlphaOffset = camera.inertialBetaOffset = camera.inertialRadiusOffset = 0;
        camera.alpha = 1.28;
        camera.beta = 1.42;
        camera.radius = home;
    }
    if (standalone) {
        ui("reset").onclick = canvas.ondblclick = reset;
        ui("spin").onclick = () => spin(!spinning);
        ui("snow").onclick = () => {
            snowing = !snowing;
            ui("snow").setAttribute("aria-pressed", String(snowing));
        };
        canvas.addEventListener("pointerdown", () => spin(false));
    }
    const resizeObserver = engine.onResizeObservable.add(resize);
    scene.onDisposeObservable.add(() => engine.onResizeObservable.remove(resizeObserver));
    resize();
    reset();
    let seed = 5276;
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const add = (p, q) => p.map((x, i) => x + q[i]),
        mul = (p, k) => p.map((x) => x * k),
        sub = (p, q) => add(p, mul(q, -1)),
        cross = ([a, b, c], [x, y, z]) => [b * z - c * y, c * x - a * z, a * y - b * x],
        unit = (p) => mul(p, 1 / Math.hypot(...p));
    const rz = (a, [x, y, z]) => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a), z];
    const ry = (a, [x, y, z]) => [x * cos(a) + z * sin(a), y, z * cos(a) - x * sin(a)];
    const rgb = (hex) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const snow = "f4faff",
        cream = "fff1cc",
        red = "dd2540",
        dark = "251e2b",
        teal = "058d99",
        gold = "f8b647",
        wood = "754231";
    // Color alpha selects the surface finish, not opacity.
    // -2 head, -1 body, 0 snowbank, 1 wool, 2 gloss, 3 gold, 4 matte, 5 catchlight.
    const mat = new B.ShaderMaterial(
        "Winter light",
        scene,
        {
            vertexSource: `
precision highp float;
attribute vec3 position,normal;
attribute vec4 color;
attribute vec2 uv;
uniform mat4 worldViewProjection;
varying vec3 P,N;
varying vec4 C;
varying vec2 T;
void main(){
P=position;N=normal;C=color;T=uv;
gl_Position=worldViewProjection*vec4(position,1.);
}`,
            fragmentSource: `
precision highp float;
varying vec3 P,N;
varying vec4 C;
varying vec2 T;
uniform vec3 eye;
float hash(vec3 p){
p=fract(p*.1031);p+=dot(p,p.yzx+33.33);
return fract((p.x+p.y)*p.z);
}
void main(){
vec3 n=normalize(N),v=normalize(eye-P);
if(dot(n,v)<0.)n=-n;
vec3 l=normalize(vec3(-.58,.76,.6));
float d=dot(n,l),key=smoothstep(-.48,1.,d);
float rim=pow(1.-max(0.,dot(v,n)),3.);
float back=max(0.,dot(n,normalize(vec3(.8,.5,-.55))));
float type=C.a;
vec3 base=C.rgb;
float grain=hash(floor(P*320.))-.5;
float ao=1.;
if(type<.5){
 base+=grain*.043;
 if(type < -1.5){
  float cap=P.y-2.64+.12*P.x;
  ao*=1.-.33*smoothstep(-.18,.05,cap);
  ao*=.79+.21*smoothstep(1.82,2.09,P.y);
  ao*=1.-.42*exp(-11.*max(0.,length(P-vec3(.0,2.26,.82))-.075));
  ao*=1.-.21*exp(-22.*max(0.,length(vec3(abs(P.x),P.yz)-vec3(.306,2.39,.761))-.072));
  ao*=1.-.21*exp(-12.*max(0.,length(P-vec3(.031,2.197,.8))-.064));
 }else if(type<-.5){
  ao*=1.-.28*smoothstep(1.22,1.60,P.y);
  ao*=.78+.22*smoothstep(.02,.42,P.y);
  vec3 q=P-vec3(-.46,clamp(P.y,.68,1.7),.915);
  ao*=1.-.27*exp(-10.*max(0.,length(q)-.154));
  ao*=1.-.4*exp(-14.*max(0.,length(P-vec3(.063,1.324,.944))-.090));
  ao*=1.-.4*exp(-14.*max(0.,length(P-vec3(.063,.997,1.021))-.090));
  ao*=1.-.4*exp(-14.*max(0.,length(P-vec3(.063,.651,.984))-.090));
  ao*=1.-.32*exp(-11.*max(0.,length(vec3(abs(P.x),P.yz)-vec3(.98,1.325,.025))-.069));
 }else{
  ao*=.50+.50*smoothstep(.50,1.11,length(P.xz));
  ao*=.79+.21*smoothstep(.7,1.46,length(P.xz-vec2(.31,-.16)));
 }
}else if(type<1.5){
 float x=T.x*142.,y=T.y*46.;
 if(P.y<2.1 && P.z>.51){x=(P.x*.85+P.z*.42)*38.;y=P.y*38.;}
 float st=cos(6.283*(y-.36*abs(fract(x)-.5)*2.));
 float fade=1.-smoothstep(.21,.65,fwidth(x));
 base*=1.+(.046*st-.048*cos(6.283*x))*fade+grain*.055;
}else if(type>3.5){base+=grain*.054;}
vec3 shade=mix(vec3(.48,.59,.77),vec3(1.075,1.016,.98),key);
shade+=vec3(.15,.125,.105)*max(0.,-n.y);
shade+=vec3(.30,.40,.54)*pow(back,3.);
vec3 col=base*shade*ao;
col+=rim*vec3(.24,.34,.41)*(.35+.65*back);
if(type>1.5&&type<3.5){
 float spec=max(0.,dot(n,normalize(l+v)));
 col+=vec3(1.,.92,.78)*(.13*pow(spec,9.)+.7*pow(spec,65.));
 if(type>2.5)col+=base*.25*sin(n.y*12.+.38)+vec3(.17,.09,.012);
}
if(type>4.5)col=base;
gl_FragColor=vec4(col,1.);
}`,
        },
        { attributes: ["position", "normal", "color", "uv"], uniforms: ["worldViewProjection", "eye"] }
    );
    mat.backFaceCulling = false;
    scene.onBeforeRenderObservable.add(() => mat.setVector3("eye", camera.position));
    // Generate each surface as a closed ring of samples at successive heights.

    function surface(name, cols, rows, fn, color, type = 4) {
        const pos = [],
            norm = [],
            idx = [],
            colors = [],
            uv = [],
            col = typeof color === "string" ? rgb(color) : null;
        for (let j = 0; j <= rows; j++)
            for (let i = 0; i <= cols; i++) {
                let u = i / cols,
                    v = j / rows,
                    p = fn(u * TAU, v, j, i);
                pos.push(...p);
                colors.push(...(col || color(p, u, v, j, i)), type);
                uv.push(u, v);
                if (i < cols && j < rows) {
                    let a = j * (cols + 1) + i,
                        b = a + cols + 1;
                    idx.push(a, a + 1, b, b, a + 1, b + 1);
                }
            }
        B.VertexData.ComputeNormals(pos, idx, norm, { useRightHandedSystem: true });
        for (let j = 0; j <= rows; j++) {
            let a = j * (cols + 1) * 3,
                b = a + cols * 3;
            let n = unit(add(norm.slice(a, a + 3), norm.slice(b, b + 3)));
            if (Number.isFinite(n[0])) for (let k = 0; k < 3; k++) norm[b + k] = norm[a + k] = n[k];
        }
        let data = new B.VertexData();
        Object.assign(data, { positions: pos, normals: norm, indices: idx, colors, uvs: uv });
        const mesh = new B.Mesh(name, scene);
        data.applyToMesh(mesh);
        mesh.material = mat;
        mesh.isPickable = false;
    }
    const identity = (p) => p;
    function ball(name, center, r, color, type = 4, transform = identity, N = 28) {
        let [a, b, c] = typeof r === "number" ? [r, r, r] : r;
        surface(
            name,
            N,
            N / 2,
            (t, v) => {
                let h = (v - 0.5) * (PI - 0.0002);
                return transform(add(center, [a * sin(t) * cos(h), b * sin(h), c * cos(t) * cos(h)]));
            },
            color,
            type
        );
    }
    function lathe(name, rings, color, type = 4, tr = identity, N = 72) {
        surface(
            name,
            N,
            rings.length - 1,
            (t, v, j) => {
                let [y, r, z = r] = rings[j];
                return tr([r * sin(t), y, z * cos(t)]);
            },
            color,
            type
        );
    }
    function rod(name, a, b, r, s, color, type = 4, N = 16) {
        const y = unit(sub(b, a)),
            x = unit(cross(y, abs(y[2]) > 0.95 ? [0, 1, 0] : [0, 0, 1])),
            z = cross(x, y);
        surface(
            name,
            N,
            3,
            (t, v, j) => {
                let R = [0.0001, r, s, 0.0001][j];
                return add(j < 2 ? a : b, add(mul(x, R * sin(t)), mul(z, R * cos(t))));
            },
            color,
            type
        );
    }
    function branch(points, radii, color = wood) {
        for (let i = 0; i < points.length; i++) {
            ball("Twig joint", points[i], radii[i], color, 4, identity, 12);
            if (i) rod("Twig", points[i - 1], points[i], radii[i - 1], radii[i], color);
        }
    }
    function sparkle(name, c, r, color, angle = 0) {
        const point = (t, v) => {
            let a = (v - 0.5) * PI,
                R = r * (0.68 + 0.32 * cos(t * 4)) * cos(a);
            return add(c, ry(angle, [R * sin(t), R * cos(t), -r * 0.16 * sin(a)]));
        };
        surface(name, 24, 6, point, color, 3);
    }
    // Lacquer and brass miniature base
    lathe(
        "Midnight enamel",
        [
            [-0.335, 0.001],
            [-0.335, 1.39],
            [-0.326, 1.46],
            [-0.288, 1.516],
            [-0.25, 1.535],
            [-0.115, 1.535],
            [-0.064, 1.5],
            [-0.04, 0.001],
        ],
        "16405a",
        2,
        identity,
        128
    );
    for (let h of [-0.274, -0.112])
        lathe(
            "Brass inlay",
            [
                [h - 0.018, 1.52],
                [h - 0.014, 1.539],
                [h, 1.548],
                [h + 0.014, 1.539],
                [h + 0.018, 1.52],
            ],
            gold,
            3,
            identity,
            128
        );
    for (let i = 0; i < 40; i++) {
        let t = (TAU * i) / 40,
            p = ry(t, [0, -0.193, 1.537]);
        if (i % 2) ball("Brass stud", p, 0.017, gold, 3, identity, 10);
        else sparkle("Brass star", p, 0.059, gold, t);
    }
    lathe(
        "Drift",
        [
            [-0.1, 0.001],
            [-0.1, 1.48],
            [-0.085, 1.565],
            [-0.05, 1.63],
            [0.013, 1.65],
            [0.066, 1.616],
            [0.098, 1.544],
            [0.11, 1.43],
            [0.116, 1.22],
            [0.12, 0.95],
            [0.12, 0.72],
            [0.12, 0.44],
            [0.12, 0.001],
        ],
        snow,
        0,
        identity,
        140
    );
    for (let i = 0; i < 23; i++) {
        let t = rand() * TAU,
            d = 1.04 + 0.42 * rand(),
            r = 0.025 + 0.095 * rand();
        ball("Snow pebble", [sin(t) * d, 0.112, d * cos(t)], [r, r * 0.76, r], snow, 0, identity, 16);
    }
    // Two snowballs
    ball("Snow body", [0, 0.94, 0], [1.055, 1.008, 1.025], snow, -1, identity, 96);
    ball("Snow head", [0, 2.347, 0], [0.846, 0.797, 0.822], snow, -2, identity, 96);
    const faceZ = (x, y) => 0.822 * sqrt(1 - (x / 0.846) ** 2 - ((y - 2.347) / 0.797) ** 2);
    for (let sign of [-1, 1]) {
        let x = 0.306 * sign,
            y = 2.391,
            z = faceZ(x, y);
        ball(
            "Coal eye",
            [x, y, z],
            [0.082, 0.098, 0.051],
            dark,
            2,
            (p) => add([x, y, z], ry(sign * 0.368, sub(p, [x, y, z]))),
            36
        );
        ball("Eye light", [x - 0.016 + sign * 0.015, y + 0.034, z + 0.048], 0.019, "ffffff", 5, identity, 14);
        ball("Eye light", [x + 0.015 + sign * 0.015, y + 0.004, z + 0.05], 0.008, "edffff", 5, identity, 10);
        let cheek = [sign * 0.484, 2.222, faceZ(0.484, 2.222) - 0.006];
        ball("Blush", [0, 0, 0], [0.117, 0.063, 0.021], "ff9b92", 4, (p) =>
            add(cheek, ry(sign * 0.615, [p[0], p[1] + p[2] * -0.16, p[2] + p[1] * 0.16]))
        );
    }
    for (let i = -3; i <= 3; i++) {
        let x = 0.106 * i,
            y = 2.021 + 0.012 * i * i;
        ball("Smile", [x, y, faceZ(x, y)], 0.033 + 0.002 * abs(i), dark, 4, identity, 20);
    }
    lathe(
        "Carrot",
        [
            [0, 0.001],
            [0.004, 0.096],
            [0.044, 0.121],
            [0.084, 0.118],
            [0.105, 0.108],
            [0.114, 0.112],
            [0.2, 0.087],
            [0.214, 0.078],
            [0.224, 0.08],
            [0.32, 0.057],
            [0.4, 0.031],
            [0.424, 0.016],
            [0.43, 0.001],
        ],
        "ff741c",
        4,
        ([x, y, z]) => [-0.17 * y + x, 2.267 - z + 0.046 * y + 0.24 * y * y, 0.783 + y],
        40
    );
    // Turned wooden buttons, stitched with golden thread
    for (let y of [1.343, 1.016, 0.67]) {
        const center = [0.055, y, 1.025 * sqrt(1 - ((y - 0.94) / 1.008) ** 2) - 0.004];
        let a = y - 0.94,
            tr = ([x, h, z]) => add(center, [x, h * sin(a) - z * cos(a), h * cos(a) + z * sin(a)]);
        lathe(
            "Walnut button",
            [
                [-0.014, 0.001],
                [-0.014, 0.092],
                [0.018, 0.112],
                [0.046, 0.109],
                [0.061, 0.093],
                [0.061, 0.078],
                [0.044, 0.068],
                [0.044, 0.001],
            ],
            "5e3023",
            2,
            tr,
            36
        );
        for (let k of [-1, 1]) {
            for (let l of [-1, 1])
                ball("Button hole", tr([k * 0.032, 0.044, l * 0.032]), 0.017, dark, 4, identity, 10);
            rod(
                "Thread",
                tr([-0.032, 0.054, 0.032 * k]),
                tr([0.032, 0.054, -0.032 * k]),
                0.009,
                0.009,
                gold,
                4,
                8
            );
        }
    }

    // Nordic cap. The profile leans towards the pompom.
    const hat = (p) => add([0, 2.77, 0], rz(0.118, p));
    const crown = (t, v) => {
        let a = v * 1.57,
            r = 0.833 * pow(max(0.000001, cos(a)), 0.76) + 0.004 * cos(96 * t) * cos(a);
        return hat([sin(t) * r - 0.292 * v * v, 0.024 + 0.888 * sin(a), cos(t) * r - 0.066 * v * v]);
    };
    surface("Berry wool cap", 192, 52, crown, red, 1);
    surface(
        "Turned ribbed edge",
        384,
        24,
        (t, v) => {
            let a = TAU * v - PI,
                r = 0.825 + 0.072 * cos(a) + 0.009 * cos(64 * t);
            return hat([r * sin(t), 0.045 + 0.159 * sin(a), r * cos(t)]);
        },
        "d51e36",
        1
    );
    for (let h of [0.175, 0.454]) {
        surface(
            "Cream piping",
            192,
            8,
            (t, v) => {
                let a = TAU * v - PI;
                return add(
                    crown(t, h + 0.01 * sin(a)),
                    rz(0.118, [0.011 * sin(t) * cos(a), 0.011 * sin(a), 0.011 * cos(t) * cos(a)])
                );
            },
            cream,
            1
        );
    }
    const motif = [
        "....#....",
        ".#..#..#.",
        "..#.#.#..",
        "...###...",
        "#########",
        "...###...",
        "..#.#.#..",
        ".#..#..#.",
        "....#....",
    ];
    for (let i = 0; i < 10; i++) {
        let theta = (i * TAU) / 10;
        for (let j = 0; j < 9; j++)
            for (let k = 0; k < 9; k++) {
                if (motif[j][k] !== "#") continue;
                let t = theta + (k - 4) * 0.052,
                    v = 0.31 + (4 - j) * 0.024;
                let p = crown(t, v);
                const at = (q) =>
                    add(p, rz(0.118, ry(t, [q[0], q[1] * 0.85 + q[2] * 0.52, -q[1] * 0.52 + q[2] * 0.85])));
                ball("Snowflake stitch", [0, 0, 0.004], [0.021, 0.021, 0.011], cream, 1, at, 8);
            }
        for (let h of [0.243, 0.31, 0.377, 0.545]) {
            const p = crown(theta + PI / 10, h);
            ball("Gold stitch", p, h === 0.31 ? 0.034 : 0.02, h > 0.5 ? cream : gold, 4, identity, 10);
        }
    }
    const pom = hat([-0.327, 0.953, -0.066]);
    ball("Wool pompom", pom, 0.246, cream, 4, identity, 40);
    for (let i = 0; i < 138; i++) {
        let y = 1 - (2 * (i + 0.5)) / 138,
            r = sqrt(1 - y * y),
            t = i * 2.39996;
        ball(
            "Tuft",
            add(pom, mul([r * sin(t), y, r * cos(t)], 0.217 + rand() * 0.02)),
            0.035 + rand() * 0.024,
            cream,
            4,
            identity,
            10
        );
    }
    // Wrapped scarf and a pair of ribbon ends
    surface(
        "Scarf",
        196,
        52,
        (t, v) => {
            let a = v * TAU - PI,
                s = sin(a),
                c = cos(a),
                r = 0.747 + 0.128 * Math.sign(c) * pow(abs(c), 0.63) + 0.008 * cos(a * 7 + t * 2);
            return [
                sin(t) * r,
                1.733 + 0.196 * Math.sign(s) * pow(abs(s), 0.71) + 0.05 * sin(t - 0.12),
                cos(t) * r,
            ];
        },
        teal,
        1
    );
    function ribbon(short) {
        const path = (v) => {
            let x = short ? -0.485 - 0.382 * v : -0.363 - 0.17 * v + 0.074 * sin(PI * v * 1.4),
                y = 1.772 - v * (short ? 0.768 : 1.09),
                z =
                    1.025 * sqrt(max(0.03, 1 - (x / 1.055) ** 2 - ((y - 0.94) / 1.008) ** 2)) +
                    0.081 +
                    0.178 * pow(1 - v, 5) +
                    0.059 * pow(v, 6);
            return [x, y, z];
        };
        const tr = (p, x, z) => add(p, ry(short ? -0.76 : -0.435, rz(short ? -0.374 : -0.13, [x, 0, z])));
        for (const [i, [a, b, col]] of [
            [0, 0.69, teal],
            [0.69, 0.729, cream],
            [0.729, 0.765, teal],
            [0.765, 0.854, gold],
            [0.854, 0.89, teal],
            [0.89, 0.928, cream],
            [0.928, 1, teal],
        ].entries()) {
            surface(
                "Woven scarf",
                48,
                i ? 5 : 32,
                (t, v) => {
                    let s = sin(t),
                        c = cos(t),
                        u = a + (b - a) * (1 - v);
                    return tr(
                        path(u),
                        0.169 * Math.sign(s) * pow(abs(s), 0.49),
                        0.064 * Math.sign(c) * pow(abs(c), 0.58) + 0.009 * cos(12 * s)
                    );
                },
                col,
                1
            );
        }
        ball("Hem", [0, 0, 0], [0.168, 0.024, 0.064], teal, 1, (p) =>
            add(tr(path(1), p[0], p[2]), [0, p[1], 0])
        );
        for (let i = -4; i <= 4; i++) {
            let a = tr(path(1), i * 0.035, 0),
                b = add(a, [(short ? -0.058 : -0.026) + 0.005 * i, -0.121 - 0.026 * cos(i * 3), 0.03]);
            rod("Fringe", a, b, 0.018, 0.016, teal, 4, 10);
            ball("Fringe", b, 0.016, teal, 4, identity, 10);
        }
    }
    ribbon(true);
    ribbon(false);
    ball("Scarf knot", [-0.408, 1.692, 0.776], [0.238, 0.192, 0.169], "069ba3", 1);
    // Branches and a European robin
    branch(
        [
            [-0.794, 1.25, 0],
            [-1.19, 1.484, 0.021],
            [-1.426, 1.812, 0.05],
            [-1.535, 2.091, 0.016],
            [-1.537, 2.283, 0.036],
        ],
        [0.086, 0.069, 0.055, 0.045, 0.029]
    );
    branch(
        [
            [-1.426, 1.812, 0.05],
            [-1.69, 1.893, 0.051],
            [-1.874, 2.018, 0.034],
        ],
        [0.05, 0.043, 0.027]
    );
    branch(
        [
            [-1.53, 2.066, 0.02],
            [-1.343, 2.212, 0.048],
        ],
        [0.044, 0.027]
    );
    branch(
        [
            [0.794, 1.252, 0],
            [1.21, 1.478, 0.034],
            [1.4, 1.746, 0.053],
            [1.674, 1.785, 0.068],
            [1.904, 1.898, 0.082],
        ],
        [0.088, 0.071, 0.056, 0.048, 0.026]
    );
    branch(
        [
            [1.39, 1.74, 0.053],
            [1.292, 1.948, 0.063],
        ],
        [0.05, 0.029]
    );
    for (let x of [1.486, 1.639]) {
        rod("Foot", [x, 1.766, 0.067], [x, 1.96, 0.081], 0.016, 0.018, dark);
        rod("Toe", [x - 0.061, 1.814, 0.098], [x + 0.01, 1.811, 0.098], 0.012, 0.014, dark);
    }
    const bird = (p) => add([1.57, 2.063, 0.056], ry(0.34, p));
    const brown = "603a33",
        wing = "764137";
    ball("Tail", [0.321, -0.033, -0.02], [0.219, 0.046, 0.091], brown, 4, (p) => bird(rz(0.31, p)));
    ball("Breast", [0, -0.013, 0], [0.286, 0.237, 0.221], "ffdfad", 4, bird, 40);
    ball("Robin", [-0.09, 0.122, 0], [0.224, 0.212, 0.21], brown, 4, bird, 40);
    ball("Bib", [-0.149, 0.049, 0], [0.195, 0.193, 0.221], "fc6124", 4, bird, 40);
    for (let s of [-1, 1]) {
        ball("Wing", [0.12, 0.026, 0.155 * s], [0.211, 0.13, 0.078], wing, 4, (p) => bird(rz(0.16, p)));
        ball("Bird eye", [-0.184, 0.127, 0.197 * s], 0.032, dark, 2, bird, 20);
        ball("Bird eye light", [-0.196, 0.138, 0.223 * s], 0.009, "ffffff", 5, bird, 10);
    }
    rod("Beak", bird([-0.299, 0.091, 0]), bird([-0.436, 0.085, 0]), 0.053, 0.003, "39232a");
    // Merge the small parts for one draw call.
    const whole = B.Mesh.MergeMeshes(scene.meshes.slice(), true, true);
    whole.name = "Snowman & robin";
    whole.hasVertexAlpha = false;
    whole.isPickable = false;

    if (!standalone) return scene;
    // Layered snowfall. The front layer stays sparse so the face remains clear.
    const sky = ui("sky"),
        flakes = ui("flakes");
    const specks = Array.from({ length: 240 }, (_, i) => ({
        x: rand(),
        y: rand(),
        r: 0.21 + 0.79 * rand(),
        phase: rand() * TAU,
        front: i % 13 === 0,
    }));
    function paintSky() {
        let w = (sky.width = innerWidth),
            h = (sky.height = innerHeight);
        let ctx = sky.getContext("2d");
        for (let i = 0; i < 94; i++) {
            let x = rand() * w,
                y = rand() * h,
                r = (0.004 + 0.026 * rand()) * h;
            let g = ctx.createRadialGradient(x, y, 0, x, y, r);
            g.addColorStop(0, "#eaffff24");
            g.addColorStop(0.64, "#edffff12");
            g.addColorStop(1, "#eeffff00");
            ctx.fillStyle = g;
            ctx.fillRect(x - r, y - r, r * 2, r * 2);
        }
    }
    paintSky();
    window.addEventListener("resize", paintSky);
    const behind = document.createElement("canvas");
    sky.after(behind);
    scene.onDisposeObservable.add(() => {
        window.removeEventListener("resize", paintSky);
        behind.remove();
    });
    let elapsed = 0;
    scene.onBeforeRenderObservable.add(() => {
        const dt = min(engine.getDeltaTime(), 80) * 0.001;
        if (spinning) camera.alpha += dt * 0.39;
        if (snowing && !matchMedia("(prefers-reduced-motion: reduce)").matches) elapsed += dt;
        for (let layer of [behind, flakes]) {
            let ctx = layer.getContext("2d"),
                w = innerWidth,
                h = innerHeight;
            if (layer.width !== w || layer.height !== h) {
                layer.width = w;
                layer.height = h;
            }
            ctx.clearRect(0, 0, w, h);
            if (!snowing) continue;
            for (let p of specks.slice(0, min(240, Math.max(48, Math.ceil((w * h) / 3900))))) {
                if (p.front !== (layer === flakes)) continue;
                let x = (p.x * w + 16 * sin(elapsed * 0.49 + p.phase) + w + elapsed * 5 * p.r) % w,
                    y = ((p.y * (h + 12) + elapsed * (10 + 27 * p.r)) % (h + 12)) - 6;
                let r = p.r * (p.front ? 3.25 : 2.25);
                ctx.globalAlpha = (p.front ? 0.48 : 0.84) * (0.75 + 0.25 * cos(elapsed + p.phase));
                ctx.beginPath();
                ctx.arc(x, y, r, 0, TAU);
                ctx.fillStyle = "#fff";
                ctx.fill();
            }
        }
    });
    return scene;
};
