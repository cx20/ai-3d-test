(async function () {
    const canvas = document.getElementById('app');
    canvas.style.touchAction = 'none';
    canvas.style.outline = 'none';

    const device = await pc.createGraphicsDevice(canvas, {
        deviceTypes: [pc.DEVICETYPE_WEBGL2 || 'webgl2'],
        antialias: true,
        powerPreference: 'high-performance'
    });

    const options = new pc.AppOptions();
    options.graphicsDevice = device;
    const app = new pc.Application(canvas, options);
    if (!app.scene && typeof app.init === 'function') {
        const pending = app.init();
        if (pending && pending.then) await pending;
    }

    app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
    app.setCanvasResolution(pc.RESOLUTION_AUTO);
    if (app.graphicsDevice.maxPixelRatio !== undefined) {
        app.graphicsDevice.maxPixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    }
    app.scene.physicalUnits = false;
    app.scene.ambientLight = new pc.Color(0.42, 0.40, 0.38);
    if (app.scene.exposure !== undefined) app.scene.exposure = 1.05;

    function makeMat(rgb, gloss, metal, emissive) {
        const m = new pc.StandardMaterial();
        m.diffuse = new pc.Color(rgb[0], rgb[1], rgb[2]);
        m.specular = new pc.Color(0.45, 0.45, 0.45);
        m.gloss = gloss;
        m.metalness = metal;
        m.useMetalness = true;
        if (emissive) m.emissive = new pc.Color(emissive[0], emissive[1], emissive[2]);
        m.update();
        return m;
    }

    const fur = makeMat([0.90, 0.50, 0.16], 0.16, 0);
    const stripe = makeMat([0.42, 0.18, 0.06], 0.14, 0);
    const white = makeMat([0.97, 0.96, 0.94], 0.18, 0);
    const pink = makeMat([0.94, 0.56, 0.60], 0.42, 0);
    const eye = makeMat([0.20, 0.72, 0.36], 0.9, 0, [0.02, 0.05, 0.02]);
    const dark = makeMat([0.03, 0.03, 0.035], 0.7, 0);
    const catchLight = makeMat([1, 1, 1], 0.9, 0, [0.55, 0.55, 0.55]);
    const collar = makeMat([0.78, 0.07, 0.11], 0.42, 0.05);
    const bell = makeMat([1.0, 0.78, 0.28], 0.84, 0.92, [0.28, 0.16, 0.03]);
    const yarnA = makeMat([0.78, 0.18, 0.32], 0.28, 0);
    const yarnB = makeMat([0.96, 0.62, 0.68], 0.26, 0);
    const floorMat = makeMat([0.76, 0.71, 0.64], 0.1, 0);
    const rugMat = makeMat([0.52, 0.32, 0.24], 0.16, 0);
    const whiskerMat = makeMat([0.93, 0.91, 0.88], 0.2, 0);

    function add(type, x, y, z, sx, sy, sz, material, rx, ry, rz, parent, shadow) {
        const e = new pc.Entity();
        e.addComponent('render', { type: type });
        e.setLocalPosition(x, y, z);
        e.setLocalScale(sx, sy, sz);
        if (rx || ry || rz) e.setLocalEulerAngles(rx || 0, ry || 0, rz || 0);
        const mis = e.render.meshInstances;
        for (let i = 0; i < mis.length; i++) mis[i].material = material;
        e.render.castShadows = shadow !== false;
        e.render.receiveShadows = true;
        (parent || app.root).addChild(e);
        return e;
    }

    const cat = new pc.Entity('cat');
    app.root.addChild(cat);

    add('cylinder', 0, -0.02, 0, 3.4, 0.04, 3.4, floorMat, 0, 0, 0, app.root, false);
    add('cylinder', 0.02, 0.012, 0.06, 1.35, 0.025, 1.35, rugMat, 0, 0, 0, app.root, false);

    add('sphere', 0, 0.26, -0.02, 0.58, 0.36, 0.50, fur, 0, 0, 0, cat);
    add('sphere', 0, 0.44, 0.12, 0.42, 0.34, 0.38, fur, 0, 0, 0, cat);
    add('sphere', 0, 0.40, 0.28, 0.26, 0.30, 0.18, white, 0, 0, 0, cat);
    add('sphere', 0, 0.70, 0.16, 0.50, 0.46, 0.46, fur, 0, 0, 0, cat);
    add('sphere', -0.16, 0.64, 0.30, 0.14, 0.12, 0.12, fur, 0, 0, 0, cat);
    add('sphere', 0.16, 0.64, 0.30, 0.14, 0.12, 0.12, fur, 0, 0, 0, cat);
    add('sphere', 0, 0.62, 0.40, 0.20, 0.14, 0.16, white, 0, 0, 0, cat);
    add('sphere', 0, 0.64, 0.50, 0.07, 0.05, 0.055, pink, 0, 0, 0, cat);

    for (let i = 0; i < 4; i++) {
        add('sphere', 0, 0.24 + i * 0.075, -0.02 + i * 0.04, 0.60 - i * 0.05, 0.042, 0.50 - i * 0.04, stripe, 0, 0, 0, cat);
    }
    add('box', 0, 0.84, 0.36, 0.04, 0.10, 0.035, stripe, 8, 0, 0, cat);
    add('box', -0.07, 0.80, 0.35, 0.032, 0.08, 0.03, stripe, 6, 0, 20, cat);
    add('box', 0.07, 0.80, 0.35, 0.032, 0.08, 0.03, stripe, 6, 0, -20, cat);
    add('box', -0.15, 0.66, 0.36, 0.03, 0.055, 0.025, stripe, 0, 20, 70, cat, false);
    add('box', 0.15, 0.66, 0.36, 0.03, 0.055, 0.025, stripe, 0, -20, -70, cat, false);

    function side(s) {
        add('cone', s * 0.15, 0.96, 0.10, 0.16, 0.24, 0.11, fur, -10, 0, s * -24, cat);
        add('cone', s * 0.15, 0.93, 0.145, 0.09, 0.13, 0.055, pink, -10, 0, s * -24, cat);
        add('sphere', s * 0.13, 0.86, 0.12, 0.11, 0.08, 0.09, fur, 0, 0, 0, cat);
        add('sphere', s * 0.12, 0.74, 0.38, 0.11, 0.125, 0.08, eye, 0, 0, 0, cat);
        add('sphere', s * 0.12, 0.735, 0.43, 0.034, 0.072, 0.03, dark, 0, 0, 0, cat, false);
        add('sphere', s * 0.10 + 0.02, 0.78, 0.45, 0.028, 0.028, 0.02, catchLight, 0, 0, 0, cat, false);
        add('sphere', s * 0.15, 0.32, 0.16, 0.13, 0.16, 0.13, fur, 0, 0, 0, cat);
        add('sphere', s * 0.15, 0.18, 0.20, 0.11, 0.15, 0.11, fur, 0, 0, 0, cat);
        add('sphere', s * 0.15, 0.20, 0.20, 0.125, 0.03, 0.125, stripe, 0, 0, 0, cat, false);
        add('sphere', s * 0.155, 0.075, 0.28, 0.13, 0.07, 0.15, white, 0, 0, 0, cat);
        add('sphere', s * 0.155, 0.07, 0.34, 0.035, 0.02, 0.04, pink, 0, 0, 0, cat, false);
        add('sphere', s * 0.20, 0.20, -0.08, 0.20, 0.16, 0.22, fur, 0, 0, 0, cat);
        add('sphere', s * 0.22, 0.07, 0.02, 0.13, 0.065, 0.15, white, 0, 0, 0, cat);
    }
    side(-1);
    side(1);

    for (let i = 0; i < 12; i++) {
        const t = i / 11;
        const a = t * Math.PI * 0.9;
        const x = 0.04 + Math.sin(a) * 0.38;
        const z = -0.28 + (1 - Math.cos(a)) * 0.20;
        const y = 0.28 + Math.sin(t * Math.PI) * 0.18;
        const s = 0.105 * (1 - t * 0.5);
        add('sphere', x, y, z, s, s * 0.9, s, i % 2 ? stripe : fur, 0, 0, 0, cat);
    }

    for (let i = 0; i < 20; i++) {
        const a = i / 20 * Math.PI * 2;
        add('sphere', Math.sin(a) * 0.145, 0.565, 0.18 + Math.cos(a) * 0.115, 0.05, 0.042, 0.05, collar, 0, 0, 0, cat);
    }
    add('cylinder', 0, 0.51, 0.34, 0.018, 0.05, 0.018, bell, 0, 0, 0, cat);
    add('sphere', 0, 0.455, 0.40, 0.105, 0.105, 0.105, bell, 0, 0, 0, cat);
    add('box', 0, 0.455, 0.458, 0.012, 0.06, 0.012, dark, 0, 0, 0, cat, false);
    add('sphere', 0, 0.40, 0.40, 0.028, 0.028, 0.028, bell, 0, 0, 0, cat, false);

    function whisker(x, y, z, dx, dy, dz) {
        const len = Math.hypot(dx, dy, dz);
        const e = add('cylinder', x + dx * 0.5, y + dy * 0.5, z + dz * 0.5, 0.007, len, 0.007, whiskerMat, 0, 0, 0, cat, false);
        e.lookAt(x + dx, y + dy, z + dz);
        e.rotateLocal(-90, 0, 0);
    }
    [[0.05, 0.02], [0, 0], [-0.045, 0.03]].forEach(function (p) {
        whisker(0.07, 0.645 + p[0], 0.48, 0.24, p[0], p[1]);
        whisker(-0.07, 0.645 + p[0], 0.48, -0.24, p[0], p[1]);
    });

    const yx = 0.34, yy = 0.12, yz = 0.40;
    add('sphere', yx, yy, yz, 0.20, 0.20, 0.20, yarnA, 0, 0, 0, cat);
    for (let k = 0; k < 4; k++) {
        const mat = k % 2 ? yarnB : yarnA;
        const ca = Math.cos(k * 1.15), sa = Math.sin(k * 1.15);
        for (let i = 0; i < 12; i++) {
            const a = i / 12 * Math.PI * 2;
            const rx = Math.cos(a) * 0.092;
            const ry = Math.sin(a) * 0.092;
            add('sphere', yx + rx, yy + ry * ca - 0, yz + ry * sa, 0.04, 0.04, 0.04, mat, 0, 0, 0, cat, false);
        }
    }

    function lamp(ex, ey, ez, color, intensity, shadows) {
        const e = new pc.Entity();
        e.addComponent('light', {
            type: 'directional',
            color: color,
            intensity: intensity,
            castShadows: !!shadows,
            shadowBias: 0.25,
            normalOffsetBias: 0.04,
            shadowDistance: 14,
            shadowResolution: 2048
        });
        e.setEulerAngles(ex, ey, ez);
        app.root.addChild(e);
        return e;
    }
    const key = lamp(40, 28, 0, new pc.Color(1, 0.96, 0.88), 1.35, true);
    if (pc.SHADOW_PCF5 !== undefined) key.light.shadowType = pc.SHADOW_PCF5;
    lamp(12, -18, 0, new pc.Color(0.78, 0.86, 1), 0.48, false);
    lamp(18, 168, 0, new pc.Color(1, 0.86, 0.72), 0.42, false);

    const camera = new pc.Entity('camera');
    camera.addComponent('camera', {
        clearColor: new pc.Color(0.66, 0.77, 0.86),
        fov: 40,
        nearClip: 0.04,
        farClip: 40
    });
    if (pc.TONEMAP_ACES !== undefined) camera.camera.toneMapping = pc.TONEMAP_ACES;
    app.root.addChild(camera);

    const focus = new pc.Vec3(0, 0.50, 0.10);
    const camPos = new pc.Vec3();
    let yaw = 0.34;
    let pitch = 0.20;
    let zoom = 0.84;
    let dragging = false;
    let lx = 0;
    let ly = 0;

    canvas.addEventListener('pointerdown', function (e) {
        dragging = true;
        lx = e.clientX;
        ly = e.clientY;
        if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
    });
    window.addEventListener('pointermove', function (e) {
        if (!dragging) return;
        yaw -= (e.clientX - lx) * 0.005;
        pitch = Math.max(-1.15, Math.min(1.35, pitch - (e.clientY - ly) * 0.004));
        lx = e.clientX;
        ly = e.clientY;
    });
    window.addEventListener('pointerup', function () { dragging = false; });
    window.addEventListener('pointercancel', function () { dragging = false; });
    canvas.addEventListener('wheel', function (e) {
        e.preventDefault();
        const scale = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? (canvas.clientHeight || 800) : 1;
        zoom = Math.max(0.42, Math.min(2.6, zoom * Math.exp(e.deltaY * scale * 0.001)));
    }, { passive: false });
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    window.addEventListener('resize', function () { app.resizeCanvas(); });
    window.addEventListener('orientationchange', function () { app.resizeCanvas(); });

    app.on('update', function () {
        const w = canvas.clientWidth || window.innerWidth;
        const h = Math.max(1, canvas.clientHeight || window.innerHeight);
        const aspect = w / h;
        const tanV = Math.tan(camera.camera.fov * Math.PI / 360);
        const dist = 0.76 / Math.min(tanV, tanV * aspect) * 1.06 * zoom;
        const cp = Math.cos(pitch);
        camPos.set(
            focus.x + Math.sin(yaw) * cp * dist,
            focus.y + Math.sin(pitch) * dist,
            focus.z + Math.cos(yaw) * cp * dist
        );
        camera.setPosition(camPos);
        camera.lookAt(focus);
    });

    app.start();
    app.resizeCanvas();
})();
