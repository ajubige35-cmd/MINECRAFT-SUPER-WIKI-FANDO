(() => {
        const THREE = window.THREE;
        const container = document.getElementById("block-game-scene");
        if (!THREE || !container) return;

        const scene = new THREE.Scene();
        scene.fog = new THREE.Fog(0xbadbd4, 18, 34);

        const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, preserveDrawingBuffer: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.setClearColor(0x000000, 0);
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.domElement.tabIndex = 0;
        renderer.domElement.setAttribute("aria-label", container.getAttribute("aria-label"));
        container.prepend(renderer.domElement);

        const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
        camera.position.set(10, 9, 13);
        camera.lookAt(0, 0, 0);

        scene.add(new THREE.HemisphereLight(0xe4f6ff, 0x665039, 1.2));
        const sunlight = new THREE.DirectionalLight(0xffe2a4, 1.5);
        sunlight.position.set(-8, 14, 10);
        sunlight.castShadow = true;
        sunlight.shadow.mapSize.set(1024, 1024);
        sunlight.shadow.camera.left = -12;
        sunlight.shadow.camera.right = 12;
        sunlight.shadow.camera.top = 12;
        sunlight.shadow.camera.bottom = -12;
        sunlight.shadow.camera.far = 36;
        sunlight.shadow.camera.updateProjectionMatrix();
        sunlight.shadow.bias = -0.0005;
        sunlight.shadow.normalBias = 0.02;
        scene.add(sunlight);

        function makePixelTexture(base, accents, seed) {
                const canvas = document.createElement("canvas");
                canvas.width = 16;
                canvas.height = 16;
                const context = canvas.getContext("2d");
                context.fillStyle = base;
                context.fillRect(0, 0, 16, 16);

                let value = seed;
                for (let pixel = 0; pixel < 64; pixel += 1) {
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
        const grassSide = new THREE.MeshLambertMaterial({
                map: makePixelTexture("#79583b", ["#6eaa3d", "#684a33", "#896646"], 29)
        });
        const dirtMaterial = new THREE.MeshLambertMaterial({
                map: makePixelTexture("#79583b", ["#684a33", "#896646", "#755238"], 41)
        });
        const stoneMaterial = new THREE.MeshLambertMaterial({
                map: makePixelTexture("#77766d", ["#8b8980", "#65645f", "#98958b"], 79)
        });
        const materials = {
                grass: [grassSide, grassSide, grassTop, dirtMaterial, grassSide, grassSide],
                dirt: dirtMaterial,
                stone: stoneMaterial
        };
        const geometry = new THREE.BoxGeometry(1, 1, 1);
        const groundTexture = makePixelTexture("#71834b", ["#788a50", "#697b45", "#829052"], 97);
        groundTexture.wrapS = THREE.RepeatWrapping;
        groundTexture.wrapT = THREE.RepeatWrapping;
        groundTexture.repeat.set(18, 18);
        const ground = new THREE.Mesh(
                new THREE.PlaneGeometry(100, 100),
                new THREE.MeshLambertMaterial({ map: groundTexture })
        );
        ground.rotation.x = -Math.PI / 2;
        ground.position.y = -2.51;
        ground.receiveShadow = true;
        scene.add(ground);
        const blocks = new Map();
        const miningAnimations = new Map();
        const crackTextures = [];
        const inventory = { grass: 8, dirt: 8, stone: 8 };
        const initialInventory = { ...inventory };
        const raycaster = new THREE.Raycaster();
        const pointer = new THREE.Vector2();
        const scoreOutput = document.getElementById("block-game-score");
        const status = document.getElementById("block-game-status");
        const inventoryOutputs = new Map(
                [...document.querySelectorAll("[data-inventory]")].map(output => [output.dataset.inventory, output])
        );
        let selectedBlock = "grass";
        let mode = "mine";
        let mined = 0;
        let miningFrame = 0;

        [
                [[16, 16, 12, 10], [16, 16, 20, 23]],
                [[16, 16, 8, 17], [16, 16, 24, 13], [12, 10, 9, 5], [20, 23, 25, 28]],
                [[16, 16, 13, 7], [16, 16, 19, 20], [8, 17, 5, 23], [24, 13, 28, 9]],
                [[16, 16, 6, 12], [16, 16, 22, 26], [13, 7, 11, 3], [19, 20, 22, 16], [6, 12, 3, 8]]
        ].forEach(segments => {
                const canvas = document.createElement("canvas");
                canvas.width = 32;
                canvas.height = 32;
                const context = canvas.getContext("2d");
                context.strokeStyle = "rgba(35, 29, 22, 0.88)";
                context.lineWidth = 2;
                context.lineCap = "square";
                segments.forEach(([startX, startY, endX, endY]) => {
                        context.beginPath();
                        context.moveTo(startX, startY);
                        context.lineTo(endX, endY);
                        context.stroke();
                });
                const texture = new THREE.CanvasTexture(canvas);
                texture.magFilter = THREE.NearestFilter;
                texture.minFilter = THREE.NearestFilter;
                crackTextures.push(texture);
        });

        function blockKey(x, y, z) {
                return `${x},${y},${z}`;
        }

        function addBlock(x, y, z, type) {
                const mesh = new THREE.Mesh(geometry, materials[type]);
                mesh.position.set(x, y, z);
                mesh.castShadow = true;
                mesh.receiveShadow = true;
                mesh.userData = { x, y, z, type };
                scene.add(mesh);
                blocks.set(blockKey(x, y, z), mesh);
        }

        function buildTerrain() {
                for (let x = -4; x <= 4; x += 1) {
                        for (let z = -4; z <= 4; z += 1) {
                                const height = Math.floor((Math.sin(x * 0.78) + Math.cos(z * 0.67) + 1.2) * 0.55);
                                for (let y = -2; y <= height; y += 1) {
                                        const type = y === height ? "grass" : y >= -1 ? "dirt" : "stone";
                                        addBlock(x, y, z, type);
                                }
                        }
                }
                container.dataset.remainingBlocks = String(blocks.size);
        }

        function updateInventory() {
                inventoryOutputs.forEach((output, type) => {
                        output.textContent = String(inventory[type]);
                });
                scoreOutput.textContent = String(mined);
                container.dataset.remainingBlocks = String(blocks.size);
        }

        function setStatus(message) {
                status.textContent = message;
        }

        function animateMining(timestamp) {
                miningFrame = 0;
                miningAnimations.forEach((animation, mesh) => {
                        const progress = Math.min((timestamp - animation.startedAt) / 680, 1);
                        const crackStage = Math.min(crackTextures.length, Math.floor(progress * crackTextures.length) + 1);
                        if (crackStage !== animation.crackStage) {
                                animation.crackStage = crackStage;
                                animation.overlay.material.map = crackTextures[crackStage - 1];
                        }

                        const shrink = Math.max(0, (progress - 0.55) / 0.45);
                        const scale = 1 - shrink * 0.98;
                        mesh.scale.setScalar(scale);
                        animation.overlay.scale.setScalar(scale * 1.015);

                        if (progress === 1) {
                                scene.remove(animation.overlay);
                                scene.remove(mesh);
                                blocks.delete(animation.key);
                                inventory[animation.type] += 1;
                                mined += 1;
                                miningAnimations.delete(mesh);
                                updateInventory();
                                setStatus(`${animation.type[0].toUpperCase()}${animation.type.slice(1)} mined`);
                        }
                });

                renderer.render(scene, camera);
                if (miningAnimations.size) {
                        miningFrame = window.requestAnimationFrame(animateMining);
                }
        }

        function beginMining(mesh) {
                if (miningAnimations.has(mesh)) return;
                const { x, y, z, type } = mesh.userData;
                const overlay = new THREE.Mesh(
                        geometry,
                        new THREE.MeshBasicMaterial({
                                map: crackTextures[0],
                                transparent: true,
                                depthWrite: false,
                                polygonOffset: true,
                                polygonOffsetFactor: -1
                        })
                );
                overlay.position.copy(mesh.position);
                overlay.scale.setScalar(1.015);
                scene.add(overlay);
                miningAnimations.set(mesh, {
                        overlay,
                        startedAt: performance.now(),
                        crackStage: 1,
                        key: blockKey(x, y, z),
                        type
                });
                setStatus(`Mining ${type}...`);
                if (!miningFrame) {
                        miningFrame = window.requestAnimationFrame(animateMining);
                }
        }

        function getBlockAt(clientX, clientY) {
                const bounds = renderer.domElement.getBoundingClientRect();
                pointer.x = ((clientX - bounds.left) / bounds.width) * 2 - 1;
                pointer.y = -((clientY - bounds.top) / bounds.height) * 2 + 1;
                raycaster.setFromCamera(pointer, camera);
                return raycaster.intersectObjects([...blocks.values()], false)[0] || null;
        }

        function interact(hit) {
                if (!hit) return;
                const { x, y, z, type } = hit.object.userData;
                if (mode === "mine") {
                        beginMining(hit.object);
                        return;
                }

                const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld).round();
                const placement = { x: x + normal.x, y: y + normal.y, z: z + normal.z };
                if (blocks.has(blockKey(placement.x, placement.y, placement.z))) {
                        setStatus("Space is occupied");
                        return;
                }
                if (inventory[selectedBlock] === 0) {
                        setStatus(`No ${selectedBlock} blocks`);
                        return;
                }

                addBlock(placement.x, placement.y, placement.z, selectedBlock);
                inventory[selectedBlock] -= 1;
                updateInventory();
                setStatus(`${selectedBlock[0].toUpperCase()}${selectedBlock.slice(1)} placed`);
                renderer.render(scene, camera);
        }

        renderer.domElement.addEventListener("pointerdown", event => {
                if (event.button !== 0) return;
                interact(getBlockAt(event.clientX, event.clientY));
        });
        renderer.domElement.addEventListener("keydown", event => {
                if (event.key !== "Enter" && event.code !== "Space") return;
                event.preventDefault();
                raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
                interact(raycaster.intersectObjects([...blocks.values()], false)[0] || null);
        });

        document.querySelectorAll("[data-game-mode]").forEach(button => {
                button.addEventListener("click", () => {
                        mode = button.dataset.gameMode;
                        document.querySelectorAll("[data-game-mode]").forEach(modeButton => {
                                const isActive = modeButton === button;
                                modeButton.classList.toggle("is-active", isActive);
                                modeButton.setAttribute("aria-pressed", String(isActive));
                        });
                        setStatus(mode === "mine" ? "Mine mode" : "Place mode");
                });
        });

        document.querySelectorAll("[data-block]").forEach(button => {
                button.addEventListener("click", () => {
                        selectedBlock = button.dataset.block;
                        document.querySelectorAll("[data-block]").forEach(blockButton => {
                                const isSelected = blockButton === button;
                                blockButton.classList.toggle("is-selected", isSelected);
                                blockButton.setAttribute("aria-pressed", String(isSelected));
                        });
                        setStatus(`${selectedBlock[0].toUpperCase()}${selectedBlock.slice(1)} selected`);
                });
        });

        document.getElementById("block-game-reset").addEventListener("click", () => {
                if (miningFrame) {
                        window.cancelAnimationFrame(miningFrame);
                        miningFrame = 0;
                }
                miningAnimations.forEach((animation, mesh) => {
                        scene.remove(animation.overlay);
                        mesh.scale.setScalar(1);
                });
                miningAnimations.clear();
                blocks.forEach(block => scene.remove(block));
                blocks.clear();
                Object.assign(inventory, initialInventory);
                mined = 0;
                selectedBlock = "grass";
                mode = "mine";
                document.querySelectorAll("[data-game-mode]").forEach(button => {
                        const isActive = button.dataset.gameMode === mode;
                        button.classList.toggle("is-active", isActive);
                        button.setAttribute("aria-pressed", String(isActive));
                });
                document.querySelectorAll("[data-block]").forEach(button => {
                        const isSelected = button.dataset.block === selectedBlock;
                        button.classList.toggle("is-selected", isSelected);
                        button.setAttribute("aria-pressed", String(isSelected));
                });
                buildTerrain();
                updateInventory();
                setStatus("World reset");
                renderer.render(scene, camera);
        });

        function resize() {
                const width = container.clientWidth;
                const height = container.clientHeight;
                if (!width || !height) return;
                renderer.setSize(width, height, false);
                camera.aspect = width / height;
                const portrait = camera.aspect < 1;
                camera.fov = portrait ? 45 : 36;
                camera.position.set(portrait ? 7 : 8, portrait ? 8 : 7, 10);
                camera.lookAt(0, 0, 0);
                camera.updateProjectionMatrix();
                renderer.render(scene, camera);
        }

        buildTerrain();
        updateInventory();
        const observer = new ResizeObserver(resize);
        observer.observe(container);
        resize();
})();