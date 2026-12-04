const THREE = window.THREE;
const container = document.getElementById("hero-world");

if (THREE && container) {
        const scene = new THREE.Scene();
        scene.fog = new THREE.Fog(0x9ac4c3, 26, 54);

        const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.setClearColor(0x000000, 0);
        container.appendChild(renderer.domElement);

        const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
        camera.position.set(0, 9, 25);
        camera.lookAt(0, 3, 0);

        scene.add(new THREE.HemisphereLight(0xe4f6ff, 0x665039, 1.8));
        const sunlight = new THREE.DirectionalLight(0xffe2a4, 2.4);
        sunlight.position.set(-8, 16, 10);
        scene.add(sunlight);

        function makePixelTexture(base, accents, seed) {
                const canvas = document.createElement("canvas");
                canvas.width = 16;
                canvas.height = 16;
                const context = canvas.getContext("2d");
                context.fillStyle = base;
                context.fillRect(0, 0, 16, 16);

                let value = seed;
                for (let pixel = 0; pixel < 70; pixel += 1) {
                        value = (value * 9301 + 49297) % 233280;
                        const x = Math.floor((value / 233280) * 16);
                        value = (value * 9301 + 49297) % 233280;
                        const y = Math.floor((value / 233280) * 16);
                        value = (value * 9301 + 49297) % 233280;
                        context.fillStyle = accents[Math.floor((value / 233280) * accents.length)];
                        context.fillRect(x, y, 1, 1);
                }

                const texture = new THREE.CanvasTexture(canvas);
                texture.magFilter = THREE.NearestFilter;
                texture.minFilter = THREE.NearestFilter;
                texture.colorSpace = THREE.SRGBColorSpace;
                return texture;
        }

        const grassTop = new THREE.MeshLambertMaterial({
                map: makePixelTexture("#6eaa3d", ["#78b847", "#5c9635", "#87bd50"], 13)
        });
        const grassSideTexture = makePixelTexture("#79583b", ["#6eaa3d", "#6eaa3d", "#684a33", "#896646"], 29);
        const grassSide = new THREE.MeshLambertMaterial({ map: grassSideTexture });
        const dirt = new THREE.MeshLambertMaterial({
                map: makePixelTexture("#79583b", ["#684a33", "#896646", "#755238"], 41)
        });
        const leaves = new THREE.MeshLambertMaterial({
                map: makePixelTexture("#397b35", ["#4c913b", "#2e6d32", "#5b9c43"], 53)
        });
        const log = new THREE.MeshLambertMaterial({
                map: makePixelTexture("#76502f", ["#956a3c", "#5c4029", "#87603a"], 67)
        });
        const stone = new THREE.MeshLambertMaterial({
                map: makePixelTexture("#77766d", ["#8b8980", "#65645f", "#98958b"], 79)
        });
        const cloudMaterial = new THREE.MeshLambertMaterial({ color: 0xf6f2df });
        const cubeGeometry = new THREE.BoxGeometry(1, 1, 1);
        const grassMaterials = [grassSide, grassSide, grassTop, dirt, grassSide, grassSide];

        const terrainBlocks = [];
        for (let x = -17; x <= 17; x += 1) {
                for (let z = -8; z <= 6; z += 1) {
                        const hill = Math.max(0, Math.floor((Math.sin(x * 0.34) + Math.cos(z * 0.48) - 0.45) * 1.5));
                        const edgeRise = x > 10 && z < 1 ? 1 : 0;
                        const top = hill + edgeRise;
                        for (let y = -2; y <= top; y += 1) {
                                terrainBlocks.push({ x, y, z });
                        }
                }
        }

        const terrain = new THREE.InstancedMesh(cubeGeometry, grassMaterials, terrainBlocks.length);
        const transform = new THREE.Object3D();
        terrainBlocks.forEach((block, index) => {
                transform.position.set(block.x, block.y, block.z);
                transform.updateMatrix();
                terrain.setMatrixAt(index, transform.matrix);
        });
        terrain.instanceMatrix.needsUpdate = true;
        scene.add(terrain);

        const treePositions = [
                [-14, -3, 0.85], [-10, 2, 1.05], [-5, -5, 0.75],
                [9, -4, 0.95], [14, 1, 1.1], [17, -6, 0.8]
        ];
        const trunkInstances = new THREE.InstancedMesh(cubeGeometry, log, treePositions.length * 5);
        const leafPositions = [];
        let trunkIndex = 0;

        treePositions.forEach(([x, z, scale]) => {
                for (let y = 0; y < 5; y += 1) {
                        transform.position.set(x, y + 1, z);
                        transform.scale.setScalar(scale);
                        transform.updateMatrix();
                        trunkInstances.setMatrixAt(trunkIndex, transform.matrix);
                        trunkIndex += 1;
                }

                for (let y = 4; y <= 6; y += 1) {
                        for (let offsetX = -2; offsetX <= 2; offsetX += 1) {
                                for (let offsetZ = -2; offsetZ <= 2; offsetZ += 1) {
                                        if (Math.abs(offsetX) + Math.abs(offsetZ) < 4 || y === 5) {
                                                leafPositions.push({
                                                        x: x + offsetX * scale,
                                                        y: y + 1,
                                                        z: z + offsetZ * scale,
                                                        scale
                                                });
                                        }
                                }
                        }
                }
        });

        trunkInstances.count = trunkIndex;
        trunkInstances.instanceMatrix.needsUpdate = true;
        scene.add(trunkInstances);

        const leafInstances = new THREE.InstancedMesh(cubeGeometry, leaves, leafPositions.length);
        leafPositions.forEach((block, index) => {
                transform.position.set(block.x, block.y, block.z);
                transform.scale.setScalar(block.scale);
                transform.updateMatrix();
                leafInstances.setMatrixAt(index, transform.matrix);
        });
        leafInstances.instanceMatrix.needsUpdate = true;
        scene.add(leafInstances);

        const cloudGroup = new THREE.Group();
        function addCloud(x, y, z, width) {
                for (let block = 0; block < width; block += 1) {
                        const puff = new THREE.Mesh(cubeGeometry, cloudMaterial);
                        puff.position.set(x + block * 0.9, y + (block % 2) * 0.35, z);
                        puff.scale.set(0.95, 0.65, 0.8);
                        cloudGroup.add(puff);
                }
        }
        addCloud(-10, 8, -8, 6);
        addCloud(7, 10, -10, 5);
        addCloud(17, 7, -5, 4);
        scene.add(cloudGroup);

        const sun = new THREE.Mesh(
                new THREE.BoxGeometry(3.2, 3.2, 0.3),
                new THREE.MeshBasicMaterial({ color: 0xf5d36f })
        );
        sun.position.set(11, 10, -18);
        scene.add(sun);

        const floatingCubes = [];
        const floatingMaterials = [grassMaterials, stone, [leaves, leaves, leaves, leaves, leaves, leaves]];
        [[-8, 4, 1], [5, 6, -1], [15, 4, 3]].forEach(([x, y, z], index) => {
                const cube = new THREE.Mesh(cubeGeometry, floatingMaterials[index]);
                cube.position.set(x, y, z);
                cube.scale.setScalar(index === 1 ? 1.35 : 0.9);
                scene.add(cube);
                floatingCubes.push({ cube, phase: index * 1.7, baseY: y });
        });

        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
        const clock = new THREE.Clock();
        let frame = 0;
        let visible = true;

        function resize() {
                const width = container.clientWidth;
                const height = container.clientHeight;
                if (!width || !height) return;
                renderer.setSize(width, height, false);
                camera.aspect = width / height;
                if (camera.aspect < 1) {
                        camera.fov = 52;
                        camera.position.set(0, 15, 42);
                } else {
                        camera.fov = 42;
                        camera.position.set(0, 9, 25);
                }
                camera.lookAt(0, 3, 0);
                camera.updateProjectionMatrix();
                renderer.render(scene, camera);
        }

        function animate() {
                frame = 0;
                if (visible && !reducedMotion.matches) {
                        const elapsed = clock.getElapsedTime();
                        cloudGroup.position.x = Math.sin(elapsed * 0.12) * 3;
                        floatingCubes.forEach(({ cube, phase, baseY }) => {
                                cube.rotation.x = elapsed * 0.28 + phase;
                                cube.rotation.y = elapsed * 0.4 + phase;
                                cube.position.y = baseY + Math.sin(elapsed * 0.8 + phase) * 0.45;
                        });
                        camera.position.x = Math.sin(elapsed * 0.1) * 0.45;
                        camera.lookAt(0, 3, 0);
                        renderer.render(scene, camera);
                        frame = window.requestAnimationFrame(animate);
                }
        }

        function updateAnimation() {
                if (frame) window.cancelAnimationFrame(frame);
                if (reducedMotion.matches || !visible) {
                        renderer.render(scene, camera);
                } else {
                        frame = window.requestAnimationFrame(animate);
                }
        }

        const observer = new IntersectionObserver(([entry]) => {
                visible = entry.isIntersecting;
                updateAnimation();
        });
        observer.observe(container);
        new ResizeObserver(resize).observe(container);
        reducedMotion.addEventListener("change", updateAnimation);
        document.addEventListener("visibilitychange", () => {
                visible = !document.hidden && container.getBoundingClientRect().bottom > 0;
                updateAnimation();
        });
        resize();
        updateAnimation();
}
