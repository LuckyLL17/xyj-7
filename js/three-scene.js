/**
 * Three.js 3D场景模块
 * 处理3D场景的渲染、家具放置、移动旋转、光影效果等
 */

const ThreeScene = {
    scene: null,
    camera: null,
    renderer: null,
    controls: null,
    raycaster: null,
    mouse: null,
    
    wallsGroup: null,
    furnitureGroup: null,
    floorGroup: null,
    
    selectedFurniture: null,
    furnitureItems: [],
    
    floorplanData: null,
    lights: [],
    
    isDraggingFurniture: false,
    dragStartPosition: null,
    draggedFurniture: null,
    
    moveSpeed: 0.1,
    rotateSpeed: 0.05,
    
    animationId: null,
    
    init: function() {
        this.setupScene();
        this.setupCamera();
        this.setupRenderer();
        this.setupControls();
        this.setupLights();
        this.setupGround();
        this.bindEvents();
        this.animate();
        
        // 创建一个默认的空房间
        this.createDefaultRoom();
    },
    
    setupScene: function() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0xf0f0f0);
        
        // 雾效
        this.scene.fog = new THREE.Fog(0xf0f0f0, 10, 100);
        
        // 创建组
        this.wallsGroup = new THREE.Group();
        this.furnitureGroup = new THREE.Group();
        this.floorGroup = new THREE.Group();
        
        this.scene.add(this.wallsGroup);
        this.scene.add(this.furnitureGroup);
        this.scene.add(this.floorGroup);
    },
    
    setupCamera: function() {
        const canvas = document.getElementById('three-scene');
        const aspect = canvas.clientWidth / canvas.clientHeight;
        
        this.camera = new THREE.PerspectiveCamera(60, aspect, 0.1, 1000);
        this.camera.position.set(10, 8, 10);
        this.camera.lookAt(4, 0, 3);
    },
    
    setupRenderer: function() {
        const canvas = document.getElementById('three-scene');
        
        this.renderer = new THREE.WebGLRenderer({
            canvas: canvas,
            antialias: true,
            alpha: true
        });
        
        this.renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.outputEncoding = THREE.sRGBEncoding;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.0;
    },
    
    setupControls: function() {
        this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.screenSpacePanning = false;
        this.controls.minDistance = 2;
        this.controls.maxDistance = 50;
        this.controls.maxPolarAngle = Math.PI / 2;
        this.controls.target.set(4, 0, 3);
        
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
    },
    
    setupLights: function() {
        // 环境光
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
        this.scene.add(ambientLight);
        
        // 主光源（方向光）
        const mainLight = new THREE.DirectionalLight(0xffffff, 0.8);
        mainLight.position.set(10, 15, 10);
        mainLight.castShadow = true;
        
        // 调整阴影参数
        mainLight.shadow.mapSize.width = 2048;
        mainLight.shadow.mapSize.height = 2048;
        mainLight.shadow.camera.near = 0.5;
        mainLight.shadow.camera.far = 50;
        mainLight.shadow.camera.left = -20;
        mainLight.shadow.camera.right = 20;
        mainLight.shadow.camera.top = 20;
        mainLight.shadow.camera.bottom = -20;
        
        this.scene.add(mainLight);
        this.lights.push(mainLight);
        
        // 半球光
        const hemiLight = new THREE.HemisphereLight(0xffffff, 0x444444, 0.6);
        hemiLight.position.set(0, 20, 0);
        this.scene.add(hemiLight);
        this.lights.push(hemiLight);
        
        // 点光源（室内灯光）
        const pointLight1 = new THREE.PointLight(0xffd700, 0.5, 20);
        pointLight1.position.set(4, 2.5, 3);
        pointLight1.castShadow = true;
        this.scene.add(pointLight1);
        this.lights.push(pointLight1);
        
        // 装饰性吊灯模型
        this.createChandelier(4, 2.5, 3);
    },
    
    createChandelier: function(x, y, z) {
        const group = new THREE.Group();
        
        // 灯杆
        const poleGeometry = new THREE.CylinderGeometry(0.02, 0.02, y - 0.3, 8);
        const poleMaterial = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.2 });
        const pole = new THREE.Mesh(poleGeometry, poleMaterial);
        pole.position.set(0, (y - 0.3) / 2, 0);
        group.add(pole);
        
        // 灯罩
        const shadeGeometry = new THREE.ConeGeometry(0.3, 0.4, 16, 1, true);
        const shadeMaterial = new THREE.MeshStandardMaterial({ 
            color: 0xffffcc, 
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.8
        });
        const shade = new THREE.Mesh(shadeGeometry, shadeMaterial);
        shade.position.set(0, 0, 0);
        group.add(shade);
        
        // 灯泡
        const bulbGeometry = new THREE.SphereGeometry(0.08, 16, 16);
        const bulbMaterial = new THREE.MeshStandardMaterial({ 
            color: 0xffff00, 
            emissive: 0xffff00,
            emissiveIntensity: 0.5
        });
        const bulb = new THREE.Mesh(bulbGeometry, bulbMaterial);
        bulb.position.set(0, 0, 0);
        group.add(bulb);
        
        group.position.set(x, y, z);
        this.scene.add(group);
    },
    
    setupGround: function() {
        // 创建地板
        const floorGeometry = new THREE.PlaneGeometry(20, 20);
        const floorMaterial = new THREE.MeshStandardMaterial({
            color: 0x8B7355,
            roughness: 0.8,
            metalness: 0.1
        });
        const floor = new THREE.Mesh(floorGeometry, floorMaterial);
        floor.rotation.x = -Math.PI / 2;
        floor.receiveShadow = true;
        this.floorGroup.add(floor);
        
        // 添加网格辅助线
        const gridHelper = new THREE.GridHelper(20, 40, 0xcccccc, 0xeeeeee);
        gridHelper.position.y = 0.01;
        this.scene.add(gridHelper);
    },
    
    createDefaultRoom: function() {
        // 创建一个默认的空房间 (8x6米)
        this.clearWalls();
        
        const wallHeight = 2.8;
        const wallThickness = 0.2;
        const wallColor = 0xffffff;
        
        // 墙材质
        const wallMaterial = new THREE.MeshStandardMaterial({
            color: wallColor,
            roughness: 0.9,
            metalness: 0.0
        });
        
        // 前墙 (Z=0)
        this.createWall(4, wallHeight / 2, 0, 8, wallHeight, wallThickness, 0, wallMaterial);
        
        // 后墙 (Z=6)
        this.createWall(4, wallHeight / 2, 6, 8, wallHeight, wallThickness, 0, wallMaterial);
        
        // 左墙 (X=0)
        this.createWall(0, wallHeight / 2, 3, wallThickness, wallHeight, 6, 0, wallMaterial);
        
        // 右墙 (X=8)
        this.createWall(8, wallHeight / 2, 3, wallThickness, wallHeight, 6, 0, wallMaterial);
        
        // 调整地板大小
        this.floorGroup.children[0].geometry.dispose();
        const floorGeometry = new THREE.PlaneGeometry(8, 6);
        this.floorGroup.children[0].geometry = floorGeometry;
        this.floorGroup.children[0].position.set(4, 0, 3);
    },
    
    createWall: function(x, y, z, width, height, depth, rotation, material) {
        const wallGeometry = new THREE.BoxGeometry(width, height, depth);
        const wall = new THREE.Mesh(wallGeometry, material);
        wall.position.set(x, y, z);
        wall.rotation.y = rotation;
        wall.castShadow = true;
        wall.receiveShadow = true;
        this.wallsGroup.add(wall);
        
        return wall;
    },
    
    clearWalls: function() {
        while (this.wallsGroup.children.length > 0) {
            const child = this.wallsGroup.children[0];
            if (child.geometry) child.geometry.dispose();
            if (child.material) {
                if (Array.isArray(child.material)) {
                    child.material.forEach(m => m.dispose());
                } else {
                    child.material.dispose();
                }
            }
            this.wallsGroup.remove(child);
        }
    },
    
    loadFloorplanData: function(floorplanData) {
        if (!floorplanData || !floorplanData.walls) {
            console.warn('Invalid floorplan data');
            return;
        }
        
        // 清除现有墙体
        this.clearWalls();
        
        const wallMaterial = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            roughness: 0.9,
            metalness: 0.0
        });
        
        const walls = floorplanData.walls;
        const doors = floorplanData.doors || [];
        const windows = floorplanData.windows || [];
        const defaultHeight = floorplanData.wallHeight || 2.8;
        const defaultThickness = floorplanData.wallThickness || 0.2;
        
        // 用于计算地板边界
        let minX = Infinity, maxX = -Infinity;
        let minZ = Infinity, maxZ = -Infinity;
        
        // 创建所有墙体
        walls.forEach(wall => {
            const startX = wall.start.x;
            const startZ = wall.start.y;  // 户型图的 y 对应 3D 的 z
            const endX = wall.end.x;
            const endZ = wall.end.y;      // 户型图的 y 对应 3D 的 z
            
            // 计算墙体中心点
            const centerX = (startX + endX) / 2;
            const centerZ = (startZ + endZ) / 2;
            
            // 计算墙体长度
            const dx = endX - startX;
            const dz = endZ - startZ;
            const length = Math.sqrt(dx * dx + dz * dz);
            
            // 计算旋转角度 (绕 Y 轴)
            // 关键修复：使用 -Math.atan2(dz, dx) 而不是 Math.atan2(dx, dz)
            // atan2(dz, dx) 给出从正 X 轴到 (dx, dz) 的角度
            // 取负号是因为 Three.js 的 rotation.y 旋转方向与期望相反
            const rotation = -Math.atan2(dz, dx);
            
            // 墙体参数
            const height = wall.height || defaultHeight;
            const thickness = wall.thickness || defaultThickness;
            
            // 更新边界
            minX = Math.min(minX, startX, endX);
            maxX = Math.max(maxX, startX, endX);
            minZ = Math.min(minZ, startZ, endZ);
            maxZ = Math.max(maxZ, startZ, endZ);
            
            // 创建墙体：width 是墙体长度，depth 是墙体厚度
            // BoxGeometry(width, height, depth)
            // rotation.y 是绕 Y 轴的旋转
            this.createWall(
                centerX,                    // x: 中心 X
                height / 2,                 // y: 中心高度
                centerZ,                    // z: 中心 Z (户型图的 y)
                length,                     // width: 墙体长度
                height,                     // height: 墙体高度
                thickness,                  // depth: 墙体厚度
                rotation,                   // rotation: 绕 Y 轴旋转（已修复）
                wallMaterial
            );
        });
        
        // 创建门
        doors.forEach(door => {
            this.createDoorVisual(door, walls, defaultHeight, defaultThickness);
        });
        
        // 创建窗
        windows.forEach(window => {
            this.createWindowVisual(window, walls, defaultHeight, defaultThickness);
        });
        
        // 调整地板大小以匹配户型图
        if (walls.length > 0) {
            // 添加一些边距
            const margin = 1;
            const floorWidth = maxX - minX + margin * 2;
            const floorDepth = maxZ - minZ + margin * 2;
            const floorCenterX = (minX + maxX) / 2;
            const floorCenterZ = (minZ + maxZ) / 2;
            
            // 确保地板至少有一定大小
            const finalWidth = Math.max(floorWidth, 1);
            const finalDepth = Math.max(floorDepth, 1);
            
            // 更新地板
            if (this.floorGroup.children.length > 0) {
                const floor = this.floorGroup.children[0];
                floor.geometry.dispose();
                floor.geometry = new THREE.PlaneGeometry(finalWidth, finalDepth);
                floor.position.set(floorCenterX, 0, floorCenterZ);
            }
            
            // 更新网格辅助线
            const oldGrid = this.scene.getObjectByName('gridHelper');
            if (oldGrid) {
                this.scene.remove(oldGrid);
            }
            const gridSize = Math.max(finalWidth, finalDepth, 10);
            const gridHelper = new THREE.GridHelper(gridSize, Math.ceil(gridSize), 0xcccccc, 0xeeeeee);
            gridHelper.name = 'gridHelper';
            gridHelper.position.y = 0.01;
            this.scene.add(gridHelper);
        }
        
        // 保存户型图数据
        this.floorplanData = floorplanData;
        
        console.log('3D户型图已生成，墙体数量:', walls.length, '门:', doors.length, '窗:', windows.length);
    },
    
    findNearestWall: function(posX, posZ, walls) {
        let nearestWall = null;
        let minDist = Infinity;
        
        walls.forEach(wall => {
            const startX = wall.start.x;
            const startZ = wall.start.y;
            const endX = wall.end.x;
            const endZ = wall.end.y;
            
            // 计算点到线段的距离
            const dx = endX - startX;
            const dz = endZ - startZ;
            const lengthSq = dx * dx + dz * dz;
            
            if (lengthSq === 0) return;
            
            let t = ((posX - startX) * dx + (posZ - startZ) * dz) / lengthSq;
            t = Math.max(0, Math.min(1, t));
            
            const nearestX = startX + t * dx;
            const nearestZ = startZ + t * dz;
            const dist = Math.sqrt(Math.pow(posX - nearestX, 2) + Math.pow(posZ - nearestZ, 2));
            
            if (dist < minDist) {
                minDist = dist;
                nearestWall = {
                    wall: wall,
                    nearestX: nearestX,
                    nearestZ: nearestZ,
                    dx: dx,
                    dz: dz,
                    t: t
                };
            }
        });
        
        return nearestWall;
    },
    
    createDoorVisual: function(door, walls, defaultHeight, defaultThickness) {
        const posX = door.position.x;
        const posZ = door.position.y;  // 户型图的 y 对应 3D 的 z
        const doorWidth = door.width || 0.9;
        const doorHeight = door.height || 2.1;
        
        // 找到最近的墙
        const nearestWallInfo = this.findNearestWall(posX, posZ, walls);
        if (!nearestWallInfo) return;
        
        const { wall, nearestX, nearestZ, dx, dz } = nearestWallInfo;
        
        // 计算墙的旋转角度
        const wallRotation = -Math.atan2(dz, dx);
        
        // 门的材质
        const doorFrameMaterial = new THREE.MeshStandardMaterial({
            color: 0x8B4513,  // 棕色门框
            roughness: 0.7,
            metalness: 0.1
        });
        
        const doorPanelMaterial = new THREE.MeshStandardMaterial({
            color: 0xDEB887,  // 浅棕色门板
            roughness: 0.6,
            metalness: 0.05
        });
        
        // 创建门框（上、左、右）
        const frameThickness = 0.1;
        const wallThickness = wall.thickness || defaultThickness;
        
        // 上门框
        const topFrameGeometry = new THREE.BoxGeometry(doorWidth + frameThickness * 2, frameThickness, wallThickness + 0.02);
        const topFrame = new THREE.Mesh(topFrameGeometry, doorFrameMaterial);
        topFrame.position.set(nearestX, doorHeight, nearestZ);
        topFrame.rotation.y = wallRotation;
        topFrame.castShadow = true;
        topFrame.receiveShadow = true;
        this.wallsGroup.add(topFrame);
        
        // 左门框
        const leftFrameGeometry = new THREE.BoxGeometry(frameThickness, doorHeight, wallThickness + 0.02);
        const leftFrame = new THREE.Mesh(leftFrameGeometry, doorFrameMaterial);
        leftFrame.position.set(nearestX - doorWidth / 2, doorHeight / 2, nearestZ);
        leftFrame.rotation.y = wallRotation;
        leftFrame.castShadow = true;
        leftFrame.receiveShadow = true;
        this.wallsGroup.add(leftFrame);
        
        // 右门框
        const rightFrame = new THREE.Mesh(leftFrameGeometry, doorFrameMaterial);
        rightFrame.position.set(nearestX + doorWidth / 2, doorHeight / 2, nearestZ);
        rightFrame.rotation.y = wallRotation;
        rightFrame.castShadow = true;
        rightFrame.receiveShadow = true;
        this.wallsGroup.add(rightFrame);
        
        // 门板（略微偏移以区分）
        const doorPanelGeometry = new THREE.BoxGeometry(doorWidth - frameThickness * 2, doorHeight - frameThickness, wallThickness * 0.6);
        const doorPanel = new THREE.Mesh(doorPanelGeometry, doorPanelMaterial);
        doorPanel.position.set(nearestX, doorHeight / 2 - frameThickness / 2, nearestZ);
        doorPanel.rotation.y = wallRotation;
        doorPanel.castShadow = true;
        doorPanel.receiveShadow = true;
        this.wallsGroup.add(doorPanel);
    },
    
    createWindowVisual: function(window, walls, defaultHeight, defaultThickness) {
        const posX = window.position.x;
        const posZ = window.position.y;  // 户型图的 y 对应 3D 的 z
        const windowWidth = window.width || 1.5;
        const windowHeight = window.height || 1.2;
        const windowElevation = window.elevation || 0.9;
        
        // 找到最近的墙
        const nearestWallInfo = this.findNearestWall(posX, posZ, walls);
        if (!nearestWallInfo) return;
        
        const { wall, nearestX, nearestZ, dx, dz } = nearestWallInfo;
        
        // 计算墙的旋转角度
        const wallRotation = -Math.atan2(dz, dx);
        
        // 窗的材质
        const windowFrameMaterial = new THREE.MeshStandardMaterial({
            color: 0xE8E8E8,  // 白色窗框
            roughness: 0.5,
            metalness: 0.3
        });
        
        const windowGlassMaterial = new THREE.MeshStandardMaterial({
            color: 0x87CEEB,  // 浅蓝色玻璃
            roughness: 0.1,
            metalness: 0.5,
            transparent: true,
            opacity: 0.6
        });
        
        // 创建窗框（上、下、左、右）
        const frameThickness = 0.08;
        const wallThickness = wall.thickness || defaultThickness;
        
        // 上窗框
        const topFrameGeometry = new THREE.BoxGeometry(windowWidth + frameThickness * 2, frameThickness, wallThickness + 0.02);
        const topFrame = new THREE.Mesh(topFrameGeometry, windowFrameMaterial);
        topFrame.position.set(nearestX, windowElevation + windowHeight, nearestZ);
        topFrame.rotation.y = wallRotation;
        topFrame.castShadow = true;
        topFrame.receiveShadow = true;
        this.wallsGroup.add(topFrame);
        
        // 下窗框
        const bottomFrame = new THREE.Mesh(topFrameGeometry, windowFrameMaterial);
        bottomFrame.position.set(nearestX, windowElevation, nearestZ);
        bottomFrame.rotation.y = wallRotation;
        bottomFrame.castShadow = true;
        bottomFrame.receiveShadow = true;
        this.wallsGroup.add(bottomFrame);
        
        // 左窗框
        const leftFrameGeometry = new THREE.BoxGeometry(frameThickness, windowHeight + frameThickness * 2, wallThickness + 0.02);
        const leftFrame = new THREE.Mesh(leftFrameGeometry, windowFrameMaterial);
        leftFrame.position.set(nearestX - windowWidth / 2, windowElevation + windowHeight / 2, nearestZ);
        leftFrame.rotation.y = wallRotation;
        leftFrame.castShadow = true;
        leftFrame.receiveShadow = true;
        this.wallsGroup.add(leftFrame);
        
        // 右窗框
        const rightFrame = new THREE.Mesh(leftFrameGeometry, windowFrameMaterial);
        rightFrame.position.set(nearestX + windowWidth / 2, windowElevation + windowHeight / 2, nearestZ);
        rightFrame.rotation.y = wallRotation;
        rightFrame.castShadow = true;
        rightFrame.receiveShadow = true;
        this.wallsGroup.add(rightFrame);
        
        // 玻璃
        const glassGeometry = new THREE.BoxGeometry(windowWidth - frameThickness * 2, windowHeight - frameThickness * 2, wallThickness * 0.4);
        const glass = new THREE.Mesh(glassGeometry, windowGlassMaterial);
        glass.position.set(nearestX, windowElevation + windowHeight / 2, nearestZ);
        glass.rotation.y = wallRotation;
        glass.castShadow = false;
        glass.receiveShadow = true;
        this.wallsGroup.add(glass);
    },
    
    clearFurniture: function() {
        while (this.furnitureGroup.children.length > 0) {
            const child = this.furnitureGroup.children[0];
            if (child.geometry) child.geometry.dispose();
            if (child.material) {
                if (Array.isArray(child.material)) {
                    child.material.forEach(m => m.dispose());
                } else {
                    child.material.dispose();
                }
            }
            this.furnitureGroup.remove(child);
        }
        this.furnitureItems = [];
        this.selectedFurniture = null;
    },
    
    createFurniture: function(furnitureData) {
        const { name, color, dimensions, material, price, id, category } = furnitureData;
        
        let mesh;
        
        // 根据家具类型创建不同的几何体
        switch (category) {
            case 'living':
                if (name.includes('沙发')) {
                    mesh = this.createSofa(dimensions, color);
                } else if (name.includes('茶几')) {
                    mesh = this.createCoffeeTable(dimensions, color);
                } else if (name.includes('电视柜')) {
                    mesh = this.createCabinet(dimensions, color);
                } else if (name.includes('书架')) {
                    mesh = this.createBookshelf(dimensions, color);
                } else {
                    mesh = this.createGenericFurniture(dimensions, color);
                }
                break;
                
            case 'bedroom':
                if (name.includes('床')) {
                    mesh = this.createBed(dimensions, color);
                } else if (name.includes('衣柜')) {
                    mesh = this.createWardrobe(dimensions, color);
                } else if (name.includes('床头柜')) {
                    mesh = this.createNightstand(dimensions, color);
                } else if (name.includes('梳妆台')) {
                    mesh = this.createDresser(dimensions, color);
                } else {
                    mesh = this.createGenericFurniture(dimensions, color);
                }
                break;
                
            case 'dining':
                if (name.includes('餐桌')) {
                    mesh = this.createDiningTable(dimensions, color);
                } else if (name.includes('餐椅')) {
                    mesh = this.createChair(dimensions, color);
                } else if (name.includes('餐边柜')) {
                    mesh = this.createCabinet(dimensions, color);
                } else {
                    mesh = this.createGenericFurniture(dimensions, color);
                }
                break;
                
            case 'kitchen':
                mesh = this.createKitchenCabinet(dimensions, color);
                break;
                
            case 'bathroom':
                if (name.includes('马桶')) {
                    mesh = this.createToilet(dimensions, color);
                } else if (name.includes('浴缸')) {
                    mesh = this.createBathtub(dimensions, color);
                } else {
                    mesh = this.createGenericFurniture(dimensions, color);
                }
                break;
                
            case 'office':
                if (name.includes('书桌') || name.includes('电脑桌')) {
                    mesh = this.createDesk(dimensions, color);
                } else if (name.includes('办公椅')) {
                    mesh = this.createOfficeChair(dimensions, color);
                } else if (name.includes('文件柜')) {
                    mesh = this.createFileCabinet(dimensions, color);
                } else {
                    mesh = this.createGenericFurniture(dimensions, color);
                }
                break;
                
            default:
                mesh = this.createGenericFurniture(dimensions, color);
        }
        
        // 存储家具数据
        mesh.userData = {
            id: id,
            name: name,
            price: price,
            color: color,
            dimensions: dimensions,
            material: material,
            category: category,
            originalColor: color
        };
        
        // 添加到场景
        this.furnitureGroup.add(mesh);
        this.furnitureItems.push(mesh);
        
        return mesh;
    },
    
    createGenericFurniture: function(dimensions, color) {
        const geometry = new THREE.BoxGeometry(
            dimensions.width,
            dimensions.height,
            dimensions.depth
        );
        const material = new THREE.MeshStandardMaterial({
            color: color,
            roughness: 0.7,
            metalness: 0.1
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.position.y = dimensions.height / 2;
        
        return mesh;
    },
    
    createSofa: function(dimensions, color) {
        const group = new THREE.Group();
        
        // 底座
        const baseGeometry = new THREE.BoxGeometry(dimensions.width, dimensions.height * 0.4, dimensions.depth);
        const baseMaterial = new THREE.MeshStandardMaterial({
            color: color,
            roughness: 0.9,
            metalness: 0.0
        });
        const base = new THREE.Mesh(baseGeometry, baseMaterial);
        base.position.y = dimensions.height * 0.2;
        base.castShadow = true;
        base.receiveShadow = true;
        group.add(base);
        
        // 靠背
        const backGeometry = new THREE.BoxGeometry(dimensions.width, dimensions.height * 0.6, dimensions.depth * 0.3);
        const back = new THREE.Mesh(backGeometry, baseMaterial);
        back.position.set(0, dimensions.height * 0.5, -dimensions.depth * 0.35);
        back.castShadow = true;
        back.receiveShadow = true;
        group.add(back);
        
        // 扶手
        const armGeometry = new THREE.BoxGeometry(dimensions.depth * 0.3, dimensions.height * 0.5, dimensions.depth * 0.8);
        const leftArm = new THREE.Mesh(armGeometry, baseMaterial);
        leftArm.position.set(-dimensions.width * 0.45, dimensions.height * 0.35, 0);
        leftArm.castShadow = true;
        group.add(leftArm);
        
        const rightArm = new THREE.Mesh(armGeometry, baseMaterial);
        rightArm.position.set(dimensions.width * 0.45, dimensions.height * 0.35, 0);
        rightArm.castShadow = true;
        group.add(rightArm);
        
        // 坐垫
        const cushionGeometry = new THREE.BoxGeometry(dimensions.width * 0.9, dimensions.height * 0.1, dimensions.depth * 0.7);
        const cushionMaterial = new THREE.MeshStandardMaterial({
            color: this.lightenColor(color, 20),
            roughness: 0.85,
            metalness: 0.0
        });
        const cushion = new THREE.Mesh(cushionGeometry, cushionMaterial);
        cushion.position.set(0, dimensions.height * 0.45, 0);
        cushion.castShadow = true;
        group.add(cushion);
        
        group.position.y = 0;
        return group;
    },
    
    createBed: function(dimensions, color) {
        const group = new THREE.Group();
        
        // 床架
        const frameGeometry = new THREE.BoxGeometry(dimensions.width, dimensions.height * 0.3, dimensions.depth);
        const frameMaterial = new THREE.MeshStandardMaterial({
            color: color,
            roughness: 0.7,
            metalness: 0.1
        });
        const frame = new THREE.Mesh(frameGeometry, frameMaterial);
        frame.position.y = dimensions.height * 0.15;
        frame.castShadow = true;
        frame.receiveShadow = true;
        group.add(frame);
        
        // 床垫
        const mattressGeometry = new THREE.BoxGeometry(dimensions.width * 0.95, dimensions.height * 0.3, dimensions.depth * 0.95);
        const mattressMaterial = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            roughness: 0.9,
            metalness: 0.0
        });
        const mattress = new THREE.Mesh(mattressGeometry, mattressMaterial);
        mattress.position.set(0, dimensions.height * 0.45, 0);
        mattress.castShadow = true;
        group.add(mattress);
        
        // 床头板
        const headboardGeometry = new THREE.BoxGeometry(dimensions.width, dimensions.height * 0.6, dimensions.depth * 0.1);
        const headboardMaterial = new THREE.MeshStandardMaterial({
            color: this.darkenColor(color, 20),
            roughness: 0.7,
            metalness: 0.1
        });
        const headboard = new THREE.Mesh(headboardGeometry, headboardMaterial);
        headboard.position.set(0, dimensions.height * 0.9, dimensions.depth * 0.5);
        headboard.castShadow = true;
        group.add(headboard);
        
        // 枕头
        const pillowGeometry = new THREE.BoxGeometry(dimensions.width * 0.3, dimensions.height * 0.15, dimensions.depth * 0.4);
        const pillowMaterial = new THREE.MeshStandardMaterial({
            color: 0xf5f5f5,
            roughness: 0.9,
            metalness: 0.0
        });
        const pillow1 = new THREE.Mesh(pillowGeometry, pillowMaterial);
        pillow1.position.set(-dimensions.width * 0.25, dimensions.height * 0.57, dimensions.depth * 0.3);
        pillow1.castShadow = true;
        group.add(pillow1);
        
        const pillow2 = new THREE.Mesh(pillowGeometry, pillowMaterial);
        pillow2.position.set(dimensions.width * 0.25, dimensions.height * 0.57, dimensions.depth * 0.3);
        pillow2.castShadow = true;
        group.add(pillow2);
        
        group.position.y = 0;
        return group;
    },
    
    createChair: function(dimensions, color) {
        const group = new THREE.Group();
        
        // 座位
        const seatGeometry = new THREE.BoxGeometry(dimensions.width, dimensions.height * 0.1, dimensions.depth);
        const seatMaterial = new THREE.MeshStandardMaterial({
            color: color,
            roughness: 0.7,
            metalness: 0.1
        });
        const seat = new THREE.Mesh(seatGeometry, seatMaterial);
        seat.position.y = dimensions.height * 0.5;
        seat.castShadow = true;
        seat.receiveShadow = true;
        group.add(seat);
        
        // 靠背
        const backGeometry = new THREE.BoxGeometry(dimensions.width, dimensions.height * 0.4, dimensions.depth * 0.1);
        const back = new THREE.Mesh(backGeometry, seatMaterial);
        back.position.set(0, dimensions.height * 0.75, -dimensions.depth * 0.45);
        back.castShadow = true;
        group.add(back);
        
        // 椅腿
        const legGeometry = new THREE.CylinderGeometry(0.02, 0.02, dimensions.height * 0.5, 8);
        const legMaterial = new THREE.MeshStandardMaterial({
            color: this.darkenColor(color, 30),
            roughness: 0.7,
            metalness: 0.2
        });
        
        const positions = [
            { x: -dimensions.width * 0.4, z: dimensions.depth * 0.4 },
            { x: dimensions.width * 0.4, z: dimensions.depth * 0.4 },
            { x: -dimensions.width * 0.4, z: -dimensions.depth * 0.4 },
            { x: dimensions.width * 0.4, z: -dimensions.depth * 0.4 }
        ];
        
        positions.forEach(pos => {
            const leg = new THREE.Mesh(legGeometry, legMaterial);
            leg.position.set(pos.x, dimensions.height * 0.25, pos.z);
            leg.castShadow = true;
            group.add(leg);
        });
        
        group.position.y = 0;
        return group;
    },
    
    createDiningTable: function(dimensions, color) {
        const group = new THREE.Group();
        
        // 桌面
        const topGeometry = new THREE.BoxGeometry(dimensions.width, dimensions.height * 0.1, dimensions.depth);
        const topMaterial = new THREE.MeshStandardMaterial({
            color: color,
            roughness: 0.6,
            metalness: 0.1
        });
        const top = new THREE.Mesh(topGeometry, topMaterial);
        top.position.y = dimensions.height * 0.95;
        top.castShadow = true;
        top.receiveShadow = true;
        group.add(top);
        
        // 桌腿
        const legGeometry = new THREE.BoxGeometry(0.08, dimensions.height * 0.9, 0.08);
        const legMaterial = new THREE.MeshStandardMaterial({
            color: this.darkenColor(color, 20),
            roughness: 0.7,
            metalness: 0.1
        });
        
        const positions = [
            { x: -dimensions.width * 0.45, z: dimensions.depth * 0.45 },
            { x: dimensions.width * 0.45, z: dimensions.depth * 0.45 },
            { x: -dimensions.width * 0.45, z: -dimensions.depth * 0.45 },
            { x: dimensions.width * 0.45, z: -dimensions.depth * 0.45 }
        ];
        
        positions.forEach(pos => {
            const leg = new THREE.Mesh(legGeometry, legMaterial);
            leg.position.set(pos.x, dimensions.height * 0.45, pos.z);
            leg.castShadow = true;
            group.add(leg);
        });
        
        group.position.y = 0;
        return group;
    },
    
    createCabinet: function(dimensions, color) {
        const group = new THREE.Group();
        
        // 柜体
        const bodyGeometry = new THREE.BoxGeometry(dimensions.width, dimensions.height, dimensions.depth);
        const bodyMaterial = new THREE.MeshStandardMaterial({
            color: color,
            roughness: 0.7,
            metalness: 0.1
        });
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        body.position.y = dimensions.height / 2;
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);
        
        // 柜门分割线
        const lineGeometry = new THREE.BoxGeometry(0.01, dimensions.height * 0.8, dimensions.depth * 0.01);
        const lineMaterial = new THREE.MeshStandardMaterial({
            color: this.darkenColor(color, 40),
            roughness: 0.7,
            metalness: 0.2
        });
        
        const line1 = new THREE.Mesh(lineGeometry, lineMaterial);
        line1.position.set(0, dimensions.height / 2, dimensions.depth / 2);
        group.add(line1);
        
        // 把手
        const handleGeometry = new THREE.CylinderGeometry(0.01, 0.01, 0.05, 8);
        const handleMaterial = new THREE.MeshStandardMaterial({
            color: 0xd4af37,
            roughness: 0.3,
            metalness: 0.8
        });
        
        const handle1 = new THREE.Mesh(handleGeometry, handleMaterial);
        handle1.position.set(-dimensions.width * 0.25, dimensions.height / 2, dimensions.depth / 2 + 0.01);
        handle1.rotation.x = Math.PI / 2;
        group.add(handle1);
        
        const handle2 = new THREE.Mesh(handleGeometry, handleMaterial);
        handle2.position.set(dimensions.width * 0.25, dimensions.height / 2, dimensions.depth / 2 + 0.01);
        handle2.rotation.x = Math.PI / 2;
        group.add(handle2);
        
        group.position.y = 0;
        return group;
    },
    
    createDesk: function(dimensions, color) {
        const group = new THREE.Group();
        
        // 桌面
        const topGeometry = new THREE.BoxGeometry(dimensions.width, 0.08, dimensions.depth);
        const topMaterial = new THREE.MeshStandardMaterial({
            color: color,
            roughness: 0.7,
            metalness: 0.1
        });
        const top = new THREE.Mesh(topGeometry, topMaterial);
        top.position.y = dimensions.height;
        top.castShadow = true;
        top.receiveShadow = true;
        group.add(top);
        
        // 桌腿
        const legGeometry = new THREE.BoxGeometry(0.08, dimensions.height, 0.08);
        const legMaterial = new THREE.MeshStandardMaterial({
            color: this.darkenColor(color, 20),
            roughness: 0.7,
            metalness: 0.1
        });
        
        const positions = [
            { x: -dimensions.width * 0.45, z: dimensions.depth * 0.45 },
            { x: dimensions.width * 0.45, z: dimensions.depth * 0.45 },
            { x: -dimensions.width * 0.45, z: -dimensions.depth * 0.45 },
            { x: dimensions.width * 0.45, z: -dimensions.depth * 0.45 }
        ];
        
        positions.forEach(pos => {
            const leg = new THREE.Mesh(legGeometry, legMaterial);
            leg.position.set(pos.x, dimensions.height / 2, pos.z);
            leg.castShadow = true;
            group.add(leg);
        });
        
        group.position.y = 0;
        return group;
    },
    
    createCoffeeTable: function(dimensions, color) {
        const group = new THREE.Group();
        
        // 桌面
        const topGeometry = new THREE.BoxGeometry(dimensions.width, 0.06, dimensions.depth);
        const topMaterial = new THREE.MeshStandardMaterial({
            color: color,
            roughness: 0.6,
            metalness: 0.1
        });
        const top = new THREE.Mesh(topGeometry, topMaterial);
        top.position.y = dimensions.height;
        top.castShadow = true;
        top.receiveShadow = true;
        group.add(top);
        
        // 桌腿
        const legGeometry = new THREE.CylinderGeometry(0.03, 0.03, dimensions.height, 8);
        const legMaterial = new THREE.MeshStandardMaterial({
            color: this.darkenColor(color, 30),
            roughness: 0.7,
            metalness: 0.2
        });
        
        const positions = [
            { x: -dimensions.width * 0.4, z: dimensions.depth * 0.4 },
            { x: dimensions.width * 0.4, z: dimensions.depth * 0.4 },
            { x: -dimensions.width * 0.4, z: -dimensions.depth * 0.4 },
            { x: dimensions.width * 0.4, z: -dimensions.depth * 0.4 }
        ];
        
        positions.forEach(pos => {
            const leg = new THREE.Mesh(legGeometry, legMaterial);
            leg.position.set(pos.x, dimensions.height / 2, pos.z);
            leg.castShadow = true;
            group.add(leg);
        });
        
        group.position.y = 0;
        return group;
    },
    
    createNightstand: function(dimensions, color) {
        const group = new THREE.Group();
        
        // 柜体
        const bodyGeometry = new THREE.BoxGeometry(dimensions.width, dimensions.height, dimensions.depth);
        const bodyMaterial = new THREE.MeshStandardMaterial({
            color: color,
            roughness: 0.7,
            metalness: 0.1
        });
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        body.position.y = dimensions.height / 2;
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);
        
        // 抽屉
        const drawerGeometry = new THREE.BoxGeometry(dimensions.width * 0.9, dimensions.height * 0.3, dimensions.depth * 0.02);
        const drawerMaterial = new THREE.MeshStandardMaterial({
            color: this.lightenColor(color, 10),
            roughness: 0.7,
            metalness: 0.1
        });
        
        const drawer1 = new THREE.Mesh(drawerGeometry, drawerMaterial);
        drawer1.position.set(0, dimensions.height * 0.67, dimensions.depth / 2 + 0.01);
        group.add(drawer1);
        
        const drawer2 = new THREE.Mesh(drawerGeometry, drawerMaterial);
        drawer2.position.set(0, dimensions.height * 0.33, dimensions.depth / 2 + 0.01);
        group.add(drawer2);
        
        // 把手
        const handleGeometry = new THREE.CylinderGeometry(0.008, 0.008, 0.04, 8);
        const handleMaterial = new THREE.MeshStandardMaterial({
            color: 0xd4af37,
            roughness: 0.3,
            metalness: 0.8
        });
        
        const handle1 = new THREE.Mesh(handleGeometry, handleMaterial);
        handle1.position.set(0, dimensions.height * 0.67, dimensions.depth / 2 + 0.02);
        handle1.rotation.x = Math.PI / 2;
        group.add(handle1);
        
        const handle2 = new THREE.Mesh(handleGeometry, handleMaterial);
        handle2.position.set(0, dimensions.height * 0.33, dimensions.depth / 2 + 0.02);
        handle2.rotation.x = Math.PI / 2;
        group.add(handle2);
        
        group.position.y = 0;
        return group;
    },
    
    createWardrobe: function(dimensions, color) {
        const group = new THREE.Group();
        
        // 柜体
        const bodyGeometry = new THREE.BoxGeometry(dimensions.width, dimensions.height, dimensions.depth);
        const bodyMaterial = new THREE.MeshStandardMaterial({
            color: color,
            roughness: 0.7,
            metalness: 0.1
        });
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        body.position.y = dimensions.height / 2;
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);
        
        // 柜门
        const doorGeometry = new THREE.BoxGeometry(dimensions.width * 0.48, dimensions.height * 0.95, dimensions.depth * 0.05);
        const doorMaterial = new THREE.MeshStandardMaterial({
            color: this.lightenColor(color, 10),
            roughness: 0.7,
            metalness: 0.1
        });
        
        const leftDoor = new THREE.Mesh(doorGeometry, doorMaterial);
        leftDoor.position.set(-dimensions.width * 0.25, dimensions.height / 2, dimensions.depth / 2 + 0.025);
        leftDoor.castShadow = true;
        group.add(leftDoor);
        
        const rightDoor = new THREE.Mesh(doorGeometry, doorMaterial);
        rightDoor.position.set(dimensions.width * 0.25, dimensions.height / 2, dimensions.depth / 2 + 0.025);
        rightDoor.castShadow = true;
        group.add(rightDoor);
        
        // 把手
        const handleGeometry = new THREE.CylinderGeometry(0.01, 0.01, 0.06, 8);
        const handleMaterial = new THREE.MeshStandardMaterial({
            color: 0xd4af37,
            roughness: 0.3,
            metalness: 0.8
        });
        
        const handle1 = new THREE.Mesh(handleGeometry, handleMaterial);
        handle1.position.set(-dimensions.width * 0.4, dimensions.height / 2, dimensions.depth / 2 + 0.05);
        handle1.rotation.x = Math.PI / 2;
        group.add(handle1);
        
        const handle2 = new THREE.Mesh(handleGeometry, handleMaterial);
        handle2.position.set(dimensions.width * 0.4, dimensions.height / 2, dimensions.depth / 2 + 0.05);
        handle2.rotation.x = Math.PI / 2;
        group.add(handle2);
        
        group.position.y = 0;
        return group;
    },
    
    createToilet: function(dimensions, color) {
        const group = new THREE.Group();
        
        // 水箱
        const tankGeometry = new THREE.BoxGeometry(dimensions.width * 0.6, dimensions.height * 0.6, dimensions.depth * 0.3);
        const toiletMaterial = new THREE.MeshStandardMaterial({
            color: color,
            roughness: 0.3,
            metalness: 0.0
        });
        const tank = new THREE.Mesh(tankGeometry, toiletMaterial);
        tank.position.set(0, dimensions.height * 0.3, -dimensions.depth * 0.35);
        tank.castShadow = true;
        group.add(tank);
        
        // 座便器主体
        const bodyGeometry = new THREE.BoxGeometry(dimensions.width * 0.5, dimensions.height * 0.4, dimensions.depth * 0.5);
        const body = new THREE.Mesh(bodyGeometry, toiletMaterial);
        body.position.set(0, dimensions.height * 0.2, 0);
        body.castShadow = true;
        group.add(body);
        
        // 马桶座圈
        const seatGeometry = new THREE.TorusGeometry(dimensions.width * 0.2, 0.03, 8, 16);
        const seatMaterial = new THREE.MeshStandardMaterial({
            color: 0x808080,
            roughness: 0.5,
            metalness: 0.1
        });
        const seat = new THREE.Mesh(seatGeometry, seatMaterial);
        seat.position.set(0, dimensions.height * 0.42, 0);
        seat.rotation.x = Math.PI / 2;
        seat.castShadow = true;
        group.add(seat);
        
        group.position.y = 0;
        return group;
    },
    
    createBathtub: function(dimensions, color) {
        const group = new THREE.Group();
        
        // 浴缸主体
        const bodyGeometry = new THREE.BoxGeometry(dimensions.width, dimensions.height * 0.6, dimensions.depth);
        const tubMaterial = new THREE.MeshStandardMaterial({
            color: color,
            roughness: 0.3,
            metalness: 0.0
        });
        const body = new THREE.Mesh(bodyGeometry, tubMaterial);
        body.position.y = dimensions.height * 0.3;
        body.castShadow = true;
        group.add(body);
        
        // 内部凹陷（简化为黑色）
        const innerGeometry = new THREE.BoxGeometry(dimensions.width * 0.9, dimensions.height * 0.4, dimensions.depth * 0.9);
        const innerMaterial = new THREE.MeshStandardMaterial({
            color: 0x87ceeb,
            roughness: 0.2,
            metalness: 0.0,
            transparent: true,
            opacity: 0.7
        });
        const inner = new THREE.Mesh(innerGeometry, innerMaterial);
        inner.position.set(0, dimensions.height * 0.25, 0);
        group.add(inner);
        
        // 边缘
        const rimGeometry = new THREE.BoxGeometry(dimensions.width * 1.05, dimensions.height * 0.1, dimensions.depth * 1.05);
        const rimMaterial = new THREE.MeshStandardMaterial({
            color: color,
            roughness: 0.3,
            metalness: 0.0
        });
        const rim = new THREE.Mesh(rimGeometry, rimMaterial);
        rim.position.set(0, dimensions.height * 0.55, 0);
        rim.castShadow = true;
        group.add(rim);
        
        group.position.y = 0;
        return group;
    },
    
    createKitchenCabinet: function(dimensions, color) {
        const group = new THREE.Group();
        
        // 柜体
        const bodyGeometry = new THREE.BoxGeometry(dimensions.width, dimensions.height, dimensions.depth);
        const bodyMaterial = new THREE.MeshStandardMaterial({
            color: color,
            roughness: 0.7,
            metalness: 0.1
        });
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        body.position.y = dimensions.height / 2;
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);
        
        // 台面
        const topGeometry = new THREE.BoxGeometry(dimensions.width * 1.02, 0.05, dimensions.depth * 1.02);
        const topMaterial = new THREE.MeshStandardMaterial({
            color: 0xd2b48c,
            roughness: 0.6,
            metalness: 0.1
        });
        const top = new THREE.Mesh(topGeometry, topMaterial);
        top.position.set(0, dimensions.height + 0.025, 0);
        top.castShadow = true;
        top.receiveShadow = true;
        group.add(top);
        
        // 柜门
        const doorGeometry = new THREE.BoxGeometry(dimensions.width * 0.32, dimensions.height * 0.9, dimensions.depth * 0.05);
        const doorMaterial = new THREE.MeshStandardMaterial({
            color: this.lightenColor(color, 10),
            roughness: 0.7,
            metalness: 0.1
        });
        
        for (let i = 0; i < 3; i++) {
            const door = new THREE.Mesh(doorGeometry, doorMaterial);
            door.position.set(-dimensions.width * 0.32 + i * dimensions.width * 0.32, dimensions.height / 2, dimensions.depth / 2 + 0.025);
            door.castShadow = true;
            group.add(door);
        }
        
        group.position.y = 0;
        return group;
    },
    
    createOfficeChair: function(dimensions, color) {
        const group = new THREE.Group();
        
        // 座位
        const seatGeometry = new THREE.BoxGeometry(dimensions.width, dimensions.height * 0.1, dimensions.depth);
        const seatMaterial = new THREE.MeshStandardMaterial({
            color: color,
            roughness: 0.8,
            metalness: 0.0
        });
        const seat = new THREE.Mesh(seatGeometry, seatMaterial);
        seat.position.y = dimensions.height * 0.5;
        seat.castShadow = true;
        seat.receiveShadow = true;
        group.add(seat);
        
        // 靠背
        const backGeometry = new THREE.BoxGeometry(dimensions.width, dimensions.height * 0.4, dimensions.depth * 0.1);
        const back = new THREE.Mesh(backGeometry, seatMaterial);
        back.position.set(0, dimensions.height * 0.75, -dimensions.depth * 0.45);
        back.castShadow = true;
        group.add(back);
        
        // 扶手
        const armGeometry = new THREE.BoxGeometry(dimensions.width * 0.1, dimensions.height * 0.15, dimensions.depth * 0.3);
        const armMaterial = new THREE.MeshStandardMaterial({
            color: this.darkenColor(color, 20),
            roughness: 0.7,
            metalness: 0.1
        });
        
        const leftArm = new THREE.Mesh(armGeometry, armMaterial);
        leftArm.position.set(-dimensions.width * 0.45, dimensions.height * 0.57, 0);
        leftArm.castShadow = true;
        group.add(leftArm);
        
        const rightArm = new THREE.Mesh(armGeometry, armMaterial);
        rightArm.position.set(dimensions.width * 0.45, dimensions.height * 0.57, 0);
        rightArm.castShadow = true;
        group.add(rightArm);
        
        // 气杆
        const gasLiftGeometry = new THREE.CylinderGeometry(0.02, 0.02, dimensions.height * 0.3, 8);
        const gasLiftMaterial = new THREE.MeshStandardMaterial({
            color: 0x808080,
            roughness: 0.4,
            metalness: 0.6
        });
        const gasLift = new THREE.Mesh(gasLiftGeometry, gasLiftMaterial);
        gasLift.position.set(0, dimensions.height * 0.15, 0);
        gasLift.castShadow = true;
        group.add(gasLift);
        
        // 五星脚
        const baseGeometry = new THREE.CylinderGeometry(0.3, 0.3, 0.05, 5);
        const baseMaterial = new THREE.MeshStandardMaterial({
            color: 0x333333,
            roughness: 0.5,
            metalness: 0.5
        });
        const base = new THREE.Mesh(baseGeometry, baseMaterial);
        base.position.set(0, 0.025, 0);
        base.rotation.y = Math.PI / 5;
        base.castShadow = true;
        base.receiveShadow = true;
        group.add(base);
        
        group.position.y = 0;
        return group;
    },
    
    createFileCabinet: function(dimensions, color) {
        const group = new THREE.Group();
        
        // 柜体
        const bodyGeometry = new THREE.BoxGeometry(dimensions.width, dimensions.height, dimensions.depth);
        const bodyMaterial = new THREE.MeshStandardMaterial({
            color: color,
            roughness: 0.6,
            metalness: 0.4
        });
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        body.position.y = dimensions.height / 2;
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);
        
        // 抽屉
        const drawerGeometry = new THREE.BoxGeometry(dimensions.width * 0.95, dimensions.height * 0.22, dimensions.depth * 0.02);
        const drawerMaterial = new THREE.MeshStandardMaterial({
            color: this.darkenColor(color, 10),
            roughness: 0.6,
            metalness: 0.4
        });
        
        for (let i = 0; i < 4; i++) {
            const drawer = new THREE.Mesh(drawerGeometry, drawerMaterial);
            drawer.position.set(0, dimensions.height * (0.15 + i * 0.25), dimensions.depth / 2 + 0.01);
            group.add(drawer);
        }
        
        // 把手
        const handleGeometry = new THREE.BoxGeometry(dimensions.width * 0.6, 0.02, 0.02);
        const handleMaterial = new THREE.MeshStandardMaterial({
            color: 0x333333,
            roughness: 0.5,
            metalness: 0.5
        });
        
        for (let i = 0; i < 4; i++) {
            const handle = new THREE.Mesh(handleGeometry, handleMaterial);
            handle.position.set(0, dimensions.height * (0.15 + i * 0.25), dimensions.depth / 2 + 0.03);
            group.add(handle);
        }
        
        group.position.y = 0;
        return group;
    },
    
    createDresser: function(dimensions, color) {
        const group = new THREE.Group();
        
        // 柜体
        const bodyGeometry = new THREE.BoxGeometry(dimensions.width, dimensions.height, dimensions.depth);
        const bodyMaterial = new THREE.MeshStandardMaterial({
            color: color,
            roughness: 0.7,
            metalness: 0.1
        });
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        body.position.y = dimensions.height / 2;
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);
        
        // 镜子
        const mirrorFrameGeometry = new THREE.BoxGeometry(dimensions.width * 0.5, dimensions.height * 0.6, 0.05);
        const mirrorFrameMaterial = new THREE.MeshStandardMaterial({
            color: this.darkenColor(color, 20),
            roughness: 0.7,
            metalness: 0.1
        });
        const mirrorFrame = new THREE.Mesh(mirrorFrameGeometry, mirrorFrameMaterial);
        mirrorFrame.position.set(0, dimensions.height * 1.1, dimensions.depth / 2);
        mirrorFrame.castShadow = true;
        group.add(mirrorFrame);
        
        // 镜面
        const mirrorGeometry = new THREE.BoxGeometry(dimensions.width * 0.45, dimensions.height * 0.55, 0.01);
        const mirrorMaterial = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            roughness: 0.0,
            metalness: 1.0
        });
        const mirror = new THREE.Mesh(mirrorGeometry, mirrorMaterial);
        mirror.position.set(0, dimensions.height * 1.1, dimensions.depth / 2 + 0.03);
        group.add(mirror);
        
        // 抽屉
        const drawerGeometry = new THREE.BoxGeometry(dimensions.width * 0.45, dimensions.height * 0.3, dimensions.depth * 0.02);
        const drawerMaterial = new THREE.MeshStandardMaterial({
            color: this.lightenColor(color, 10),
            roughness: 0.7,
            metalness: 0.1
        });
        
        // 大抽屉
        const bigDrawer = new THREE.Mesh(
            new THREE.BoxGeometry(dimensions.width * 0.95, dimensions.height * 0.3, dimensions.depth * 0.02),
            drawerMaterial
        );
        bigDrawer.position.set(0, dimensions.height * 0.2, dimensions.depth / 2 + 0.01);
        group.add(bigDrawer);
        
        // 小抽屉
        const drawer1 = new THREE.Mesh(drawerGeometry, drawerMaterial);
        drawer1.position.set(-dimensions.width * 0.24, dimensions.height * 0.55, dimensions.depth / 2 + 0.01);
        group.add(drawer1);
        
        const drawer2 = new THREE.Mesh(drawerGeometry, drawerMaterial);
        drawer2.position.set(dimensions.width * 0.24, dimensions.height * 0.55, dimensions.depth / 2 + 0.01);
        group.add(drawer2);
        
        group.position.y = 0;
        return group;
    },
    
    createBookshelf: function(dimensions, color) {
        const group = new THREE.Group();
        
        // 主体框架
        const frameGeometry = new THREE.BoxGeometry(dimensions.width, dimensions.height, dimensions.depth);
        const frameMaterial = new THREE.MeshStandardMaterial({
            color: color,
            roughness: 0.7,
            metalness: 0.1
        });
        const frame = new THREE.Mesh(frameGeometry, frameMaterial);
        frame.position.y = dimensions.height / 2;
        frame.castShadow = true;
        frame.receiveShadow = true;
        group.add(frame);
        
        // 层板
        const shelfGeometry = new THREE.BoxGeometry(dimensions.width * 0.95, 0.03, dimensions.depth * 0.95);
        const shelfMaterial = new THREE.MeshStandardMaterial({
            color: this.darkenColor(color, 10),
            roughness: 0.7,
            metalness: 0.1
        });
        
        const shelfCount = 4;
        for (let i = 0; i <= shelfCount; i++) {
            const shelf = new THREE.Mesh(shelfGeometry, shelfMaterial);
            shelf.position.set(0, (dimensions.height / shelfCount) * i, 0);
            shelf.castShadow = true;
            group.add(shelf);
        }
        
        // 背板（深色）
        const backGeometry = new THREE.BoxGeometry(dimensions.width * 0.95, dimensions.height * 0.98, 0.02);
        const backMaterial = new THREE.MeshStandardMaterial({
            color: this.darkenColor(color, 30),
            roughness: 0.8,
            metalness: 0.0
        });
        const back = new THREE.Mesh(backGeometry, backMaterial);
        back.position.set(0, dimensions.height / 2, -dimensions.depth / 2 + 0.01);
        group.add(back);
        
        group.position.y = 0;
        return group;
    },
    
    lightenColor: function(hex, percent) {
        const num = parseInt(hex.replace('#', ''), 16);
        const amt = Math.round(2.55 * percent);
        const R = Math.min(255, (num >> 16) + amt);
        const G = Math.min(255, ((num >> 8) & 0x00FF) + amt);
        const B = Math.min(255, (num & 0x0000FF) + amt);
        return (R << 16) | (G << 8) | B;
    },
    
    darkenColor: function(hex, percent) {
        const num = parseInt(hex.replace('#', ''), 16);
        const amt = Math.round(2.55 * percent);
        const R = Math.max(0, (num >> 16) - amt);
        const G = Math.max(0, ((num >> 8) & 0x00FF) - amt);
        const B = Math.max(0, (num & 0x0000FF) - amt);
        return (R << 16) | (G << 8) | B;
    },
    
    bindEvents: function() {
        const canvas = this.renderer.domElement;
        
        // 窗口大小变化
        window.addEventListener('resize', () => this.onWindowResize());
        
        // 鼠标事件
        canvas.addEventListener('mousedown', (e) => this.onMouseDown(e));
        canvas.addEventListener('mousemove', (e) => this.onMouseMove(e));
        canvas.addEventListener('mouseup', (e) => this.onMouseUp(e));
        canvas.addEventListener('click', (e) => this.onMouseClick(e));
        canvas.addEventListener('dblclick', (e) => this.onDoubleClick(e));
        
        // 拖拽放置
        canvas.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
        });
        
        canvas.addEventListener('drop', (e) => {
            e.preventDefault();
            const data = e.dataTransfer.getData('application/json');
            if (data) {
                try {
                    const furnitureData = JSON.parse(data);
                    this.placeFurnitureAtMouse(e, furnitureData);
                } catch (err) {
                    console.error('解析家具数据失败:', err);
                }
            }
        });
        
        // 键盘事件
        document.addEventListener('keydown', (e) => this.onKeyDown(e));
    },
    
    onWindowResize: function() {
        const canvas = document.getElementById('three-scene');
        this.camera.aspect = canvas.clientWidth / canvas.clientHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    },
    
    updateMouse: function(e) {
        const canvas = this.renderer.domElement;
        const rect = canvas.getBoundingClientRect();
        this.mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    },
    
    onMouseDown: function(e) {
        this.updateMouse(e);
        this.raycaster.setFromCamera(this.mouse, this.camera);
        
        // 检测是否点击到家具
        const intersects = this.raycaster.intersectObjects(this.furnitureItems, true);
        
        if (intersects.length > 0) {
            let selectedMesh = intersects[0].object;
            
            // 如果是组的子对象，找到最外层的组
            while (selectedMesh.parent && selectedMesh.parent !== this.furnitureGroup) {
                selectedMesh = selectedMesh.parent;
            }
            
            this.isDraggingFurniture = true;
            this.draggedFurniture = selectedMesh;
            this.dragStartPosition = selectedMesh.position.clone();
            this.controls.enabled = false;
        }
    },
    
    onMouseMove: function(e) {
        this.updateMouse(e);
        
        if (this.isDraggingFurniture && this.draggedFurniture) {
            // 创建一个水平平面用于检测鼠标位置
            const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
            const intersectPoint = new THREE.Vector3();
            
            this.raycaster.setFromCamera(this.mouse, this.camera);
            this.raycaster.ray.intersectPlane(plane, intersectPoint);
            
            if (intersectPoint) {
                // 移动家具到鼠标位置
                this.draggedFurniture.position.x = intersectPoint.x;
                this.draggedFurniture.position.z = intersectPoint.z;
                
                // 更新属性面板
                this.updatePropertyPanel(this.draggedFurniture);
            }
        }
    },
    
    onMouseUp: function(e) {
        this.isDraggingFurniture = false;
        this.draggedFurniture = null;
        this.controls.enabled = true;
        
        // 更新报价单
        this.updateQuote();
    },
    
    onMouseClick: function(e) {
        this.updateMouse(e);
        this.raycaster.setFromCamera(this.mouse, this.camera);
        
        // 检测是否点击到家具
        const intersects = this.raycaster.intersectObjects(this.furnitureItems, true);
        
        if (intersects.length > 0) {
            let selectedMesh = intersects[0].object;
            
            // 如果是组的子对象，找到最外层的组
            while (selectedMesh.parent && selectedMesh.parent !== this.furnitureGroup) {
                selectedMesh = selectedMesh.parent;
            }
            
            this.selectFurniture(selectedMesh);
        } else {
            this.deselectFurniture();
        }
    },
    
    onDoubleClick: function(e) {
        // 双击可重置视图到选中的家具
        if (this.selectedFurniture) {
            const target = this.selectedFurniture.position.clone();
            this.controls.target.copy(target);
            this.camera.position.set(
                target.x + 5,
                target.y + 5,
                target.z + 5
            );
        }
    },
    
    onKeyDown: function(e) {
        if (!this.selectedFurniture) return;
        
        const moveAmount = this.moveSpeed;
        const rotateAmount = this.rotateSpeed;
        
        switch (e.key.toLowerCase()) {
            case 'w':
                this.selectedFurniture.position.z -= moveAmount;
                break;
            case 's':
                this.selectedFurniture.position.z += moveAmount;
                break;
            case 'a':
                this.selectedFurniture.position.x -= moveAmount;
                break;
            case 'd':
                this.selectedFurniture.position.x += moveAmount;
                break;
            case 'q':
                this.selectedFurniture.rotation.y -= rotateAmount;
                break;
            case 'e':
                this.selectedFurniture.rotation.y += rotateAmount;
                break;
            case 'delete':
            case 'backspace':
                this.removeFurniture(this.selectedFurniture);
                return;
        }
        
        // 更新属性面板
        this.updatePropertyPanel(this.selectedFurniture);
        
        // 更新报价单
        this.updateQuote();
    },
    
    selectFurniture: function(mesh) {
        // 取消之前的选中
        if (this.selectedFurniture) {
            this.setSelectionHighlight(this.selectedFurniture, false);
        }
        
        this.selectedFurniture = mesh;
        this.setSelectionHighlight(mesh, true);
        
        // 显示属性面板
        document.querySelector('#properties-panel .empty-state').classList.add('hidden');
        document.getElementById('furniture-properties').classList.remove('hidden');
        
        // 显示材质面板
        document.querySelector('#materials-panel .empty-state').classList.add('hidden');
        document.getElementById('materials-editor').classList.remove('hidden');
        
        // 更新属性面板
        this.updatePropertyPanel(mesh);
    },
    
    deselectFurniture: function() {
        if (this.selectedFurniture) {
            this.setSelectionHighlight(this.selectedFurniture, false);
            this.selectedFurniture = null;
        }
        
        // 隐藏属性面板
        document.querySelector('#properties-panel .empty-state').classList.remove('hidden');
        document.getElementById('furniture-properties').classList.add('hidden');
        
        // 隐藏材质面板
        document.querySelector('#materials-panel .empty-state').classList.remove('hidden');
        document.getElementById('materials-editor').classList.add('hidden');
    },
    
    setSelectionHighlight: function(mesh, highlight) {
        if (mesh.isGroup) {
            mesh.traverse((child) => {
                if (child.isMesh) {
                    if (highlight) {
                        child.userData.originalEmissive = child.material.emissive ? child.material.emissive.getHex() : 0x000000;
                        if (child.material.emissive) {
                            child.material.emissive.setHex(0x005500);
                        }
                    } else {
                        if (child.material.emissive && child.userData.originalEmissive !== undefined) {
                            child.material.emissive.setHex(child.userData.originalEmissive);
                        }
                    }
                }
            });
        } else if (mesh.isMesh) {
            if (highlight) {
                mesh.userData.originalEmissive = mesh.material.emissive ? mesh.material.emissive.getHex() : 0x000000;
                if (mesh.material.emissive) {
                    mesh.material.emissive.setHex(0x005500);
                }
            } else {
                if (mesh.material.emissive && mesh.userData.originalEmissive !== undefined) {
                    mesh.material.emissive.setHex(mesh.userData.originalEmissive);
                }
            }
        }
    },
    
    updatePropertyPanel: function(mesh) {
        const userData = mesh.userData;
        
        document.getElementById('selected-furniture-name').textContent = userData.name || '家具';
        
        // 位置
        document.getElementById('prop-x').value = mesh.position.x.toFixed(2);
        document.getElementById('prop-y').value = mesh.position.y.toFixed(2);
        document.getElementById('prop-z').value = mesh.position.z.toFixed(2);
        
        // 旋转（转换为角度）
        document.getElementById('rot-x').value = (mesh.rotation.x * 180 / Math.PI).toFixed(1);
        document.getElementById('rot-y').value = (mesh.rotation.y * 180 / Math.PI).toFixed(1);
        document.getElementById('rot-z').value = (mesh.rotation.z * 180 / Math.PI).toFixed(1);
        
        // 缩放
        document.getElementById('scale-x').value = mesh.scale.x.toFixed(2);
        document.getElementById('scale-y').value = mesh.scale.y.toFixed(2);
        document.getElementById('scale-z').value = mesh.scale.z.toFixed(2);
    },
    
    placeFurnitureAtMouse: function(e, furnitureData) {
        this.updateMouse(e);
        
        // 创建一个水平平面用于检测鼠标位置
        const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
        const intersectPoint = new THREE.Vector3();
        
        this.raycaster.setFromCamera(this.mouse, this.camera);
        this.raycaster.ray.intersectPlane(plane, intersectPoint);
        
        if (intersectPoint) {
            // 创建家具
            const furniture = this.createFurniture(furnitureData);
            
            // 放置家具
            furniture.position.set(intersectPoint.x, 0, intersectPoint.z);
            
            // 选中新放置的家具
            this.selectFurniture(furniture);
            
            // 更新报价单
            this.updateQuote();
        }
    },
    
    removeFurniture: function(mesh) {
        if (!mesh) return;
        
        const index = this.furnitureItems.indexOf(mesh);
        if (index > -1) {
            this.furnitureItems.splice(index, 1);
        }
        
        // 从场景中移除
        this.furnitureGroup.remove(mesh);
        
        // 清理资源
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
            if (Array.isArray(mesh.material)) {
                mesh.material.forEach(m => m.dispose());
            } else {
                mesh.material.dispose();
            }
        }
        
        this.deselectFurniture();
        this.updateQuote();
    },
    
    updateQuote: function() {
        const quoteItems = document.getElementById('quote-items');
        let totalPrice = 0;
        
        if (this.furnitureItems.length === 0) {
            quoteItems.innerHTML = `
                <div class="empty-state">
                    <p>暂无家具添加到场景</p>
                </div>
            `;
            document.getElementById('total-furniture-price').textContent = '¥0';
            document.getElementById('installation-cost').textContent = '¥0';
            document.getElementById('grand-total').textContent = '¥0';
            return;
        }
        
        const itemsHtml = this.furnitureItems.map((item, index) => {
            const userData = item.userData;
            const price = userData.price || 0;
            totalPrice += price;
            
            return `
                <div class="quote-item">
                    <div class="quote-item-info">
                        <div class="quote-item-name">${userData.name || '家具'}</div>
                        <div class="quote-item-details">
                            位置: (${item.position.x.toFixed(1)}, ${item.position.z.toFixed(1)})
                        </div>
                    </div>
                    <div class="quote-item-price">¥${price.toFixed(2)}</div>
                </div>
            `;
        }).join('');
        
        quoteItems.innerHTML = itemsHtml;
        
        // 计算安装费用（总价的10%）
        const installationCost = totalPrice * 0.1;
        const grandTotal = totalPrice + installationCost;
        
        document.getElementById('total-furniture-price').textContent = '¥' + totalPrice.toFixed(2);
        document.getElementById('installation-cost').textContent = '¥' + installationCost.toFixed(2);
        document.getElementById('grand-total').textContent = '¥' + grandTotal.toFixed(2);
    },
    
    changeMaterialColor: function(color) {
        if (!this.selectedFurniture) return;
        
        if (this.selectedFurniture.isGroup) {
            this.selectedFurniture.traverse((child) => {
                if (child.isMesh && child.material) {
                    if (child.material.color) {
                        child.material.color.setStyle(color);
                    }
                }
            });
        } else if (this.selectedFurniture.isMesh && this.selectedFurniture.material) {
            if (this.selectedFurniture.material.color) {
                this.selectedFurniture.material.color.setStyle(color);
            }
        }
        
        // 更新用户数据中的颜色
        this.selectedFurniture.userData.color = color;
    },
    
    changeMaterialRoughness: function(roughness) {
        if (!this.selectedFurniture) return;
        
        if (this.selectedFurniture.isGroup) {
            this.selectedFurniture.traverse((child) => {
                if (child.isMesh && child.material) {
                    child.material.roughness = roughness;
                }
            });
        } else if (this.selectedFurniture.isMesh && this.selectedFurniture.material) {
            this.selectedFurniture.material.roughness = roughness;
        }
    },
    
    changeMaterialMetalness: function(metalness) {
        if (!this.selectedFurniture) return;
        
        if (this.selectedFurniture.isGroup) {
            this.selectedFurniture.traverse((child) => {
                if (child.isMesh && child.material) {
                    child.material.metalness = metalness;
                }
            });
        } else if (this.selectedFurniture.isMesh && this.selectedFurniture.material) {
            this.selectedFurniture.material.metalness = metalness;
        }
    },
    
    setView: function(view) {
        const target = this.controls.target.clone();
        
        switch (view) {
            case 'front':
                this.camera.position.set(target.x, target.y + 5, target.z + 15);
                break;
            case 'back':
                this.camera.position.set(target.x, target.y + 5, target.z - 15);
                break;
            case 'left':
                this.camera.position.set(target.x - 15, target.y + 5, target.z);
                break;
            case 'right':
                this.camera.position.set(target.x + 15, target.y + 5, target.z);
                break;
            case 'top':
                this.camera.position.set(target.x, target.y + 20, target.z + 0.1);
                break;
            case 'perspective':
                this.camera.position.set(target.x + 10, target.y + 8, target.z + 10);
                break;
            case 'reset':
                this.camera.position.set(10, 8, 10);
                this.controls.target.set(4, 0, 3);
                break;
        }
        
        this.camera.lookAt(this.controls.target);
    },
    
    exportQuote: function() {
        let totalPrice = 0;
        const items = this.furnitureItems.map(item => {
            const userData = item.userData;
            const price = userData.price || 0;
            totalPrice += price;
            
            return {
                name: userData.name || '家具',
                price: price,
                position: {
                    x: item.position.x.toFixed(2),
                    y: item.position.y.toFixed(2),
                    z: item.position.z.toFixed(2)
                }
            };
        });
        
        const installationCost = totalPrice * 0.1;
        const grandTotal = totalPrice + installationCost;
        
        const quoteData = {
            items: items,
            totalFurniturePrice: totalPrice,
            installationCost: installationCost,
            grandTotal: grandTotal,
            generatedAt: new Date().toISOString()
        };
        
        // 创建导出内容
        const content = this.generateQuoteDocument(quoteData);
        
        // 下载文件
        const blob = new Blob([content], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'quote-' + Date.now() + '.html';
        link.click();
        URL.revokeObjectURL(url);
    },
    
    generateQuoteDocument: function(quoteData) {
        return `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>装修报价单</title>
    <style>
        body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; }
        h1 { color: #2c3e50; text-align: center; border-bottom: 2px solid #3498db; padding-bottom: 10px; }
        .info { text-align: center; color: #7f8c8d; margin-bottom: 20px; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
        th, td { border: 1px solid #ddd; padding: 12px; text-align: left; }
        th { background-color: #3498db; color: white; }
        tr:nth-child(even) { background-color: #f9f9f9; }
        .total-row { font-weight: bold; }
        .summary { margin-top: 30px; padding: 20px; background-color: #ecf0f1; border-radius: 8px; }
        .summary-item { display: flex; justify-content: space-between; margin-bottom: 10px; }
        .summary-item.total { font-size: 1.2em; font-weight: bold; color: #e74c3c; border-top: 2px solid #bdc3c7; padding-top: 10px; }
        .footer { text-align: center; margin-top: 40px; color: #95a5a6; font-size: 0.9em; }
    </style>
</head>
<body>
    <h1>装修报价单</h1>
    <div class="info">生成时间: ${new Date(quoteData.generatedAt).toLocaleString()}</div>
    
    <table>
        <thead>
            <tr>
                <th>序号</th>
                <th>家具名称</th>
                <th>位置 (X, Z)</th>
                <th>价格 (元)</th>
            </tr>
        </thead>
        <tbody>
            ${quoteData.items.map((item, index) => `
                <tr>
                    <td>${index + 1}</td>
                    <td>${item.name}</td>
                    <td>(${item.position.x}, ${item.position.z})</td>
                    <td>¥${item.price.toFixed(2)}</td>
                </tr>
            `).join('')}
        </tbody>
    </table>
    
    <div class="summary">
        <div class="summary-item">
            <span>家具总价:</span>
            <span>¥${quoteData.totalFurniturePrice.toFixed(2)}</span>
        </div>
        <div class="summary-item">
            <span>安装费用 (10%):</span>
            <span>¥${quoteData.installationCost.toFixed(2)}</span>
        </div>
        <div class="summary-item total">
            <span>总计:</span>
            <span>¥${quoteData.grandTotal.toFixed(2)}</span>
        </div>
    </div>
    
    <div class="footer">
        <p>此报价单由 3D室内设计工具 自动生成</p>
        <p>价格仅供参考，实际费用以合同为准</p>
    </div>
</body>
</html>
        `;
    },
    
    takeTopViewScreenshot: function() {
        // 保存当前相机位置
        const originalPosition = this.camera.position.clone();
        const originalTarget = this.controls.target.clone();
        
        // 切换到俯视图
        const target = this.controls.target.clone();
        this.camera.position.set(target.x, target.y + 20, target.z + 0.1);
        this.camera.lookAt(target);
        this.renderer.render(this.scene, this.camera);
        
        // 截图
        const canvas = this.renderer.domElement;
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = canvas.width;
        tempCanvas.height = canvas.height;
        const ctx = tempCanvas.getContext('2d');
        
        // 白色背景
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
        
        // 绘制场景
        ctx.drawImage(canvas, 0, 0);
        
        // 添加标题
        ctx.fillStyle = '#333';
        ctx.font = 'bold 24px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('户型俯视图', tempCanvas.width / 2, 50);
        
        // 添加时间戳
        ctx.font = '14px Arial';
        ctx.fillStyle = '#666';
        ctx.fillText(new Date().toLocaleString(), tempCanvas.width / 2, 75);
        
        // 添加网格图例
        ctx.fillStyle = '#999';
        ctx.font = '12px Arial';
        ctx.textAlign = 'left';
        ctx.fillText('网格间距: 0.5米', 20, tempCanvas.height - 20);
        
        // 下载截图
        const link = document.createElement('a');
        link.download = 'floorplan-top-view-' + Date.now() + '.png';
        link.href = tempCanvas.toDataURL('image/png');
        link.click();
        
        // 恢复原相机位置
        this.camera.position.copy(originalPosition);
        this.controls.target.copy(originalTarget);
        this.camera.lookAt(originalTarget);
    },
    
    getSceneState: function() {
        const furnitureData = this.furnitureItems.map(item => {
            return {
                id: item.userData.id,
                name: item.userData.name,
                price: item.userData.price,
                color: item.userData.color,
                dimensions: item.userData.dimensions,
                material: item.userData.material,
                category: item.userData.category,
                position: {
                    x: item.position.x,
                    y: item.position.y,
                    z: item.position.z
                },
                rotation: {
                    x: item.rotation.x,
                    y: item.rotation.y,
                    z: item.rotation.z
                },
                scale: {
                    x: item.scale.x,
                    y: item.scale.y,
                    z: item.scale.z
                }
            };
        });
        
        return {
            furniture: furnitureData,
            floorplan: FloorplanEditor.getFloorplanData()
        };
    },
    
    loadSceneState: function(state) {
        if (!state) return;
        
        // 清除现有家具
        this.clearFurniture();
        
        // 加载家具
        if (state.furniture) {
            state.furniture.forEach(furnitureData => {
                const furniture = this.createFurniture(furnitureData);
                
                furniture.position.set(
                    furnitureData.position.x,
                    furnitureData.position.y,
                    furnitureData.position.z
                );
                
                furniture.rotation.set(
                    furnitureData.rotation.x,
                    furnitureData.rotation.y,
                    furnitureData.rotation.z
                );
                
                furniture.scale.set(
                    furnitureData.scale.x,
                    furnitureData.scale.y,
                    furnitureData.scale.z
                );
            });
        }
        
        // 加载户型图
        if (state.floorplan) {
            FloorplanEditor.loadFloorplanData(state.floorplan);
        }
        
        // 更新报价单
        this.updateQuote();
    },
    
    updatePropertyFromInput: function() {
        if (!this.selectedFurniture) return;
        
        // 位置
        const x = parseFloat(document.getElementById('prop-x').value) || 0;
        const y = parseFloat(document.getElementById('prop-y').value) || 0;
        const z = parseFloat(document.getElementById('prop-z').value) || 0;
        
        this.selectedFurniture.position.set(x, y, z);
        
        // 旋转（角度转弧度）
        const rotX = parseFloat(document.getElementById('rot-x').value) || 0;
        const rotY = parseFloat(document.getElementById('rot-y').value) || 0;
        const rotZ = parseFloat(document.getElementById('rot-z').value) || 0;
        
        this.selectedFurniture.rotation.set(
            rotX * Math.PI / 180,
            rotY * Math.PI / 180,
            rotZ * Math.PI / 180
        );
        
        // 缩放
        const scaleX = parseFloat(document.getElementById('scale-x').value) || 1;
        const scaleY = parseFloat(document.getElementById('scale-y').value) || 1;
        const scaleZ = parseFloat(document.getElementById('scale-z').value) || 1;
        
        this.selectedFurniture.scale.set(
            Math.max(0.1, scaleX),
            Math.max(0.1, scaleY),
            Math.max(0.1, scaleZ)
        );
        
        // 更新报价单
        this.updateQuote();
    },
    
    animate: function() {
        this.animationId = requestAnimationFrame(() => this.animate());
        
        // 更新控制器
        this.controls.update();
        
        // 渲染场景
        this.renderer.render(this.scene, this.camera);
    },
    
    dispose: function() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }
        
        this.clearFurniture();
        this.clearWalls();
        
        if (this.renderer) {
            this.renderer.dispose();
        }
    }
};

// 导出ThreeScene供其他模块使用
window.ThreeScene = ThreeScene;
