(async () => {
    'use strict';

    const canvas = document.getElementById('app');
    canvas.style.display = 'block';
    canvas.style.touchAction = 'none';
    document.documentElement.style.overflow = 'hidden';
    document.body.style.margin = '0';

    const device = await pc.createGraphicsDevice(canvas, {
        deviceTypes: ['webgl2'],
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance'
    });

    const app = new pc.Application(canvas, { graphicsDevice: device });
    app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
    app.setCanvasResolution(pc.RESOLUTION_AUTO);
    app.scene.ambientLight = new pc.Color(0.72, 0.78, 0.85);
    app.scene.exposure = 1.15;
    app.scene.toneMapping = pc.TONEMAP_ACES;
    app.start();

    const car = new pc.Entity('Car');
    app.root.addChild(car);

    function material(color, options = {}) {
        const result = new pc.StandardMaterial();
        result.diffuse = new pc.Color(...color);
        result.specular = new pc.Color(
            ...(options.specular || [0.72, 0.76, 0.82])
        );
        result.shininess = options.shininess ?? 72;
        result.metalness = options.metalness ?? 0;
        result.useMetalness = true;

        if (options.emissive) {
            result.emissive = new pc.Color(...options.emissive);
            result.emissiveIntensity = options.emissiveIntensity ?? 1;
        }
        if (options.opacity !== undefined) {
            result.opacity = options.opacity;
            result.blendType = pc.BLEND_NORMAL;
            result.depthWrite = options.depthWrite ?? false;
        }
        result.cull = options.cull ?? pc.CULLFACE_NONE;
        result.update();
        return result;
    }

    const paint = material([0.54, 0.035, 0.055], {
        specular: [0.95, 0.96, 1],
        shininess: 105,
        metalness: 0.7
    });
    const paintDark = material([0.25, 0.012, 0.02], {
        shininess: 85,
        metalness: 0.65
    });
    const glass = material([0.025, 0.075, 0.105], {
        specular: [0.92, 0.96, 1],
        shininess: 125,
        metalness: 0.18
    });
    const tireMat = material([0.012, 0.014, 0.018], {
        specular: [0.12, 0.13, 0.14],
        shininess: 28
    });
    const rubberDetail = material([0.032, 0.036, 0.04], {
        specular: [0.15, 0.16, 0.18],
        shininess: 35
    });
    const metal = material([0.56, 0.62, 0.68], {
        specular: [0.95, 0.97, 1],
        shininess: 110,
        metalness: 0.9
    });
    const darkMetal = material([0.035, 0.045, 0.055], {
        specular: [0.5, 0.55, 0.62],
        shininess: 80,
        metalness: 0.8
    });
    const headlightMat = material([0.82, 0.91, 1], {
        emissive: [0.7, 0.86, 1],
        emissiveIntensity: 2.3,
        shininess: 110
    });
    const tailMat = material([0.72, 0.008, 0.012], {
        emissive: [0.95, 0.015, 0.02],
        emissiveIntensity: 1.35,
        shininess: 95
    });
    const amberMat = material([0.95, 0.29, 0.015], {
        emissive: [1, 0.23, 0.005],
        emissiveIntensity: 0.9
    });

    function calculateNormals(positions, indices) {
        const normals = new Array(positions.length).fill(0);
        for (let i = 0; i < indices.length; i += 3) {
            const ia = indices[i] * 3;
            const ib = indices[i + 1] * 3;
            const ic = indices[i + 2] * 3;
            const ab = [
                positions[ib] - positions[ia],
                positions[ib + 1] - positions[ia + 1],
                positions[ib + 2] - positions[ia + 2]
            ];
            const ac = [
                positions[ic] - positions[ia],
                positions[ic + 1] - positions[ia + 1],
                positions[ic + 2] - positions[ia + 2]
            ];
            const nx = ab[1] * ac[2] - ab[2] * ac[1];
            const ny = ab[2] * ac[0] - ab[0] * ac[2];
            const nz = ab[0] * ac[1] - ab[1] * ac[0];

            for (const vertex of [ia, ib, ic]) {
                normals[vertex] += nx;
                normals[vertex + 1] += ny;
                normals[vertex + 2] += nz;
            }
        }

        for (let i = 0; i < normals.length; i += 3) {
            const length = Math.hypot(
                normals[i],
                normals[i + 1],
                normals[i + 2]
            ) || 1;
            normals[i] /= length;
            normals[i + 1] /= length;
            normals[i + 2] /= length;
        }
        return normals;
    }

    function createMesh(positions, indices, mat, parent = car) {
        const mesh = new pc.Mesh(device);
        mesh.setPositions(positions);
        mesh.setIndices(indices);
        mesh.setNormals(calculateNormals(positions, indices));
        mesh.update(pc.PRIMITIVE_TRIANGLES);

        const entity = new pc.Entity();
        const meshInstance = new pc.MeshInstance(mesh, mat);
        entity.addComponent('render', {
            meshInstances: [meshInstance],
            castShadows: true,
            receiveShadows: true
        });
        parent.addChild(entity);
        return entity;
    }

    function primitive(type, position, scale, mat, rotation, parent = car) {
        const entity = new pc.Entity();
        entity.addComponent('render', {
            type,
            material: mat,
            castShadows: true,
            receiveShadows: true
        });
        entity.setLocalPosition(...position);
        entity.setLocalScale(...scale);
        if (rotation) entity.setLocalEulerAngles(...rotation);
        parent.addChild(entity);
        return entity;
    }

    function panel(points, mat, reverse = true) {
        if (reverse) points.reverse();
        const positions = points.flat();
        return createMesh(positions, [0, 1, 2, 0, 2, 3], mat);
    }

    function beam(a, b, thickness, mat) {
        const start = new pc.Vec3(...a);
        const end = new pc.Vec3(...b);
        const center = start.clone().add(end).mulScalar(0.5);
        const length = start.distance(end);
        const entity = primitive(
            'box',
            [center.x, center.y, center.z],
            [thickness, thickness, length],
            mat
        );
        entity.lookAt(end);
        return entity;
    }

    function loft(sections, segments, mat) {
        const positions = [];
        const indices = [];
        const rounded = n => Math.sign(n) * Math.sqrt(Math.abs(n));

        sections.forEach(([z, width, bottom, top]) => {
            const center = (bottom + top) * 0.5;
            const halfHeight = (top - bottom) * 0.5;
            for (let i = 0; i < segments; i++) {
                const angle = (i / segments) * Math.PI * 2;
                positions.push(
                    width * rounded(Math.cos(angle)),
                    center + halfHeight * rounded(Math.sin(angle)),
                    z
                );
            }
        });

        for (let ring = 0; ring < sections.length - 1; ring++) {
            for (let i = 0; i < segments; i++) {
                const next = (i + 1) % segments;
                const a = ring * segments + i;
                const b = ring * segments + next;
                const c = (ring + 1) * segments + i;
                const d = (ring + 1) * segments + next;
                indices.push(a, b, c, b, d, c);
            }
        }

        for (const ring of [0, sections.length - 1]) {
            const [z] = sections[ring];
            const centerIndex = positions.length / 3;
            positions.push(0, (sections[ring][2] + sections[ring][3]) * 0.5, z);
            for (let i = 0; i < segments; i++) {
                const next = (i + 1) % segments;
                const a = ring * segments + i;
                const b = ring * segments + next;
                if (ring === 0) indices.push(centerIndex, b, a);
                else indices.push(centerIndex, a, b);
            }
        }

        return createMesh(positions, indices, mat);
    }

    loft([
        [-2.03, 0.75, 0.44, 0.91],
        [-1.82, 0.92, 0.43, 1.02],
        [-1.25, 1.00, 0.42, 1.09],
        [-0.35, 1.02, 0.43, 1.12],
        [0.72, 1.00, 0.43, 1.08],
        [1.48, 0.97, 0.44, 1.02],
        [1.86, 0.86, 0.48, 0.93],
        [2.04, 0.76, 0.46, 0.91]
    ], 40, paint);

    panel([
        [-0.64, 1.59, -0.56],
        [0.64, 1.59, -0.56],
        [0.62, 1.60, 0.32],
        [-0.62, 1.60, 0.32]
    ], paint);

    for (const side of [-1, 1]) {
        const rearLower = [side * 0.77, 1.03, -0.98];
        const rearRoof = [side * 0.64, 1.58, -0.56];
        const midRoof = [side * 0.63, 1.60, -0.04];
        const midLower = [side * 0.82, 1.05, -0.04];
        const frontLower = [side * 0.77, 1.01, 0.91];

        panel([rearLower, rearRoof, midRoof, midLower], glass, side < 0);

        panel([
            midLower,
            midRoof,
            [side * 0.62, 1.58, 0.32],
            frontLower
        ], glass, side < 0);

        beam(rearLower, rearRoof, 0.045, paint);
        beam(rearRoof, midRoof, 0.048, paint);
        beam(midRoof, [side * 0.62, 1.58, 0.32], 0.048, paint);
        beam(midLower, midRoof, 0.052, paint);
        beam(
            [side * 0.62, 1.58, 0.32],
            frontLower,
            0.055,
            paint
        );
        beam(rearLower, midLower, 0.045, paint);
        beam(midLower, frontLower, 0.045, paint);
    }

    panel([
        [-0.62, 1.58, 0.32],
        [0.62, 1.58, 0.32],
        [0.77, 1.01, 0.91],
        [-0.77, 1.01, 0.91]
    ], glass);

    panel([
        [0.64, 1.58, -0.56],
        [-0.64, 1.58, -0.56],
        [-0.77, 1.03, -0.98],
        [0.77, 1.03, -0.98]
    ], glass);

    beam([-0.62, 1.58, 0.32], [0.62, 1.58, 0.32], 0.045, paint);
    beam([-0.64, 1.58, -0.56], [0.64, 1.58, -0.56], 0.045, paint);
    beam([-0.77, 1.01, 0.91], [0.77, 1.01, 0.91], 0.04, paintDark);

    function torus(center, major, tube, mat, radial = 12, around = 48) {
        const positions = [];
        const indices = [];
        for (let i = 0; i < around; i++) {
            const u = i / around * Math.PI * 2;
            for (let j = 0; j < radial; j++) {
                const v = j / radial * Math.PI * 2;
                positions.push(
                    center[0] + tube * Math.cos(v),
                    center[1] + (major + tube * Math.sin(v)) * Math.cos(u),
                    center[2] + (major + tube * Math.sin(v)) * Math.sin(u)
                );
            }
        }

        for (let i = 0; i < around; i++) {
            for (let j = 0; j < radial; j++) {
                const a = i * radial;
                const b = ((i + 1) % around) * radial;
                const next = (j + 1) % radial;
                indices.push(a + j, a + next, b + j, b + j, a + next, b + next);
            }
        }
        return createMesh(positions, indices, mat);
    }

    const wheelZ = [-1.33, 1.33];
    const contact = material([0, 0, 0], { opacity: 0.42, cull: pc.CULLFACE_BACK });
    for (const side of [-1, 1]) {
        for (const z of wheelZ) {
            const wheelX = side * 0.985;
            const y = 0.47;

            torus([wheelX, y, z], 0.37, 0.10, tireMat);
            torus([wheelX + side * 0.075, y, z], 0.305, 0.018, rubberDetail);
            const patch = primitive('cylinder', [wheelX, 0, z], [0.26, 0.002, 0.40], contact);
            patch.render.castShadows = false;

            primitive(
                'cylinder',
                [side * 1.025, y, z],
                [0.58, 0.11, 0.58],
                darkMetal,
                [0, 0, 90]
            );
            primitive(
                'cylinder',
                [side * 1.065, y, z],
                [0.49, 0.035, 0.49],
                metal,
                [0, 0, 90]
            );

            for (let spoke = 0; spoke < 6; spoke++) {
                const angle = spoke / 6 * Math.PI * 2;
                const start = [side * 1.095, y, z];
                const end = [
                    side * 1.095,
                    y + Math.cos(angle) * 0.22,
                    z + Math.sin(angle) * 0.22
                ];
                beam(start, end, 0.038, darkMetal);
            }

            primitive(
                'cylinder',
                [side * 1.112, y, z],
                [0.07, 0.038, 0.07],
                metal,
                [0, 0, 90]
            );

            for (let lug = 0; lug < 5; lug++) {
                const angle = lug / 5 * Math.PI * 2;
                primitive(
                    'sphere',
                    [
                        side * 1.135,
                        y + Math.cos(angle) * 0.105,
                        z + Math.sin(angle) * 0.105
                    ],
                    [0.018, 0.018, 0.018],
                    darkMetal
                );
            }

            primitive(
                'box',
                [side * 1.02, 0.62, z + 0.20],
                [0.045, 0.16, 0.075],
                paintDark
            );
        }
    }

    for (const side of [-1, 1]) {
        primitive('box', [side * 0.52, 0.77, 2.048], [0.29, 0.15, 0.035], headlightMat);
        primitive('box', [side * 0.53, 0.55, 2.058], [0.24, 0.055, 0.035], darkMetal);
        primitive('box', [side * 0.55, 0.80, -2.045], [0.27, 0.13, 0.035], tailMat);
        primitive('box', [side * 0.708, 0.79, 2.048], [0.08, 0.055, 0.035], amberMat);

        primitive('box', [side * 1.04, 1.27, 0.43], [0.18, 0.12, 0.27], paint);
        beam(
            [side * 0.73, 1.19, 0.43],
            [side * 1.04, 1.26, 0.43],
            0.045,
            darkMetal
        );

        primitive('box', [side * 0.99, 0.97, -0.28], [0.035, 0.025, 0.22], darkMetal);
    }

    primitive('box', [0, 0.60, 2.055], [0.78, 0.20, 0.04], darkMetal);
    primitive('box', [0, 0.49, 2.045], [1.20, 0.075, 0.06], paintDark);
    primitive('box', [0, 0.48, -2.035], [1.18, 0.08, 0.055], paintDark);
    primitive('box', [0, 0.93, 0.035], [0.025, 0.018, 0.055], darkMetal);
    primitive('cylinder', [-0.49, 0.43, -1.98], [0.075, 0.28, 0.075], darkMetal, [90, 0, 0]);

    const groundMat = material([0.105, 0.12, 0.14], {
        specular: [0.22, 0.24, 0.27],
        shininess: 18
    });
    const ground = primitive(
        'plane',
        [0, 0, 0],
        [80, 1, 80],
        groundMat,
        [0, 0, 0],
        app.root
    );
    ground.render.castShadows = false;

    const camera = new pc.Entity('Camera');
    camera.addComponent('camera', {
        clearColor: new pc.Color(0.075, 0.095, 0.12),
        fov: 45,
        nearClip: 0.1,
        farClip: 100
    });
    app.root.addChild(camera);

    const keyLight = new pc.Entity('KeyLight');
    keyLight.addComponent('light', {
        type: 'directional',
        color: new pc.Color(1, 0.92, 0.84),
        intensity: 3.65,
        castShadows: true,
        shadowType: pc.SHADOW_PCF3,
        shadowResolution: 1024,
        shadowBias: 0.0002,
        normalOffsetBias: 0.025,
        shadowDistance: 18
    });
    keyLight.setEulerAngles(48, 22, 0);
    app.root.addChild(keyLight);

    const fillLight = new pc.Entity('FillLight');
    fillLight.addComponent('light', {
        type: 'point',
        color: new pc.Color(0.42, 0.62, 1),
        intensity: 4.2,
        range: 16
    });
    fillLight.setPosition(-4.5, 5.5, 1.5);
    app.root.addChild(fillLight);

    const rimLight = new pc.Entity('RimLight');
    rimLight.addComponent('light', {
        type: 'point',
        color: new pc.Color(1, 0.38, 0.22),
        intensity: 3.2,
        range: 13
    });
    rimLight.setPosition(3.5, 3.0, -4.0);
    app.root.addChild(rimLight);

    const target = new pc.Vec3(0, 0.78, 0);
    let yaw = 0.58;
    let pitch = 0.24;
    let zoom = 1;
    const fitDistance = 7.1;
    let pointer = null;

    function updateCamera() {
        const distance = fitDistance * zoom;
        const cp = Math.cos(pitch);
        camera.setPosition(
            target.x + Math.sin(yaw) * cp * distance,
            target.y + Math.sin(pitch) * distance,
            target.z + Math.cos(yaw) * cp * distance
        );
        camera.lookAt(target);
    }

    function resize() {
        app.resizeCanvas();
        camera.camera.horizontalFov = canvas.clientWidth < canvas.clientHeight;
        updateCamera();
    }

    canvas.addEventListener('pointerdown', event => {
        pointer = {
            id: event.pointerId,
            x: event.clientX,
            y: event.clientY
        };
        canvas.setPointerCapture(event.pointerId);
        event.preventDefault();
    });

    canvas.addEventListener('pointermove', event => {
        if (!pointer || pointer.id !== event.pointerId) return;
        yaw -= (event.clientX - pointer.x) * 0.007;
        pitch += (event.clientY - pointer.y) * 0.006;
        pitch = Math.max(0, Math.min(0.92, pitch));
        pointer.x = event.clientX;
        pointer.y = event.clientY;
        updateCamera();
    });

    function releasePointer(event) {
        if (pointer && pointer.id === event.pointerId) pointer = null;
    }

    canvas.addEventListener('pointerup', releasePointer);
    canvas.addEventListener('pointercancel', releasePointer);
    canvas.addEventListener('wheel', event => {
        zoom *= Math.exp(event.deltaY * 0.001);
        zoom = Math.max(0.62, Math.min(2.6, zoom));
        updateCamera();
        event.preventDefault();
    }, { passive: false });

    window.addEventListener('resize', resize);
    resize();
})();
