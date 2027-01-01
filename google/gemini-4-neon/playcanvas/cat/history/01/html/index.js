(function () {
    'use strict';

    const canvas = document.getElementById('app');
    canvas.style.touchAction = 'none';
    canvas.style.display = 'block';

    const app = new pc.Application(canvas, {
        graphicsDeviceOptions: {
            antialias: true,
            alpha: false,
            powerPreference: 'high-performance',
            preferWebGl2: true
        }
    });

    app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
    app.setCanvasResolution(pc.RESOLUTION_AUTO);
    app.graphicsDevice.maxPixelRatio = Math.min(window.devicePixelRatio || 1, 2);

    const device = app.graphicsDevice;

    // Scene lighting & exposure
    app.scene.ambientLight = new pc.Color(0.36, 0.31, 0.28);
    app.scene.exposure = 1.12;

    // -------------------------------------------------------------------------
    // Math & procedural noise helpers
    // -------------------------------------------------------------------------
    function clamp(v, lo, hi) {
        return v < lo ? lo : (v > hi ? hi : v);
    }

    function lerp(a, b, t) {
        return a + (b - a) * t;
    }

    function smoothstep(e0, e1, x) {
        const t = clamp((x - e0) / (e1 - e0), 0, 1);
        return t * t * (3 - 2 * t);
    }

    function hash3(x, y, z) {
        const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123;
        return s - Math.floor(s);
    }

    function noise3(x, y, z) {
        const ix = Math.floor(x);
        const iy = Math.floor(y);
        const iz = Math.floor(z);
        const fx = x - ix;
        const fy = y - iy;
        const fz = z - iz;
        const ux = fx * fx * (3 - 2 * fx);
        const uy = fy * fy * (3 - 2 * fy);
        const uz = fz * fz * (3 - 2 * fz);

        const n000 = hash3(ix, iy, iz);
        const n100 = hash3(ix + 1, iy, iz);
        const n010 = hash3(ix, iy + 1, iz);
        const n110 = hash3(ix + 1, iy + 1, iz);
        const n001 = hash3(ix, iy, iz + 1);
        const n101 = hash3(ix + 1, iy, iz + 1);
        const n011 = hash3(ix, iy + 1, iz + 1);
        const n111 = hash3(ix + 1, iy + 1, iz + 1);

        const nx00 = lerp(n000, n100, ux);
        const nx10 = lerp(n010, n110, ux);
        const nx01 = lerp(n001, n101, ux);
        const nx11 = lerp(n011, n111, ux);
        const nxy0 = lerp(nx00, nx10, uy);
        const nxy1 = lerp(nx01, nx11, uy);
        return lerp(nxy0, nxy1, uz);
    }

    function fbm3(x, y, z) {
        return (
            noise3(x, y, z) * 0.55 +
            noise3(x * 2.03 + 11.3, y * 2.03 + 5.7, z * 2.03 + 2.1) * 0.30 +
            noise3(x * 4.07 + 3.1, y * 4.07 + 19.4, z * 4.07 + 8.9) * 0.15
        );
    }

    function mixColor(c0, c1, t) {
        const k = clamp(t, 0, 1);
        return [
            lerp(c0[0], c1[0], k),
            lerp(c0[1], c1[1], k),
            lerp(c0[2], c1[2], k)
        ];
    }

    // -------------------------------------------------------------------------
    // Procedural Normal Map Textures (pure Uint8Array, no Canvas 2D)
    // -------------------------------------------------------------------------
    function createNormalMap(size, heightFn, strength) {
        const heights = new Float32Array(size * size);
        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                heights[y * size + x] = heightFn(x / size, y / size);
            }
        }

        const tex = new pc.Texture(device, {
            width: size,
            height: size,
            format: pc.PIXELFORMAT_RGBA8,
            mipmaps: true,
            minFilter: pc.FILTER_LINEAR_MIPMAP_LINEAR,
            magFilter: pc.FILTER_LINEAR,
            addressU: pc.ADDRESS_REPEAT,
            addressV: pc.ADDRESS_REPEAT
        });

        const data = tex.lock();
        for (let y = 0; y < size; y++) {
            const ym = (y - 1 + size) % size;
            const yp = (y + 1) % size;
            for (let x = 0; x < size; x++) {
                const xm = (x - 1 + size) % size;
                const xp = (x + 1) % size;

                const dx = (heights[y * size + xp] - heights[y * size + xm]) * strength;
                const dy = (heights[yp * size + x] - heights[ym * size + x]) * strength;
                let nx = -dx;
                let ny = -dy;
                let nz = 1.0;
                const invLen = 1.0 / Math.sqrt(nx * nx + ny * ny + nz * nz);
                nx *= invLen;
                ny *= invLen;
                nz *= invLen;

                const idx = (y * size + x) * 4;
                data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
                data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
                data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
                data[idx + 3] = 255;
            }
        }
        tex.unlock();
        return tex;
    }

    const furNormalTex = createNormalMap(128, function (u, v) {
        const a = u * Math.PI * 2;
        const b = v * Math.PI * 2;
        const cx = Math.cos(a) * 6.0;
        const sx = Math.sin(a) * 6.0;
        const cy = Math.cos(b) * 2.2;
        const sy = Math.sin(b) * 2.2;
        const strands = fbm3(cx * 3.0, cy * 1.1, sx * 3.0 + sy * 1.1);
        const fine = Math.sin(a * 42 + strands * 5.0) * 0.25;
        return strands * 0.75 + fine * 0.25;
    }, 1.8);

    const yarnNormalTex = createNormalMap(128, function (u, v) {
        const twist = Math.sin((u * 14.0 + v * 4.0) * Math.PI * 2) * 0.55;
        const ply = Math.sin((u * 28.0 - v * 2.0) * Math.PI * 2) * 0.25;
        const fuzz = noise3(Math.cos(u * Math.PI * 2) * 10, Math.sin(u * Math.PI * 2) * 10, v * 16) * 0.2;
        return twist + ply + fuzz;
    }, 2.4);

    const rugNormalTex = createNormalMap(128, function (u, v) {
        const ring = Math.sin(v * Math.PI * 2 * 24) * 0.5;
        const weave = Math.sin(u * Math.PI * 2 * 36) * Math.cos(v * Math.PI * 2 * 24) * 0.35;
        return ring + weave;
    }, 1.3);

    // -------------------------------------------------------------------------
    // Mesh building helpers
    // -------------------------------------------------------------------------
    function buildMesh(positions, indices, uvs, colors, useTangents) {
        const normals = pc.calculateNormals(positions, indices);
        const mesh = new pc.Mesh(device);
        mesh.setPositions(positions);
        mesh.setNormals(normals);
        if (uvs) {
            mesh.setUvs(0, uvs);
        }
        if (colors) {
            mesh.setColors(colors);
        }
        if (useTangents && uvs && typeof pc.calculateTangents === 'function') {
            const tangents = pc.calculateTangents(positions, normals, uvs, indices);
            mesh.setVertexStream(pc.SEMANTIC_TANGENT, tangents, 4);
        }
        mesh.setIndices(indices);
        mesh.update();
        return mesh;
    }

    function createEntityWithMesh(name, mesh, material, parent, castShadows, receiveShadows) {
        const entity = new pc.Entity(name);
        const mi = new pc.MeshInstance(mesh, material);
        entity.addComponent('render', {
            meshInstances: [mi],
            castShadows: castShadows !== false,
            receiveShadows: receiveShadows !== false
        });
        (parent || app.root).addChild(entity);
        return entity;
    }

    // Parametric sphere-like mesh: evalFn(theta, phi, dirX, dirY, dirZ) -> { pos:[x,y,z], color:[r,g,b] }
    // phi in [0, PI] from bottom (-Y) to top (+Y), theta in [0, 2*PI]
    function createSculptedSphereMesh(uSegs, vSegs, evalFn, uvScaleU, uvScaleV, useTangents) {
        const positions = [];
        const uvs = [];
        const colors = [];
        const indices = [];

        for (let iv = 0; iv <= vSegs; iv++) {
            const v = iv / vSegs;
            const phi = v * Math.PI;
            const sinP = Math.sin(phi);
            const dy = -Math.cos(phi);

            for (let iu = 0; iu <= uSegs; iu++) {
                const u = iu / uSegs;
                const theta = u * Math.PI * 2;
                const dx = Math.sin(theta) * sinP;
                const dz = Math.cos(theta) * sinP;

                const res = evalFn(theta, phi, dx, dy, dz, u, v);
                positions.push(res.pos[0], res.pos[1], res.pos[2]);
                uvs.push(u * (uvScaleU || 1), v * (uvScaleV || 1));
                const c = res.color || [1, 1, 1];
                colors.push(c[0], c[1], c[2], 1.0);
            }
        }

        const stride = uSegs + 1;
        for (let iv = 0; iv < vSegs; iv++) {
            for (let iu = 0; iu < uSegs; iu++) {
                const a = iv * stride + iu;
                const b = a + 1;
                const c = a + stride;
                const d = c + 1;
                if (iv > 0) {
                    indices.push(a, b, c);
                }
                if (iv < vSegs - 1) {
                    indices.push(b, d, c);
                }
            }
        }

        return buildMesh(positions, indices, uvs, colors, useTangents);
    }

    // Catmull-Rom spline evaluator
    function evalCatmullRom(pts, t) {
        const n = pts.length - 1;
        const scaled = clamp(t, 0, 1) * n;
        const i = Math.min(Math.floor(scaled), n - 1);
        const f = scaled - i;

        const p0 = pts[Math.max(0, i - 1)];
        const p1 = pts[i];
        const p2 = pts[i + 1];
        const p3 = pts[Math.min(n, i + 2)];

        const f2 = f * f;
        const f3 = f2 * f;

        const out = [0, 0, 0];
        for (let k = 0; k < 3; k++) {
            out[k] = 0.5 * (
                (2 * p1[k]) +
                (-p0[k] + p2[k]) * f +
                (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * f2 +
                (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * f3
            );
        }
        return out;
    }

    // Smooth tube along spline with optional rounded end caps & custom color/radius functions
    function createTubeMesh(pts, lengthSegs, radialSegs, radiusFn, colorFn, capStart, capEnd, uvScaleU, uvScaleV, useTangents) {
        const centers = [];
        const tangents = [];
        for (let i = 0; i <= lengthSegs; i++) {
            const t = i / lengthSegs;
            centers.push(evalCatmullRom(pts, t));
        }

        for (let i = 0; i <= lengthSegs; i++) {
            const pPrev = centers[Math.max(0, i - 1)];
            const pNext = centers[Math.min(lengthSegs, i + 1)];
            const tx = pNext[0] - pPrev[0];
            const ty = pNext[1] - pPrev[1];
            const tz = pNext[2] - pPrev[2];
            const len = Math.hypot(tx, ty, tz) || 1;
            tangents.push([tx / len, ty / len, tz / len]);
        }

        // Parallel transport frames to avoid twisting
        const normals = [];
        const binormals = [];
        let ref = Math.abs(tangents[0][1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
        let nx = ref[1] * tangents[0][2] - ref[2] * tangents[0][1];
        let ny = ref[2] * tangents[0][0] - ref[0] * tangents[0][2];
        let nz = ref[0] * tangents[0][1] - ref[1] * tangents[0][0];
        let nl = Math.hypot(nx, ny, nz) || 1;
        nx /= nl; ny /= nl; nz /= nl;
        normals.push([nx, ny, nz]);
        binormals.push([
            tangents[0][1] * nz - tangents[0][2] * ny,
            tangents[0][2] * nx - tangents[0][0] * nz,
            tangents[0][0] * ny - tangents[0][1] * nx
        ]);

        for (let i = 1; i <= lengthSegs; i++) {
            const tPrev = tangents[i - 1];
            const tCur = tangents[i];
            const nPrev = normals[i - 1];

            // Project previous normal perpendicular to current tangent
            const dot = nPrev[0] * tCur[0] + nPrev[1] * tCur[1] + nPrev[2] * tCur[2];
            let x = nPrev[0] - dot * tCur[0];
            let y = nPrev[1] - dot * tCur[1];
            let z = nPrev[2] - dot * tCur[2];
            let l = Math.hypot(x, y, z);
            if (l < 1e-4) {
                const bPrev = binormals[i - 1];
                x = bPrev[0]; y = bPrev[1]; z = bPrev[2];
                l = Math.hypot(x, y, z) || 1;
            }
            x /= l; y /= l; z /= l;
            normals.push([x, y, z]);
            binormals.push([
                tCur[1] * z - tCur[2] * y,
                tCur[2] * x - tCur[0] * z,
                tCur[0] * y - tCur[1] * x
            ]);
        }

        const positions = [];
        const uvs = [];
        const colors = [];
        const indices = [];

        const stride = radialSegs + 1;
        for (let i = 0; i <= lengthSegs; i++) {
            const t = i / lengthSegs;
            const c = centers[i];
            const N = normals[i];
            const B = binormals[i];
            const T = tangents[i];
            let r = radiusFn(t);

            // Slight cap tapering at very ends if rounded caps requested
            let axialOffset = 0;
            if (capStart && i === 0) {
                r *= 0.01;
                axialOffset = -radiusFn(0.02) * 0.55;
            } else if (capEnd && i === lengthSegs) {
                r *= 0.01;
                axialOffset = radiusFn(0.98) * 0.55;
            }

            for (let j = 0; j <= radialSegs; j++) {
                const u = j / radialSegs;
                const ang = u * Math.PI * 2;
                const ca = Math.cos(ang);
                const sa = Math.sin(ang);

                const px = c[0] + T[0] * axialOffset + (N[0] * ca + B[0] * sa) * r;
                const py = c[1] + T[1] * axialOffset + (N[1] * ca + B[1] * sa) * r;
                const pz = c[2] + T[2] * axialOffset + (N[2] * ca + B[2] * sa) * r;

                positions.push(px, py, pz);
                uvs.push(u * (uvScaleU || 1), t * (uvScaleV || 1));
                const col = colorFn ? colorFn(t, ang, px, py, pz) : [1, 1, 1];
                colors.push(col[0], col[1], col[2], 1.0);
            }
        }

        for (let i = 0; i < lengthSegs; i++) {
            for (let j = 0; j < radialSegs; j++) {
                const a = i * stride + j;
                const b = a + 1;
                const c = a + stride;
                const d = c + 1;
                indices.push(a, b, c);
                indices.push(b, d, c);
            }
        }

        return buildMesh(positions, indices, uvs, colors, useTangents);
    }

    // -------------------------------------------------------------------------
    // Color palette for the orange tabby kitten
    // -------------------------------------------------------------------------
    const COL_ORANGE_MAIN = [0.87, 0.49, 0.21];
    const COL_ORANGE_LIGHT = [0.95, 0.67, 0.38];
    const COL_ORANGE_CREAM = [0.97, 0.84, 0.66];
    const COL_STRIPE_DARK = [0.54, 0.23, 0.08];
    const COL_STRIPE_MID = [0.68, 0.32, 0.12];
    const COL_WHITE_FUR = [0.97, 0.95, 0.92];
    const COL_EAR_PINK = [0.91, 0.64, 0.63];

    // -------------------------------------------------------------------------
    // Materials
    // -------------------------------------------------------------------------
    const furMat = new pc.StandardMaterial();
    furMat.diffuse = new pc.Color(1, 1, 1);
    furMat.diffuseVertexColor = true;
    furMat.useMetalness = true;
    furMat.metalness = 0.0;
    furMat.gloss = 0.20;
    furMat.normalMap = furNormalTex;
    furMat.bumpiness = 0.35;
    furMat.useSheen = true;
    furMat.sheen = new pc.Color(0.32, 0.24, 0.18);
    furMat.sheenGloss = 0.28;
    furMat.update();

    const eyeMat = new pc.StandardMaterial();
    eyeMat.diffuse = new pc.Color(1, 1, 1);
    eyeMat.diffuseVertexColor = true;
    eyeMat.useMetalness = true;
    eyeMat.metalness = 0.0;
    eyeMat.gloss = 0.94;
    eyeMat.clearCoat = 1.0;
    eyeMat.clearCoatGloss = 0.98;
    eyeMat.update();

    const eyelidMat = new pc.StandardMaterial();
    eyelidMat.diffuse = new pc.Color(0.16, 0.09, 0.06);
    eyelidMat.useMetalness = true;
    eyelidMat.metalness = 0.0;
    eyelidMat.gloss = 0.35;
    eyelidMat.update();

    const noseMat = new pc.StandardMaterial();
    noseMat.diffuse = new pc.Color(0.90, 0.52, 0.54);
    noseMat.useMetalness = true;
    noseMat.metalness = 0.0;
    noseMat.gloss = 0.72;
    noseMat.clearCoat = 0.75;
    noseMat.clearCoatGloss = 0.88;
    noseMat.update();

    const whiskerMat = new pc.StandardMaterial();
    whiskerMat.diffuse = new pc.Color(0.96, 0.94, 0.90);
    whiskerMat.useMetalness = true;
    whiskerMat.metalness = 0.0;
    whiskerMat.gloss = 0.45;
    whiskerMat.update();

    const collarMat = new pc.StandardMaterial();
    collarMat.diffuse = new pc.Color(0.76, 0.11, 0.14);
    collarMat.useMetalness = true;
    collarMat.metalness = 0.05;
    collarMat.gloss = 0.48;
    collarMat.useSheen = true;
    collarMat.sheen = new pc.Color(0.35, 0.08, 0.08);
    collarMat.sheenGloss = 0.4;
    collarMat.update();

    const goldMat = new pc.StandardMaterial();
    goldMat.diffuse = new pc.Color(0.96, 0.77, 0.28);
    goldMat.useMetalness = true;
    goldMat.metalness = 0.92;
    goldMat.gloss = 0.86;
    goldMat.update();

    const bellSlitMat = new pc.StandardMaterial();
    bellSlitMat.diffuse = new pc.Color(0.14, 0.09, 0.03);
    bellSlitMat.useMetalness = true;
    bellSlitMat.metalness = 0.3;
    bellSlitMat.gloss = 0.2;
    bellSlitMat.update();

    const yarnMat = new pc.StandardMaterial();
    yarnMat.diffuse = new pc.Color(1, 1, 1);
    yarnMat.diffuseVertexColor = true;
    yarnMat.useMetalness = true;
    yarnMat.metalness = 0.0;
    yarnMat.gloss = 0.14;
    yarnMat.normalMap = yarnNormalTex;
    yarnMat.bumpiness = 0.65;
    yarnMat.useSheen = true;
    yarnMat.sheen = new pc.Color(0.28, 0.38, 0.44);
    yarnMat.sheenGloss = 0.25;
    yarnMat.update();

    // -------------------------------------------------------------------------
    // Studio Environment: Warm Backdrop Dome & Cozy Woven Rug
    // -------------------------------------------------------------------------
    function buildEnvironment() {
        // Seamless studio backdrop dome (rendered from inside)
        const domeMesh = createSculptedSphereMesh(36, 24, function (theta, phi, dx, dy, dz) {
            const r = 16.0;
            const h = clamp(dy * 0.5 + 0.5, 0, 1);
            const warmBot = [0.91, 0.86, 0.79];
            const warmMid = [0.95, 0.91, 0.85];
            const warmTop = [0.85, 0.82, 0.78];
            const col = h < 0.52
                ? mixColor(warmBot, warmMid, h / 0.52)
                : mixColor(warmMid, warmTop, (h - 0.52) / 0.48);
            return { pos: [dx * r, dy * r, dz * r], color: col };
        }, 1, 1, false);

        const domeMat = new pc.StandardMaterial();
        domeMat.diffuse = new pc.Color(0, 0, 0);
        domeMat.emissive = new pc.Color(0.95, 0.93, 0.90);
        domeMat.emissiveVertexColor = true;
        domeMat.useLighting = false;
        domeMat.cull = pc.CULLFACE_FRONT;
        domeMat.update();
        createEntityWithMesh('StudioDome', domeMesh, domeMat, app.root, false, false);

        // Seamless floor plane
        const floorPos = [];
        const floorUvs = [];
        const floorCols = [];
        const floorIdx = [];
        const rings = 18;
        const segs = 48;
        const maxR = 14.0;
        for (let ir = 0; ir <= rings; ir++) {
            const frac = ir / rings;
            const r = frac * frac * maxR;
            const fade = smoothstep(0.08, 0.75, frac);
            const col = mixColor([0.92, 0.87, 0.80], [0.91, 0.86, 0.79], fade);
            for (let is = 0; is <= segs; is++) {
                const a = (is / segs) * Math.PI * 2;
                floorPos.push(Math.sin(a) * r, -0.004, Math.cos(a) * r);
                floorUvs.push(is / segs * 6, frac * 6);
                floorCols.push(col[0], col[1], col[2], 1);
            }
        }
        for (let ir = 0; ir < rings; ir++) {
            for (let is = 0; is < segs; is++) {
                const a = ir * (segs + 1) + is;
                const b = a + 1;
                const c = a + (segs + 1);
                const d = c + 1;
                floorIdx.push(a, c, b);
                floorIdx.push(b, c, d);
            }
        }
        const floorMesh = buildMesh(floorPos, floorIdx, floorUvs, floorCols, false);
        const floorMat = new pc.StandardMaterial();
        floorMat.diffuse = new pc.Color(1, 1, 1);
        floorMat.diffuseVertexColor = true;
        floorMat.useMetalness = true;
        floorMat.metalness = 0.0;
        floorMat.gloss = 0.12;
        floorMat.update();
        createEntityWithMesh('Floor', floorMesh, floorMat, app.root, false, true);

        // Cozy circular braided rug under the kitten & yarn ball
        const rugPos = [];
        const rugUvs = [];
        const rugCols = [];
        const rugIdx = [];
        const rRings = 22;
        const rSegs = 64;
        const rugRadius = 0.86;
        for (let ir = 0; ir <= rRings; ir++) {
            const frac = ir / rRings;
            const r = frac * rugRadius;
            // Beveled soft edge
            const edgeDrop = smoothstep(0.90, 1.0, frac);
            const y = (1.0 - edgeDrop) * 0.011 - 0.003;

            const ringStripe = Math.sin(frac * Math.PI * 16) * 0.5 + 0.5;
            let col = mixColor([0.89, 0.84, 0.76], [0.84, 0.78, 0.69], ringStripe * 0.45);
            // Warm terracotta/oatmeal border band
            const border1 = smoothstep(0.79, 0.82, frac) * (1.0 - smoothstep(0.87, 0.90, frac));
            col = mixColor(col, [0.76, 0.64, 0.54], border1 * 0.55);

            for (let is = 0; is <= rSegs; is++) {
                const a = (is / rSegs) * Math.PI * 2;
                const wx = Math.sin(a) * r;
                const wz = Math.cos(a) * r;
                const n = (noise3(wx * 12, 0.5, wz * 12) - 0.5) * 0.025;
                rugPos.push(wx, y, wz);
                rugUvs.push(is / rSegs * 4, frac * 4);
                rugCols.push(clamp(col[0] + n, 0, 1), clamp(col[1] + n, 0, 1), clamp(col[2] + n, 0, 1), 1);
            }
        }
        for (let ir = 0; ir < rRings; ir++) {
            for (let is = 0; is < rSegs; is++) {
                const a = ir * (rSegs + 1) + is;
                const b = a + 1;
                const c = a + (rSegs + 1);
                const d = c + 1;
                rugIdx.push(a, c, b);
                rugIdx.push(b, c, d);
            }
        }
        const rugMesh = buildMesh(rugPos, rugIdx, rugUvs, rugCols, true);
        const rugMat = new pc.StandardMaterial();
        rugMat.diffuse = new pc.Color(1, 1, 1);
        rugMat.diffuseVertexColor = true;
        rugMat.useMetalness = true;
        rugMat.metalness = 0.0;
        rugMat.gloss = 0.10;
        rugMat.normalMap = rugNormalTex;
        rugMat.bumpiness = 0.45;
        rugMat.useSheen = true;
        rugMat.sheen = new pc.Color(0.24, 0.21, 0.18);
        rugMat.sheenGloss = 0.2;
        rugMat.update();
        createEntityWithMesh('CozyRug', rugMesh, rugMat, app.root, false, true);
    }

    // -------------------------------------------------------------------------
    // Build the Sitting Orange Tabby Kitten
    // -------------------------------------------------------------------------
    const kittenRoot = new pc.Entity('KittenRoot');
    kittenRoot.setLocalPosition(0, 0.008, 0);
    app.root.addChild(kittenRoot);

    const animParts = {
        body: null,
        headPivot: null,
        leftEar: null,
        rightEar: null,
        tailPivot: null,
        leftEyelid: null,
        rightEyelid: null
    };

    // 1. Torso / Sitting Body
    function buildTorso() {
        const torsoMesh = createSculptedSphereMesh(52, 44, function (theta, phi, dx, dy, dz) {
            // Normalized height 0 (bottom) to 1 (top)
            const h = dy * 0.5 + 0.5;

            // Pear-shaped sitting profile: wider at lower haunches, gently tapered toward shoulders
            let rx = lerp(0.255, 0.145, Math.pow(h, 0.85));
            let rz = lerp(0.275, 0.145, Math.pow(h, 0.82));

            // Flatten base slightly where kitten sits on floor
            let py = 0.295 + dy * 0.295;
            if (py < 0.04) {
                py = 0.012 + (py / 0.04) * 0.028;
            }

            // Arch the back (-Z) gracefully and puff the white chest (+Z)
            const backCurve = -Math.sin(h * Math.PI) * 0.065 * smoothstep(0.15, 0.65, h);
            const chestPuff = Math.exp(-Math.pow((h - 0.68) / 0.22, 2)) * Math.max(0, dz) * 0.055;
            const bellyCurve = Math.exp(-Math.pow((h - 0.30) / 0.26, 2)) * Math.max(0, dz) * 0.02;

            let px = dx * rx;
            let pz = dz * rz + backCurve + chestPuff + bellyCurve;

            // Taper into neck at very top
            if (h > 0.82) {
                const nt = smoothstep(0.82, 1.0, h);
                px *= lerp(1.0, 0.72, nt);
                pz = lerp(pz, 0.045 + dz * 0.095, nt * 0.75);
                py += nt * 0.035;
            }

            // Subtle plush fur micro-displacement
            const furN = (fbm3(px * 14, py * 14, pz * 14) - 0.5) * 0.008;
            px += dx * furN;
            py += dy * furN * 0.5;
            pz += dz * furN;

            // Base orange tabby shading: warmer on back, lighter on lower flanks
            const backFactor = smoothstep(-0.2, 0.85, -dz);
            let col = mixColor(COL_ORANGE_LIGHT, COL_ORANGE_MAIN, backFactor * 0.75 + h * 0.25);

            // Dorsal spine stripe running down the back
            const spineBand = Math.exp(-Math.pow(px / 0.055, 2)) * smoothstep(0.1, 0.85, -dz) * smoothstep(0.08, 0.28, h);
            col = mixColor(col, COL_STRIPE_DARK, spineBand * 0.65);

            // Mackerel tabby flank/back stripes curving around torso
            const warp = (fbm3(px * 8 + 2.1, py * 8, pz * 8) - 0.5) * 0.14;
            const stripeWave = Math.sin((py * 18.5 + pz * 7.5 + Math.abs(px) * 4.5 + warp * 8.0));
            const stripeMask = smoothstep(0.28, 0.78, stripeWave) * smoothstep(-0.25, 0.55, -dz + Math.abs(dx) * 0.45);
            col = mixColor(col, COL_STRIPE_DARK, stripeMask * 0.72);

            // Soft white chest bib flowing down front
            const chestWidth = lerp(0.085, 0.135, smoothstep(0.25, 0.78, h));
            const chestMask =
                smoothstep(0.18, 0.58, dz) *
                (1.0 - smoothstep(chestWidth * 0.55, chestWidth * 1.15, Math.abs(px) + warp * 0.08)) *
                smoothstep(0.12, 0.34, h);
            col = mixColor(col, COL_WHITE_FUR, chestMask);

            // Soft fur color variation
            const tint = (noise3(px * 24, py * 24, pz * 24) - 0.5) * 0.05;
            col = [clamp(col[0] + tint, 0, 1), clamp(col[1] + tint, 0, 1), clamp(col[2] + tint, 0, 1)];

            return { pos: [px, py, pz], color: col };
        }, 4, 4, true);

        animParts.body = createEntityWithMesh('Torso', torsoMesh, furMat, kittenRoot);
    }

    // 2. Sculpted Folded Haunches & Hind Paws (white tips)
    function buildHindLegs() {
        [-1, 1].forEach(function (side) {
            // Folded thigh / haunch
            const thighMesh = createSculptedSphereMesh(30, 26, function (theta, phi, dx, dy, dz) {
                let px = dx * 0.115;
                let py = dy * 0.165;
                let pz = dz * 0.175;

                // Flatten bottom & tuck inner side into body
                if (py < -0.11) {
                    py = -0.11 + (py + 0.11) * 0.35;
                }
                if (dx * side < 0) {
                    px *= 0.65;
                }

                // Slight knee prominence toward front-top
                const knee = Math.exp(-Math.pow((dy - 0.25) / 0.5, 2) - Math.pow((dz - 0.65) / 0.55, 2));
                pz += knee * 0.025;

                let col = mixColor(COL_ORANGE_LIGHT, COL_ORANGE_MAIN, smoothstep(-0.3, 0.6, dy));
                const warp = (fbm3(px * 12, py * 12, pz * 12) - 0.5) * 0.5;
                const sWave = Math.sin(py * 24.0 + pz * 12.0 + warp * 3.0);
                const sMask = smoothstep(0.30, 0.78, sWave) * smoothstep(-0.2, 0.5, dx * side + 0.3);
                col = mixColor(col, COL_STRIPE_DARK, sMask * 0.68);

                return { pos: [px, py, pz], color: col };
            }, 2, 2, true);

            const thigh = createEntityWithMesh(side < 0 ? 'RightHaunch' : 'LeftHaunch', thighMesh, furMat, kittenRoot);
            thigh.setLocalPosition(side * 0.172, 0.165, -0.055);
            thigh.setLocalEulerAngles(8, side * 14, side * -8);

            // Hind paw peeking forward with white sock tip
            const pawMesh = createSculptedSphereMesh(24, 18, function (theta, phi, dx, dy, dz) {
                let px = dx * 0.052;
                let py = dy * 0.036;
                let pz = dz * 0.088;
                if (py < -0.015) {
                    py = -0.015 + (py + 0.015) * 0.25;
                }
                // Subtle toe ridges at front
                if (dz > 0.35) {
                    const toeRidge = Math.sin(dx * Math.PI * 3.2) * 0.004 * smoothstep(0.35, 0.9, dz);
                    pz += toeRidge;
                    py += toeRidge * 0.4;
                }
                const whiteSock = smoothstep(-0.25, 0.20, dz);
                const col = mixColor(COL_ORANGE_LIGHT, COL_WHITE_FUR, whiteSock);
                return { pos: [px, py, pz], color: col };
            }, 2, 2, true);

            const paw = createEntityWithMesh(side < 0 ? 'RightHindPaw' : 'LeftHindPaw', pawMesh, furMat, kittenRoot);
            paw.setLocalPosition(side * 0.175, 0.030, 0.095);
            paw.setLocalEulerAngles(0, side * 22, 0);
        });
    }

    // 3. Front Legs & White Paws
    function buildFrontLegs() {
        [-1, 1].forEach(function (side) {
            const legPts = [
                [side * 0.105, 0.43, 0.09],
                [side * 0.092, 0.30, 0.132],
                [side * 0.084, 0.17, 0.145],
                [side * 0.082, 0.055, 0.152]
            ];

            const legMesh = createTubeMesh(
                legPts,
                28,
                22,
                function (t) {
                    return lerp(0.064, 0.044, smoothstep(0.0, 0.88, t));
                },
                function (t, ang, px, py, pz) {
                    // White socks at lower ankles/paws
                    const whiteMask = smoothstep(0.70, 0.84, t);
                    let col = mixColor(COL_ORANGE_MAIN, COL_ORANGE_LIGHT, smoothstep(0.1, 0.7, t));

                    // Bracelet tabby stripes on upper/mid legs
                    const stripe = smoothstep(0.32, 0.78, Math.sin(t * Math.PI * 7.2 + Math.cos(ang) * 0.5));
                    col = mixColor(col, COL_STRIPE_DARK, stripe * 0.65 * (1.0 - whiteMask));

                    // Slightly lighter inner side
                    const inner = smoothstep(0.1, 0.8, -Math.cos(ang) * side);
                    col = mixColor(col, COL_ORANGE_CREAM, inner * 0.25);

                    return mixColor(col, COL_WHITE_FUR, whiteMask);
                },
                true,
                true,
                2,
                3,
                true
            );
            createEntityWithMesh(side < 0 ? 'RightFrontLeg' : 'LeftFrontLeg', legMesh, furMat, kittenRoot);

            // Sculpted white front paw with cute toes
            const pawMesh = createSculptedSphereMesh(24, 18, function (theta, phi, dx, dy, dz) {
                let px = dx * 0.050;
                let py = dy * 0.036;
                let pz = dz * 0.066;
                if (py < -0.014) {
                    py = -0.014 + (py + 0.014) * 0.25;
                }
                if (dz > 0.25) {
                    const toes = Math.cos(dx * Math.PI * 3.0) * 0.0045 * smoothstep(0.25, 0.88, dz);
                    pz += toes;
                    py += toes * 0.45;
                }
                const shade = (noise3(px * 40, py * 40, pz * 40) - 0.5) * 0.03;
                return {
                    pos: [px, py, pz],
                    color: [COL_WHITE_FUR[0] + shade, COL_WHITE_FUR[1] + shade, COL_WHITE_FUR[2] + shade]
                };
            }, 2, 2, true);

            const paw = createEntityWithMesh(side < 0 ? 'RightFrontPaw' : 'LeftFrontPaw', pawMesh, furMat, kittenRoot);
            paw.setLocalPosition(side * 0.082, 0.028, 0.175);
            paw.setLocalEulerAngles(0, side * 6, 0);
        });
    }

    // 4. Red Collar & Golden Bell
    function buildCollarAndBell() {
        const collarPivot = new pc.Entity('CollarPivot');
        collarPivot.setLocalPosition(0, 0.555, 0.072);
        collarPivot.setLocalEulerAngles(18, 0, 0);
        kittenRoot.addChild(collarPivot);

        // Closed collar loop around neck
        const collarPts = [];
        const cSegs = 28;
        for (let i = 0; i <= cSegs; i++) {
            const a = (i / cSegs) * Math.PI * 2;
            collarPts.push([Math.sin(a) * 0.122, Math.cos(a) * -0.008, Math.cos(a) * 0.118]);
        }
        const collarMesh = createTubeMesh(
            collarPts,
            44,
            16,
            function () { return 0.021; },
            null,
            false,
            false,
            1,
            4,
            false
        );
        createEntityWithMesh('RedCollar', collarMesh, collarMat, collarPivot);

        // Gold buckle detail on back of collar
        const buckleMesh = createSculptedSphereMesh(14, 12, function (t, p, dx, dy, dz) {
            return { pos: [dx * 0.024, dy * 0.026, dz * 0.012], color: [1, 1, 1] };
        }, 1, 1, false);
        const buckle = createEntityWithMesh('CollarBuckle', buckleMesh, goldMat, collarPivot);
        buckle.setLocalPosition(0, 0.008, -0.132);

        // Small gold hanging ring at front of collar
        const ringPts = [];
        for (let i = 0; i <= 16; i++) {
            const a = (i / 16) * Math.PI * 2;
            ringPts.push([Math.sin(a) * 0.015, Math.cos(a) * 0.015, 0]);
        }
        const ringMesh = createTubeMesh(ringPts, 20, 10, function () { return 0.0038; }, null, false, false, 1, 1, false);
        const ring = createEntityWithMesh('BellRing', ringMesh, goldMat, collarPivot);
        ring.setLocalPosition(0, -0.022, 0.132);
        ring.setLocalEulerAngles(0, 90, 0);

        // Golden Bell hanging below collar
        const bellGroup = new pc.Entity('GoldenBell');
        bellGroup.setLocalPosition(0, -0.058, 0.138);
        bellGroup.setLocalEulerAngles(-16, 0, 0);
        collarPivot.addChild(bellGroup);

        const bellMesh = createSculptedSphereMesh(28, 22, function (theta, phi, dx, dy, dz) {
            const r = 0.036;
            // Embossed equatorial ridge
            const ridge = Math.exp(-Math.pow(dy / 0.11, 2)) * 0.0045;
            // Slight pear-like bell taper at top
            const topTaper = 1.0 - smoothstep(0.55, 1.0, dy) * 0.08;
            return {
                pos: [dx * (r + ridge) * topTaper, dy * r, dz * (r + ridge) * topTaper],
                color: [1, 1, 1]
            };
        }, 1, 1, false);
        createEntityWithMesh('BellBody', bellMesh, goldMat, bellGroup);

        // Small top eyelet on bell
        const eyeMesh = createSculptedSphereMesh(12, 10, function (t, p, dx, dy, dz) {
            return { pos: [dx * 0.009, dy * 0.011, dz * 0.009], color: [1, 1, 1] };
        }, 1, 1, false);
        const eyelet = createEntityWithMesh('BellEyelet', eyeMesh, goldMat, bellGroup);
        eyelet.setLocalPosition(0, 0.038, 0);

        // Keyhole sound slit on lower front of bell
        const slitMesh = createSculptedSphereMesh(14, 12, function (t, p, dx, dy, dz) {
            return { pos: [dx * 0.022, dy * 0.0048, dz * 0.006], color: [1, 1, 1] };
        }, 1, 1, false);
        const slit = createEntityWithMesh('BellSlit', slitMesh, bellSlitMat, bellGroup);
        slit.setLocalPosition(0, -0.019, 0.028);
        slit.setLocalEulerAngles(32, 0, 0);

        const holeMesh = createSculptedSphereMesh(12, 10, function (t, p, dx, dy, dz) {
            return { pos: [dx * 0.0075, dy * 0.0075, dz * 0.006], color: [1, 1, 1] };
        }, 1, 1, false);
        const hole = createEntityWithMesh('BellHole', holeMesh, bellSlitMat, bellGroup);
        hole.setLocalPosition(0, -0.022, 0.027);
    }

    // 5. Head, Facial Markings, Green Eyes, Nose, Ears & Whiskers
    function buildHead() {
        const headPivot = new pc.Entity('HeadPivot');
        headPivot.setLocalPosition(0, 0.695, 0.088);
        headPivot.setLocalEulerAngles(5, -4, 3.5);
        kittenRoot.addChild(headPivot);
        animParts.headPivot = headPivot;

        // Sculpted kitten head
        const headMesh = createSculptedSphereMesh(58, 46, function (theta, phi, dx, dy, dz) {
            // Rounded slightly wide kitten skull
            let px = dx * 0.195;
            let py = dy * 0.175;
            let pz = dz * 0.185;

            // Soft full cheeks below eye level
            const cheek = Math.exp(-Math.pow((dy + 0.18) / 0.36, 2)) * smoothstep(0.1, 0.75, Math.abs(dx));
            px *= 1.0 + cheek * 0.11;

            // Slightly flatter crown
            if (dy > 0.55) {
                py -= (dy - 0.55) * 0.022;
            }

            // Soft recessed eye sockets so eyes nest naturally
            const eyeL = Math.exp(-((dx - 0.44) * (dx - 0.44) + (dy - 0.06) * (dy - 0.06)) / 0.055) * smoothstep(0.45, 0.85, dz);
            const eyeR = Math.exp(-((dx + 0.44) * (dx + 0.44) + (dy - 0.06) * (dy - 0.06)) / 0.055) * smoothstep(0.45, 0.85, dz);
            pz -= (eyeL + eyeR) * 0.020;

            // Gentle nose bridge & muzzle protrusion
            const muzzle = Math.exp(-((dx * dx) / 0.16 + Math.pow(dy + 0.22, 2) / 0.14)) * smoothstep(0.45, 0.95, dz);
            pz += muzzle * 0.058;

            // Twin cute puffy whisker pads
            const padL = Math.exp(-((dx - 0.16) * (dx - 0.16) / 0.024 + Math.pow(dy + 0.27, 2) / 0.022)) * smoothstep(0.55, 0.95, dz);
            const padR = Math.exp(-((dx + 0.16) * (dx + 0.16) / 0.024 + Math.pow(dy + 0.27, 2) / 0.022)) * smoothstep(0.55, 0.95, dz);
            pz += (padL + padR) * 0.024;
            py -= (padL + padR) * 0.006;

            // Small cute chin
            const chin = Math.exp(-((dx * dx) / 0.06 + Math.pow(dy + 0.55, 2) / 0.05)) * smoothstep(0.35, 0.85, dz);
            pz += chin * 0.022;

            // Subtle plush fur micro-noise
            const fn = (fbm3(px * 18, py * 18, pz * 18) - 0.5) * 0.0055;
            px += dx * fn;
            py += dy * fn;
            pz += dz * fn;

            // --- Tabby Facial Markings ---
            let col = mixColor(COL_ORANGE_LIGHT, COL_ORANGE_MAIN, smoothstep(-0.35, 0.55, dy));

            // Classic forehead "M" mark & crown stripes
            const foreZone = smoothstep(0.18, 0.42, dy) * smoothstep(0.15, 0.72, dz);
            const mCenter = Math.exp(-Math.pow(dx / 0.055, 2));
            const mSide = Math.exp(-Math.pow((Math.abs(dx) - 0.17 - Math.max(0, dy - 0.35) * 0.18) / 0.052, 2));
            const mOuter = Math.exp(-Math.pow((Math.abs(dx) - 0.34) / 0.055, 2)) * smoothstep(0.25, 0.60, dy);
            const mMark = Math.min(1.0, (mCenter * 0.9 + mSide * 0.95 + mOuter * 0.75) * foreZone);
            col = mixColor(col, COL_STRIPE_DARK, mMark * 0.78);

            // Stripes sweeping over top & back of head
            const crownZone = smoothstep(0.35, 0.75, dy) + smoothstep(0.15, 0.75, -dz);
            const crownStripes = smoothstep(0.35, 0.82, Math.sin(dx * 22.0 + (fbm3(px * 10, py * 10, pz * 10) - 0.5) * 2.5));
            col = mixColor(col, COL_STRIPE_DARK, clamp(crownZone, 0, 1) * crownStripes * 0.58 * (1.0 - smoothstep(0.65, 0.92, dz)));

            // Cheek stripes radiating from outer eye corners
            const cheekZone = smoothstep(0.38, 0.88, Math.abs(dx)) * smoothstep(-0.15, 0.65, dz) * (1.0 - smoothstep(0.15, 0.35, dy));
            const cLine1 = Math.exp(-Math.pow((dy + 0.05 + (Math.abs(dx) - 0.5) * 0.25) / 0.055, 2));
            const cLine2 = Math.exp(-Math.pow((dy + 0.22 + (Math.abs(dx) - 0.5) * 0.22) / 0.055, 2));
            col = mixColor(col, COL_STRIPE_DARK, clamp((cLine1 + cLine2) * cheekZone, 0, 1) * 0.75);

            // Pale cream eye-rings ("mascara" highlight around eyes)
            const eyeRingL = Math.exp(-Math.pow(Math.hypot(dx - 0.43, dy - 0.06) - 0.20, 2) / 0.0045) * smoothstep(0.45, 0.85, dz);
            const eyeRingR = Math.exp(-Math.pow(Math.hypot(dx + 0.43, dy - 0.06) - 0.20, 2) / 0.0045) * smoothstep(0.45, 0.85, dz);
            col = mixColor(col, COL_ORANGE_CREAM, clamp(eyeRingL + eyeRingR, 0, 1) * 0.65);

            // White whisker pads, muzzle & chin
            const whiteMuzzle =
                smoothstep(0.50, 0.82, dz) *
                smoothstep(0.02, -0.22, dy) *
                (1.0 - smoothstep(0.24, 0.44, Math.abs(dx)));
            const whiteChin =
                smoothstep(0.22, 0.65, dz) *
                smoothstep(-0.34, -0.58, dy) *
                (1.0 - smoothstep(0.26, 0.48, Math.abs(dx)));
            col = mixColor(col, COL_WHITE_FUR, clamp(whiteMuzzle * 0.92 + whiteChin, 0, 1));

            // Keep orange bridge down to nose
            const noseBridge = Math.exp(-Math.pow(dx / 0.11, 2)) * smoothstep(-0.18, 0.15, dy) * smoothstep(0.65, 0.95, dz);
            col = mixColor(col, COL_ORANGE_MAIN, noseBridge * 0.65);

            return { pos: [px, py, pz], color: col };
        }, 4, 4, true);

        createEntityWithMesh('Head', headMesh, furMat, headPivot);

        // Wet pink nose
        const noseMesh = createSculptedSphereMesh(20, 16, function (t, p, dx, dy, dz) {
            // Triangular-heart kitten nose shape
            const topW = lerp(0.55, 1.15, smoothstep(-0.6, 0.65, dy));
            let px = dx * 0.024 * topW;
            let py = dy * 0.017;
            let pz = dz * 0.015;
            if (dy > 0.3) {
                py -= Math.exp(-Math.pow(dx / 0.35, 2)) * 0.002;
            }
            return { pos: [px, py, pz], color: [1, 1, 1] };
        }, 1, 1, false);
        const nose = createEntityWithMesh('Nose', noseMesh, noseMat, headPivot);
        nose.setLocalPosition(0, -0.028, 0.224);
        nose.setLocalEulerAngles(8, 0, 0);

        // Tiny dark mouth "w" curve under nose
        [-1, 1].forEach(function (side) {
            const mouthPts = [
                [0, -0.044, 0.222],
                [side * 0.012, -0.056, 0.220],
                [side * 0.028, -0.054, 0.211],
                [side * 0.040, -0.045, 0.199]
            ];
            const mouthMesh = createTubeMesh(mouthPts, 14, 8, function (t) {
                return lerp(0.0030, 0.0018, t);
            }, null, true, true, 1, 1, false);
            createEntityWithMesh(side < 0 ? 'MouthR' : 'MouthL', mouthMesh, eyelidMat, headPivot, false, false);
        });

        // Expressive Green Eyes (with vertical-almond pupil & radial iris fibers)
        [-1, 1].forEach(function (side) {
            const eyeGroup = new pc.Entity(side < 0 ? 'RightEyeGroup' : 'LeftEyeGroup');
            eyeGroup.setLocalPosition(side * 0.082, 0.015, 0.156);
            eyeGroup.setLocalEulerAngles(-2, side * 19, 0);
            headPivot.addChild(eyeGroup);

            const eyeballMesh = createSculptedSphereMesh(32, 26, function (theta, phi, dx, dy, dz) {
                const r = 0.044;
                // Angle from front (+Z) of eye
                const radial = Math.hypot(dx, dy);
                const front = smoothstep(0.35, 0.70, dz);

                // Vertical almond kitten pupil
                const pupilDist = Math.hypot(dx * 1.48, dy * 0.88);
                const isPupil = (1.0 - smoothstep(0.24, 0.29, pupilDist)) * front;

                // Multi-layered emerald / jade / golden-green iris
                const irisT = clamp((radial - 0.22) / 0.42, 0, 1);
                const ang = Math.atan2(dy, dx);
                const fiber = Math.sin(ang * 24.0) * 0.5 + Math.sin(ang * 43.0 + radial * 12.0) * 0.5;
                const innerGoldGreen = [0.68, 0.85, 0.26];
                const midEmerald = [0.24, 0.68, 0.27];
                const outerForest = [0.09, 0.30, 0.14];

                let irisCol = irisT < 0.45
                    ? mixColor(innerGoldGreen, midEmerald, irisT / 0.45)
                    : mixColor(midEmerald, outerForest, (irisT - 0.45) / 0.55);
                irisCol = mixColor(irisCol, [0.46, 0.82, 0.34], (fiber * 0.5 + 0.5) * 0.22);

                // Dark limbal ring around iris edge
                const limbal = smoothstep(0.56, 0.67, radial) * (1.0 - smoothstep(0.70, 0.80, radial));
                irisCol = mixColor(irisCol, [0.06, 0.14, 0.07], limbal * 0.85);

                // Subtle sclera outside iris
                const sclera = smoothstep(0.68, 0.76, radial);
                let col = mixColor(irisCol, [0.88, 0.90, 0.86], sclera);
                col = mixColor(col, [0.03, 0.03, 0.04], isPupil);

                // Crisp lively specular catchlight dot baked slightly for sparkle from all angles
                const catch1 = Math.exp(-(Math.pow(dx - 0.16, 2) + Math.pow(dy - 0.20, 2)) / 0.007) * front;
                const catch2 = Math.exp(-(Math.pow(dx + 0.18, 2) + Math.pow(dy + 0.15, 2)) / 0.0025) * front;
                col = mixColor(col, [1.0, 1.0, 0.98], clamp(catch1 * 0.88 + catch2 * 0.45, 0, 1));

                return { pos: [dx * r, dy * r, dz * r * 0.92], color: col };
            }, 1, 1, false);
            createEntityWithMesh(side < 0 ? 'RightEye' : 'LeftEye', eyeballMesh, eyeMat, eyeGroup, false, true);

            // Upper dark lash-line rim curving over the eye
            const lashPts = [
                [-0.038 * side, -0.008, 0.022],
                [-0.022 * side, 0.028, 0.034],
                [0.004 * side, 0.040, 0.035],
                [0.028 * side, 0.028, 0.028],
                [0.040 * side, 0.000, 0.016]
            ];
            const lashMesh = createTubeMesh(lashPts, 18, 8, function (t) {
                return 0.0038 + Math.sin(t * Math.PI) * 0.0032;
            }, null, true, true, 1, 1, false);
            createEntityWithMesh(side < 0 ? 'RightLash' : 'LeftLash', lashMesh, eyelidMat, eyeGroup, false, false);

            // Animated blink eyelid shell (hidden when open, scales over eye during blink)
            const lidMesh = createSculptedSphereMesh(18, 14, function (t, p, dx, dy, dz) {
                const r = 0.0465;
                return { pos: [dx * r, dy * r, dz * r * 0.94], color: COL_ORANGE_MAIN };
            }, 1, 1, false);
            const lid = createEntityWithMesh(side < 0 ? 'RightEyelid' : 'LeftEyelid', lidMesh, furMat, eyeGroup, false, false);
            lid.setLocalScale(1.0, 0.001, 1.0);
            lid.setLocalPosition(0, 0.036, 0);
            if (side < 0) {
                animParts.rightEyelid = lid;
            } else {
                animParts.leftEyelid = lid;
            }
        });

        // 3D Sculpted Concave Ears (outer orange pinna + pink inner bowl + white ear tufts)
        [-1, 1].forEach(function (side) {
            const earPivot = new pc.Entity(side < 0 ? 'RightEarPivot' : 'LeftEarPivot');
            earPivot.setLocalPosition(side * 0.115, 0.135, -0.012);
            earPivot.setLocalEulerAngles(8, side * 16, side * -22);
            headPivot.addChild(earPivot);

            const earMesh = createSculptedSphereMesh(32, 26, function (theta, phi, dx, dy, dz) {
                // Normalize vertical height 0 (base) to 1 (tip)
                const h = dy * 0.5 + 0.5;
                // Triangular kitten ear taper with rounded tip
                const width = lerp(0.088, 0.014, Math.pow(h, 0.82)) * (1.0 + Math.sin(h * Math.PI) * 0.12);
                const height = 0.165;
                const thick = lerp(0.032, 0.007, Math.pow(h, 0.78));

                let px = dx * width;
                let py = h * height - 0.025;
                let pz = dz * thick;

                // Carve concave inner bowl on the front (+Z) face!
                const innerMask = smoothstep(0.05, 0.65, dz) *
                    (1.0 - smoothstep(0.45, 0.88, Math.abs(dx))) *
                    smoothstep(0.06, 0.25, h) *
                    (1.0 - smoothstep(0.75, 0.96, h));
                pz -= innerMask * 0.034;

                // Slight backward curve near tip for lifelike silhouette
                pz -= Math.pow(h, 2.2) * 0.018;

                // Outer ear orange fur with slightly darker tip, inner bowl warm pink
                let col = mixColor(COL_ORANGE_MAIN, COL_STRIPE_MID, smoothstep(0.55, 1.0, h) * 0.65);
                const backStripe = smoothstep(0.2, 0.7, -dz) * smoothstep(0.35, 0.8, Math.sin(h * 18.0));
                col = mixColor(col, COL_STRIPE_DARK, backStripe * 0.35);

                const pinkMask = smoothstep(0.15, 0.65, dz) *
                    (1.0 - smoothstep(0.42, 0.82, Math.abs(dx))) *
                    smoothstep(0.05, 0.22, h) *
                    (1.0 - smoothstep(0.78, 0.95, h));
                col = mixColor(col, COL_EAR_PINK, pinkMask * 0.92);

                return { pos: [px, py, pz], color: col };
            }, 2, 2, true);
            createEntityWithMesh(side < 0 ? 'RightEar' : 'LeftEar', earMesh, furMat, earPivot);

            // Soft creamy-white inner ear fur tufts
            for (let k = 0; k < 3; k++) {
                const yOff = 0.018 + k * 0.024;
                const tuftPts = [
                    [-side * 0.044, yOff, 0.010],
                    [-side * 0.018, yOff + 0.010, 0.016],
                    [side * 0.014, yOff + 0.014, 0.012]
                ];
                const tuftMesh = createTubeMesh(tuftPts, 10, 8, function (t) {
                    return lerp(0.0085, 0.0012, t);
                }, function () { return COL_WHITE_FUR; }, true, true, 1, 1, false);
                createEntityWithMesh('EarTuft', tuftMesh, furMat, earPivot, false, false);
            }

            if (side < 0) {
                animParts.rightEar = earPivot;
            } else {
                animParts.leftEar = earPivot;
            }
        });

        // Whiskers (4 gracefully curved whiskers per cheek + 2 eyebrow whiskers per side)
        [-1, 1].forEach(function (side) {
            const configs = [
                { y: -0.028, z: 0.205, len: 0.185, droop: -0.018, sweep: -0.025, spread: 0.016 },
                { y: -0.036, z: 0.208, len: 0.205, droop: -0.032, sweep: -0.032, spread: 0.004 },
                { y: -0.045, z: 0.205, len: 0.190, droop: -0.048, sweep: -0.038, spread: -0.008 },
                { y: -0.053, z: 0.198, len: 0.155, droop: -0.058, sweep: -0.036, spread: -0.016 }
            ];
            configs.forEach(function (cfg, idx) {
                const bx = side * 0.044;
                const pts = [
                    [bx, cfg.y, cfg.z],
                    [bx + side * cfg.len * 0.36, cfg.y + cfg.spread + cfg.droop * 0.22, cfg.z + cfg.sweep * 0.30],
                    [bx + side * cfg.len * 0.72, cfg.y + cfg.spread * 0.6 + cfg.droop * 0.62, cfg.z + cfg.sweep * 0.68],
                    [bx + side * cfg.len, cfg.y + cfg.droop, cfg.z + cfg.sweep]
                ];
                const wMesh = createTubeMesh(pts, 14, 6, function (t) {
                    return lerp(0.0022, 0.00055, t);
                }, null, false, true, 1, 1, false);
                createEntityWithMesh('Whisker_' + side + '_' + idx, wMesh, whiskerMat, headPivot, false, false);
            });

            // Delicate eyebrow whiskers
            for (let b = 0; b < 2; b++) {
                const bx = side * (0.055 + b * 0.018);
                const by = 0.072 + b * 0.008;
                const bz = 0.155 - b * 0.008;
                const bPts = [
                    [bx, by, bz],
                    [bx + side * 0.035, by + 0.042, bz + 0.016],
                    [bx + side * 0.078, by + 0.058, bz + 0.006]
                ];
                const bMesh = createTubeMesh(bPts, 10, 6, function (t) {
                    return lerp(0.0018, 0.00045, t);
                }, null, false, true, 1, 1, false);
                createEntityWithMesh('BrowWhisker', bMesh, whiskerMat, headPivot, false, false);
            }
        });
    }

    // 6. Tail Curving Around the Side of the Body (with tabby rings & white tip)
    function buildTail() {
        const tailPivot = new pc.Entity('TailPivot');
        tailPivot.setLocalPosition(0, 0.088, -0.235);
        kittenRoot.addChild(tailPivot);
        animParts.tailPivot = tailPivot;

        // Sweeps out to the kitten's right (-X) and curls gracefully forward alongside the body
        const tailPts = [
            [0.00, 0.00, 0.00],
            [-0.14, -0.025, -0.045],
            [-0.29, -0.042, 0.035],
            [-0.34, -0.044, 0.195],
            [-0.29, -0.034, 0.345],
            [-0.21, -0.005, 0.420],
            [-0.16, 0.036, 0.435]
        ];

        const tailMesh = createTubeMesh(
            tailPts,
            56,
            22,
            function (t) {
                const base = lerp(0.052, 0.034, smoothstep(0.0, 0.92, t));
                const tipRound = 1.0 - smoothstep(0.92, 1.0, t) * 0.38;
                return base * tipRound;
            },
            function (t, ang, px, py, pz) {
                // Cute white tail tip
                const tipWhite = smoothstep(0.87, 0.94, t);
                let col = mixColor(COL_ORANGE_MAIN, COL_ORANGE_LIGHT, 0.25 + Math.sin(ang) * 0.15);

                // Bold tabby rings along tail
                const ringWave = Math.sin(t * Math.PI * 13.5);
                const ringMask = smoothstep(0.20, 0.72, ringWave);
                col = mixColor(col, COL_STRIPE_DARK, ringMask * 0.78 * (1.0 - tipWhite));

                return mixColor(col, COL_WHITE_FUR, tipWhite);
            },
            true,
            true,
            2,
            10,
            true
        );

        createEntityWithMesh('CurvedTail', tailMesh, furMat, tailPivot);
    }

    // -------------------------------------------------------------------------
    // 7. Yarn Ball at the Kitten's Feet (wound 3D strands + loose floor trail)
    // -------------------------------------------------------------------------
    function buildYarnBall() {
        const yarnGroup = new pc.Entity('YarnBallGroup');
        yarnGroup.setLocalPosition(0.275, 0.106, 0.245);
        kittenRoot.addChild(yarnGroup);

        const colYarnMain = [0.27, 0.54, 0.65];
        const colYarnLight = [0.39, 0.67, 0.77];
        const colYarnDark = [0.19, 0.41, 0.51];

        // Core sphere slightly flattened on bottom so there are no gaps between strands
        const coreMesh = createSculptedSphereMesh(28, 22, function (t, p, dx, dy, dz) {
            const r = 0.095;
            let py = dy * r;
            if (py < -0.082) {
                py = -0.082 + (py + 0.082) * 0.35;
            }
            const n = fbm3(dx * 5, dy * 5, dz * 5);
            return {
                pos: [dx * r, py, dz * r],
                color: mixColor(colYarnDark, colYarnMain, n)
            };
        }, 4, 4, true);
        createEntityWithMesh('YarnCore', coreMesh, yarnMat, yarnGroup);

        // 28 overlapping 3D wound yarn bands wrapped around the ball
        const bandCount = 28;
        for (let b = 0; b < bandCount; b++) {
            const golden = b * 2.3999632;
            const tiltX = Math.cos(golden) * 1.35 + Math.sin(b * 1.7) * 0.35;
            const tiltY = b * 0.62;
            const tiltZ = Math.sin(golden) * 1.25;

            const layerFrac = b / (bandCount - 1);
            const bandR = lerp(0.094, 0.105, layerFrac);
            const tubeR = 0.0115 + (b % 3) * 0.0014;

            const bandCol = mixColor(colYarnDark, colYarnLight, 0.25 + (b % 5) * 0.16);
            const pts = [];
            const steps = 24;
            for (let i = 0; i <= steps; i++) {
                const a = (i / steps) * Math.PI * 2;
                // Slight organic wobble on each wound strand
                const wob = Math.sin(a * 3 + b) * 0.003;
                let x = Math.cos(a) * (bandR + wob);
                let y = Math.sin(a) * (bandR + wob);
                let z = Math.sin(a * 2 + b * 0.9) * 0.004;

                // Rotate by tiltX, tiltY, tiltZ
                let y1 = y * Math.cos(tiltX) - z * Math.sin(tiltX);
                let z1 = y * Math.sin(tiltX) + z * Math.cos(tiltX);
                let x2 = x * Math.cos(tiltY) + z1 * Math.sin(tiltY);
                let z2 = -x * Math.sin(tiltY) + z1 * Math.cos(tiltY);
                let x3 = x2 * Math.cos(tiltZ) - y1 * Math.sin(tiltZ);
                let y3 = x2 * Math.sin(tiltZ) + y1 * Math.cos(tiltZ);

                if (y3 < -0.094) {
                    y3 = -0.094;
                }
                pts.push([x3, y3, z2]);
            }

            const bandMesh = createTubeMesh(
                pts,
                30,
                8,
                function () { return tubeR; },
                function (t) {
                    const shade = 0.88 + Math.sin(t * Math.PI * 6 + b) * 0.12;
                    return [bandCol[0] * shade, bandCol[1] * shade, bandCol[2] * shade];
                },
                false,
                false,
                1,
                12,
                true
            );
            createEntityWithMesh('YarnBand_' + b, bandMesh, yarnMat, yarnGroup);
        }

        // Loose trailing yarn strand draping from the ball onto the rug toward the paws
        const trailPts = [
            [0.23, 0.082, 0.31],
            [0.19, 0.025, 0.355],
            [0.11, 0.011, 0.365],
            [0.01, 0.011, 0.325],
            [-0.07, 0.011, 0.345],
            [-0.12, 0.011, 0.395],
            [-0.08, 0.011, 0.440]
        ];
        const trailMesh = createTubeMesh(
            trailPts,
            40,
            10,
            function (t) { return lerp(0.0105, 0.0082, t); },
            function (t) {
                return mixColor(colYarnMain, colYarnLight, 0.35 + Math.sin(t * 14) * 0.15);
            },
            true,
            true,
            1,
            18,
            true
        );
        createEntityWithMesh('YarnTrail', trailMesh, yarnMat, kittenRoot);
    }

    // Build all scene geometry
    buildEnvironment();
    buildTorso();
    buildHindLegs();
    buildFrontLegs();
    buildCollarAndBell();
    buildHead();
    buildTail();
    buildYarnBall();

    // -------------------------------------------------------------------------
    // 3-Point Studio Lighting with Soft Shadows
    // -------------------------------------------------------------------------
    const keyLight = new pc.Entity('KeyLight');
    keyLight.addComponent('light', {
        type: 'directional',
        color: new pc.Color(1.0, 0.96, 0.90),
        intensity: 1.48,
        castShadows: true,
        shadowBias: 0.06,
        normalOffsetBias: 0.025,
        shadowResolution: 2048,
        shadowDistance: 8,
        shadowType: pc.SHADOW_PCF3
    });
    keyLight.setLocalEulerAngles(46, 32, 0);
    app.root.addChild(keyLight);

    const fillLight = new pc.Entity('FillLight');
    fillLight.addComponent('light', {
        type: 'directional',
        color: new pc.Color(0.84, 0.91, 1.0),
        intensity: 0.55,
        castShadows: false
    });
    fillLight.setLocalEulerAngles(28, -115, 0);
    app.root.addChild(fillLight);

    const rimLight = new pc.Entity('RimLight');
    rimLight.addComponent('light', {
        type: 'directional',
        color: new pc.Color(1.0, 0.90, 0.76),
        intensity: 0.72,
        castShadows: false
    });
    rimLight.setLocalEulerAngles(24, 160, 0);
    app.root.addChild(rimLight);

    // -------------------------------------------------------------------------
    // Camera, Responsive Portrait Framing & Orbit / Zoom Controls
    // -------------------------------------------------------------------------
    const cameraEntity = new pc.Entity('Camera');
    cameraEntity.addComponent('camera', {
        clearColor: new pc.Color(0.92, 0.87, 0.80),
        fov: 35,
        nearClip: 0.05,
        farClip: 50,
        toneMapping: pc.TONEMAP_ACES,
        gammaCorrection: pc.GAMMA_SRGB
    });
    app.root.addChild(cameraEntity);

    const orbit = {
        target: new pc.Vec3(0.01, 0.43, 0.08),
        yaw: 15 * (Math.PI / 180),
        pitch: 14 * (Math.PI / 180),
        distance: 2.02,
        targetYaw: 15 * (Math.PI / 180),
        targetPitch: 14 * (Math.PI / 180),
        targetDistance: 2.02,
        minPitch: 4 * (Math.PI / 180),
        maxPitch: 78 * (Math.PI / 180),
        minDistance: 1.05,
        maxDistance: 4.2,
        baseFov: 35
    };

    function updateCameraProjection() {
        app.resizeCanvas();
        const w = Math.max(1, canvas.clientWidth || window.innerWidth);
        const h = Math.max(1, canvas.clientHeight || window.innerHeight);
        const aspect = w / h;

        // Preserve horizontal framing on portrait (tall) screens so the kitten & yarn ball fit completely
        if (aspect < 1.0) {
            const halfBaseRad = (orbit.baseFov * Math.PI) / 360;
            const portraitFov = (2 * Math.atan(Math.tan(halfBaseRad) / aspect) * 180) / Math.PI;
            cameraEntity.camera.fov = Math.min(72, portraitFov);
        } else {
            cameraEntity.camera.fov = orbit.baseFov;
        }
    }

    function applyCameraTransform() {
        const cosP = Math.cos(orbit.pitch);
        const sinP = Math.sin(orbit.pitch);
        const sinY = Math.sin(orbit.yaw);
        const cosY = Math.cos(orbit.yaw);

        const cx = orbit.target.x + orbit.distance * cosP * sinY;
        const cy = orbit.target.y + orbit.distance * sinP;
        const cz = orbit.target.z + orbit.distance * cosP * cosY;

        cameraEntity.setLocalPosition(cx, cy, cz);
        cameraEntity.lookAt(orbit.target);
    }

    updateCameraProjection();
    applyCameraTransform();
    window.addEventListener('resize', updateCameraProjection);

    // Pointer drag orbit & wheel zoom
    let dragging = false;
    let activePointerId = null;
    let lastX = 0;
    let lastY = 0;

    canvas.addEventListener('pointerdown', function (e) {
        if (e.button !== 0 && e.pointerType === 'mouse') {
            return;
        }
        dragging = true;
        activePointerId = e.pointerId;
        lastX = e.clientX;
        lastY = e.clientY;
        if (canvas.setPointerCapture) {
            canvas.setPointerCapture(e.pointerId);
        }
    });

    canvas.addEventListener('pointermove', function (e) {
        if (!dragging || e.pointerId !== activePointerId) {
            return;
        }
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;

        orbit.targetYaw -= dx * 0.0075;
        orbit.targetPitch = clamp(orbit.targetPitch + dy * 0.0065, orbit.minPitch, orbit.maxPitch);
    });

    function endDrag(e) {
        if (e.pointerId === activePointerId) {
            dragging = false;
            activePointerId = null;
        }
    }

    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    canvas.addEventListener('wheel', function (e) {
        e.preventDefault();
        const factor = Math.exp(e.deltaY * 0.0012);
        orbit.targetDistance = clamp(orbit.targetDistance * factor, orbit.minDistance, orbit.maxDistance);
    }, { passive: false });

    // -------------------------------------------------------------------------
    // Subtle Lifelike Idle Animation (breathing, tail sway, ear twitch, blink)
    // -------------------------------------------------------------------------
    let elapsed = 0;
    let nextBlink = 2.8;
    let blinkProgress = -1;

    app.on('update', function (dt) {
        const clampedDt = Math.min(dt, 0.05);
        elapsed += clampedDt;

        // Smooth camera damping
        const damp = 1.0 - Math.exp(-clampedDt * 12.0);
        orbit.yaw = lerp(orbit.yaw, orbit.targetYaw, damp);
        orbit.pitch = lerp(orbit.pitch, orbit.targetPitch, damp);
        orbit.distance = lerp(orbit.distance, orbit.targetDistance, damp);
        applyCameraTransform();

        // Gentle breathing on torso
        if (animParts.body) {
            const breath = Math.sin(elapsed * 2.1);
            animParts.body.setLocalScale(1.0 + breath * 0.009, 1.0 + breath * 0.006, 1.0 + breath * 0.011);
        }

        // Subtle curious head motion
        if (animParts.headPivot) {
            const nod = Math.sin(elapsed * 1.1) * 1.4;
            const turn = Math.sin(elapsed * 0.65) * 2.6;
            const tilt = 3.5 + Math.sin(elapsed * 0.85 + 0.7) * 1.2;
            animParts.headPivot.setLocalEulerAngles(5 + nod, -4 + turn, tilt);
        }

        // Gentle tail sway
        if (animParts.tailPivot) {
            const sway = Math.sin(elapsed * 1.7) * 4.5 + Math.sin(elapsed * 3.1) * 1.5;
            animParts.tailPivot.setLocalEulerAngles(0, sway, Math.sin(elapsed * 1.7) * 1.2);
        }

        // Occasional subtle ear twitch
        if (animParts.rightEar) {
            const twitchPhase = (elapsed % 5.4);
            const twitch = twitchPhase < 0.25 ? Math.sin((twitchPhase / 0.25) * Math.PI) * 7.0 : 0;
            animParts.rightEar.setLocalEulerAngles(8, -16, 22 + twitch);
        }

        // Natural occasional blink
        if (blinkProgress < 0 && elapsed >= nextBlink) {
            blinkProgress = 0;
        }
        if (blinkProgress >= 0) {
            blinkProgress += clampedDt * 6.5;
            const closed = blinkProgress <= 1.0
                ? Math.sin(blinkProgress * Math.PI)
                : 0;
            const scaleY = Math.max(0.001, closed * 1.02);
            const posY = lerp(0.036, 0.002, closed);
            if (animParts.leftEyelid && animParts.rightEyelid) {
                animParts.leftEyelid.setLocalScale(1.0, scaleY, 1.0);
                animParts.leftEyelid.setLocalPosition(0, posY, 0);
                animParts.rightEyelid.setLocalScale(1.0, scaleY, 1.0);
                animParts.rightEyelid.setLocalPosition(0, posY, 0);
            }
            if (blinkProgress >= 1.0) {
                blinkProgress = -1;
                nextBlink = elapsed + 2.8 + (Math.sin(elapsed * 13.7) * 0.5 + 0.5) * 3.2;
            }
        }
    });

    app.start();
})();
