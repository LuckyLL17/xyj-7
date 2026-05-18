/**
 * 户型图编辑器模块
 * 用于用户自定义设计户型图，包括绘制墙体、门窗等
 */

const FloorplanEditor = {
    canvas: null,
    ctx: null,
    isDrawing: false,
    currentTool: 'wall',
    wallThickness: 0.2,
    wallHeight: 2.8,
    walls: [],
    doors: [],
    windows: [],
    selectedElement: null,
    mousePos: { x: 0, y: 0 },
    startPos: null,
    gridSize: 0.5,
    scale: 40,
    offsetX: 50,
    offsetY: 50,
    autoFitEnabled: true,
    autoSyncEnabled: true,
    onFloorplanChange: null,
    
    init: function() {
        this.canvas = document.getElementById('floorplan-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.bindEvents();
        this.render();
    },
    
    calculateBounds: function() {
        if (this.walls.length === 0) {
            return { minX: -5, maxX: 15, minY: -5, maxY: 15 };
        }
        
        let minX = Infinity, maxX = -Infinity;
        let minY = Infinity, maxY = -Infinity;
        
        this.walls.forEach(wall => {
            minX = Math.min(minX, wall.start.x, wall.end.x);
            maxX = Math.max(maxX, wall.start.x, wall.end.x);
            minY = Math.min(minY, wall.start.y, wall.end.y);
            maxY = Math.max(maxY, wall.start.y, wall.end.y);
        });
        
        this.doors.forEach(door => {
            minX = Math.min(minX, door.position.x);
            maxX = Math.max(maxX, door.position.x);
            minY = Math.min(minY, door.position.y);
            maxY = Math.max(maxY, door.position.y);
        });
        
        this.windows.forEach(window => {
            minX = Math.min(minX, window.position.x);
            maxX = Math.max(maxX, window.position.x);
            minY = Math.min(minY, window.position.y);
            maxY = Math.max(maxY, window.position.y);
        });
        
        return { minX, maxX, minY, maxY };
    },
    
    autoFitView: function() {
        if (!this.autoFitEnabled) return;
        
        const bounds = this.calculateBounds();
        const padding = 2;
        
        const contentWidth = bounds.maxX - bounds.minX + padding * 2;
        const contentHeight = bounds.maxY - bounds.minY + padding * 2;
        
        const canvasWidth = this.canvas.width;
        const canvasHeight = this.canvas.height;
        
        const scaleX = canvasWidth / contentWidth;
        const scaleY = canvasHeight / contentHeight;
        const newScale = Math.min(scaleX, scaleY, 50);
        
        const centerX = (bounds.minX + bounds.maxX) / 2;
        const centerY = (bounds.minY + bounds.maxY) / 2;
        
        this.scale = newScale;
        this.offsetX = canvasWidth / 2 - centerX * newScale;
        this.offsetY = canvasHeight / 2 - centerY * newScale;
    },
    
    bindEvents: function() {
        // 工具切换
        document.getElementById('tool-wall').addEventListener('click', () => this.setTool('wall'));
        document.getElementById('tool-door').addEventListener('click', () => this.setTool('door'));
        document.getElementById('tool-window').addEventListener('click', () => this.setTool('window'));
        document.getElementById('tool-select').addEventListener('click', () => this.setTool('select'));
        document.getElementById('tool-delete').addEventListener('click', () => this.setTool('delete'));
        
        // 墙参数
        document.getElementById('wall-thickness').addEventListener('change', (e) => {
            this.wallThickness = parseFloat(e.target.value);
            this.render();
        });
        
        document.getElementById('wall-height').addEventListener('change', (e) => {
            this.wallHeight = parseFloat(e.target.value);
            this.render();
        });
        
        // 生成3D户型
        document.getElementById('generate-3d').addEventListener('click', () => {
            this.generate3DFloorplan();
        });
        
        // Canvas事件
        this.canvas.addEventListener('mousedown', (e) => this.onMouseDown(e));
        this.canvas.addEventListener('mousemove', (e) => this.onMouseMove(e));
        this.canvas.addEventListener('mouseup', (e) => this.onMouseUp(e));
        this.canvas.addEventListener('mouseleave', (e) => this.onMouseUp(e));
        this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
        
        // 键盘事件
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Delete' || e.key === 'Backspace') {
                if (this.selectedElement) {
                    this.deleteElement(this.selectedElement);
                }
            }
            if (e.key === 'Escape') {
                this.isDrawing = false;
                this.startPos = null;
                this.render();
            }
        });
    },
    
    setTool: function(tool) {
        this.currentTool = tool;
        this.selectedElement = null;
        
        // 更新按钮样式
        document.querySelectorAll('.tool-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        
        const toolBtn = document.getElementById('tool-' + tool);
        if (toolBtn) {
            toolBtn.classList.add('active');
        }
        
        this.render();
    },
    
    getCanvasCoords: function(e) {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        
        return {
            x: (e.clientX - rect.left) * scaleX,
            y: (e.clientY - rect.top) * scaleY
        };
    },
    
    worldToCanvas: function(x, y) {
        return {
            x: this.offsetX + x * this.scale,
            y: this.offsetY + y * this.scale
        };
    },
    
    canvasToWorld: function(x, y) {
        return {
            x: (x - this.offsetX) / this.scale,
            y: (y - this.offsetY) / this.scale
        };
    },
    
    snapToGrid: function(pos) {
        return {
            x: Math.round(pos.x / this.gridSize) * this.gridSize,
            y: Math.round(pos.y / this.gridSize) * this.gridSize
        };
    },
    
    onMouseDown: function(e) {
        const canvasPos = this.getCanvasCoords(e);
        const worldPos = this.canvasToWorld(canvasPos.x, canvasPos.y);
        const snappedPos = this.snapToGrid(worldPos);
        
        switch (this.currentTool) {
            case 'wall':
                this.isDrawing = true;
                this.startPos = snappedPos;
                break;
                
            case 'door':
                this.addDoor(snappedPos);
                break;
                
            case 'window':
                this.addWindow(snappedPos);
                break;
                
            case 'select':
                this.selectElementAt(canvasPos);
                break;
                
            case 'delete':
                this.deleteElementAt(canvasPos);
                break;
        }
    },
    
    onMouseMove: function(e) {
        const canvasPos = this.getCanvasCoords(e);
        const worldPos = this.canvasToWorld(canvasPos.x, canvasPos.y);
        this.mousePos = this.snapToGrid(worldPos);
        
        if (this.isDrawing && this.currentTool === 'wall' && this.startPos) {
            this.render();
            this.drawPreviewWall(this.startPos, this.mousePos);
        }
    },
    
    onMouseUp: function(e) {
        if (this.isDrawing && this.currentTool === 'wall' && this.startPos) {
            const endPos = this.mousePos;
            
            // 检查墙是否有足够的长度
            const dx = endPos.x - this.startPos.x;
            const dy = endPos.y - this.startPos.y;
            const length = Math.sqrt(dx * dx + dy * dy);
            
            if (length > 0.1) {
                this.addWall(this.startPos, endPos);
            }
        }
        
        this.isDrawing = false;
        this.startPos = null;
        this.render();
    },
    
    addWall: function(start, end) {
        const wall = {
            type: 'wall',
            id: 'wall-' + Date.now(),
            start: { ...start },
            end: { ...end },
            thickness: this.wallThickness,
            height: this.wallHeight
        };
        
        this.walls.push(wall);
        this.notifyChange();
    },
    
    addDoor: function(pos) {
        const door = {
            type: 'door',
            id: 'door-' + Date.now(),
            position: { ...pos },
            width: 0.9,
            height: 2.1
        };
        
        this.doors.push(door);
        this.notifyChange();
        this.render();
    },
    
    addWindow: function(pos) {
        const window = {
            type: 'window',
            id: 'window-' + Date.now(),
            position: { ...pos },
            width: 1.5,
            height: 1.2,
            elevation: 0.9
        };
        
        this.windows.push(window);
        this.notifyChange();
        this.render();
    },
    
    selectElementAt: function(canvasPos) {
        // 检查门
        for (let door of this.doors) {
            const doorCanvasPos = this.worldToCanvas(door.position.x, door.position.y);
            const dx = canvasPos.x - doorCanvasPos.x;
            const dy = canvasPos.y - doorCanvasPos.y;
            if (Math.sqrt(dx * dx + dy * dy) < 20) {
                this.selectedElement = door;
                this.render();
                return;
            }
        }
        
        // 检查窗
        for (let window of this.windows) {
            const winCanvasPos = this.worldToCanvas(window.position.x, window.position.y);
            const dx = canvasPos.x - winCanvasPos.x;
            const dy = canvasPos.y - winCanvasPos.y;
            if (Math.sqrt(dx * dx + dy * dy) < 20) {
                this.selectedElement = window;
                this.render();
                return;
            }
        }
        
        // 检查墙
        for (let wall of this.walls) {
            if (this.isPointNearLine(canvasPos, wall)) {
                this.selectedElement = wall;
                this.render();
                return;
            }
        }
        
        this.selectedElement = null;
        this.render();
    },
    
    isPointNearLine: function(point, wall) {
        const start = this.worldToCanvas(wall.start.x, wall.start.y);
        const end = this.worldToCanvas(wall.end.x, wall.end.y);
        
        const dx = end.x - start.x;
        const dy = end.y - start.y;
        const length = Math.sqrt(dx * dx + dy * dy);
        
        if (length === 0) return false;
        
        const t = Math.max(0, Math.min(1, 
            ((point.x - start.x) * dx + (point.y - start.y) * dy) / (length * length)
        ));
        
        const nearestX = start.x + t * dx;
        const nearestY = start.y + t * dy;
        
        const distance = Math.sqrt(
            Math.pow(point.x - nearestX, 2) + 
            Math.pow(point.y - nearestY, 2)
        );
        
        return distance < 10;
    },
    
    deleteElement: function(element) {
        if (!element) return;
        
        if (element.type === 'wall') {
            this.walls = this.walls.filter(w => w.id !== element.id);
        } else if (element.type === 'door') {
            this.doors = this.doors.filter(d => d.id !== element.id);
        } else if (element.type === 'window') {
            this.windows = this.windows.filter(w => w.id !== element.id);
        }
        
        this.selectedElement = null;
        this.notifyChange();
        this.render();
    },
    
    deleteElementAt: function(canvasPos) {
        this.selectElementAt(canvasPos);
        if (this.selectedElement) {
            this.deleteElement(this.selectedElement);
        }
    },
    
    render: function() {
        // 自动调整视图以适应所有元素
        this.autoFitView();
        
        const ctx = this.ctx;
        const canvas = this.canvas;
        
        // 清空画布
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // 绘制网格
        this.drawGrid();
        
        // 绘制墙体
        this.walls.forEach(wall => this.drawWall(wall));
        
        // 绘制门
        this.doors.forEach(door => this.drawDoor(door));
        
        // 绘制窗
        this.windows.forEach(window => this.drawWindow(window));
        
        // 绘制选中元素
        if (this.selectedElement) {
            this.drawSelectedElement();
        }
    },
    
    drawGrid: function() {
        const ctx = this.ctx;
        const canvas = this.canvas;
        
        ctx.strokeStyle = '#e0e0e0';
        ctx.lineWidth = 0.5;
        
        // 绘制网格线
        for (let x = -10; x <= 20; x += this.gridSize) {
            const canvasX = this.offsetX + x * this.scale;
            ctx.beginPath();
            ctx.moveTo(canvasX, 0);
            ctx.lineTo(canvasX, canvas.height);
            ctx.stroke();
        }
        
        for (let y = -10; y <= 20; y += this.gridSize) {
            const canvasY = this.offsetY + y * this.scale;
            ctx.beginPath();
            ctx.moveTo(0, canvasY);
            ctx.lineTo(canvas.width, canvasY);
            ctx.stroke();
        }
        
        // 绘制原点
        const origin = this.worldToCanvas(0, 0);
        ctx.fillStyle = '#3498db';
        ctx.beginPath();
        ctx.arc(origin.x, origin.y, 5, 0, Math.PI * 2);
        ctx.fill();
    },
    
    drawWall: function(wall) {
        const ctx = this.ctx;
        const start = this.worldToCanvas(wall.start.x, wall.start.y);
        const end = this.worldToCanvas(wall.end.x, wall.end.y);
        
        // 计算墙的方向
        const dx = end.x - start.x;
        const dy = end.y - start.y;
        const length = Math.sqrt(dx * dx + dy * dy);
        
        if (length === 0) return;
        
        // 计算法线方向
        const nx = -dy / length;
        const ny = dx / length;
        
        // 墙的厚度
        const thickness = wall.thickness * this.scale;
        
        // 绘制实心墙
        ctx.fillStyle = '#bdc3c7';
        ctx.strokeStyle = '#7f8c8d';
        ctx.lineWidth = 1;
        
        ctx.beginPath();
        ctx.moveTo(start.x + nx * thickness / 2, start.y + ny * thickness / 2);
        ctx.lineTo(end.x + nx * thickness / 2, end.y + ny * thickness / 2);
        ctx.lineTo(end.x - nx * thickness / 2, end.y - ny * thickness / 2);
        ctx.lineTo(start.x - nx * thickness / 2, start.y - ny * thickness / 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        
        // 绘制墙的中心线（虚线）
        ctx.strokeStyle = '#95a5a6';
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();
        ctx.setLineDash([]);
    },
    
    drawDoor: function(door) {
        const ctx = this.ctx;
        const pos = this.worldToCanvas(door.position.x, door.position.y);
        const width = door.width * this.scale;
        
        // 绘制门（蓝色半圆表示）
        ctx.fillStyle = 'rgba(52, 152, 219, 0.3)';
        ctx.strokeStyle = '#3498db';
        ctx.lineWidth = 2;
        
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, width / 2, -Math.PI / 2, Math.PI / 2);
        ctx.fill();
        ctx.stroke();
        
        // 绘制门框线
        ctx.beginPath();
        ctx.moveTo(pos.x, pos.y - width / 2);
        ctx.lineTo(pos.x, pos.y + width / 2);
        ctx.stroke();
        
        // 绘制门标签
        ctx.fillStyle = '#3498db';
        ctx.font = '10px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('门', pos.x, pos.y - width / 2 - 5);
    },
    
    drawWindow: function(window) {
        const ctx = this.ctx;
        const pos = this.worldToCanvas(window.position.x, window.position.y);
        const width = window.width * this.scale;
        
        // 绘制窗（绿色矩形表示）
        ctx.fillStyle = 'rgba(46, 204, 113, 0.3)';
        ctx.strokeStyle = '#2ecc71';
        ctx.lineWidth = 2;
        
        ctx.fillRect(pos.x - width / 2, pos.y - 10, width, 20);
        ctx.strokeRect(pos.x - width / 2, pos.y - 10, width, 20);
        
        // 绘制窗标签
        ctx.fillStyle = '#2ecc71';
        ctx.font = '10px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('窗', pos.x, pos.y - 15);
    },
    
    drawPreviewWall: function(start, end) {
        const ctx = this.ctx;
        const startCanvas = this.worldToCanvas(start.x, start.y);
        const endCanvas = this.worldToCanvas(end.x, end.y);
        
        ctx.strokeStyle = '#3498db';
        ctx.setLineDash([10, 5]);
        ctx.lineWidth = 2;
        
        ctx.beginPath();
        ctx.moveTo(startCanvas.x, startCanvas.y);
        ctx.lineTo(endCanvas.x, endCanvas.y);
        ctx.stroke();
        
        ctx.setLineDash([]);
    },
    
    drawSelectedElement: function() {
        const ctx = this.ctx;
        
        if (this.selectedElement.type === 'wall') {
            const start = this.worldToCanvas(this.selectedElement.start.x, this.selectedElement.start.y);
            const end = this.worldToCanvas(this.selectedElement.end.x, this.selectedElement.end.y);
            
            ctx.strokeStyle = '#e74c3c';
            ctx.lineWidth = 3;
            ctx.setLineDash([5, 5]);
            
            ctx.beginPath();
            ctx.moveTo(start.x, start.y);
            ctx.lineTo(end.x, end.y);
            ctx.stroke();
            
            ctx.setLineDash([]);
        } else if (this.selectedElement.type === 'door' || this.selectedElement.type === 'window') {
            const pos = this.worldToCanvas(this.selectedElement.position.x, this.selectedElement.position.y);
            
            ctx.strokeStyle = '#e74c3c';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(pos.x, pos.y, 25, 0, Math.PI * 2);
            ctx.stroke();
        }
    },
    
    getFloorplanData: function() {
        return {
            walls: [...this.walls],
            doors: [...this.doors],
            windows: [...this.windows],
            wallThickness: this.wallThickness,
            wallHeight: this.wallHeight
        };
    },
    
    loadFloorplanData: function(data) {
        if (!data) return;
        
        this.walls = data.walls || [];
        this.doors = data.doors || [];
        this.windows = data.windows || [];
        this.wallThickness = data.wallThickness || 0.2;
        this.wallHeight = data.wallHeight || 2.8;
        
        document.getElementById('wall-thickness').value = this.wallThickness;
        document.getElementById('wall-height').value = this.wallHeight;
        
        this.render();
    },
    
    generate3DFloorplan: function() {
        const floorplanData = this.getFloorplanData();
        
        // 触发回调函数，通知3D场景生成户型
        if (this.onFloorplanChange) {
            this.onFloorplanChange(floorplanData);
        }
        
        // 显示提示
        alert('3D户型图已生成！请在3D场景中查看。');
    },
    
    takeScreenshot: function() {
        // 创建临时canvas用于截图
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = this.canvas.width;
        tempCanvas.height = this.canvas.height;
        const tempCtx = tempCanvas.getContext('2d');
        
        // 绘制白色背景
        tempCtx.fillStyle = '#ffffff';
        tempCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
        
        // 绘制户型图
        tempCtx.drawImage(this.canvas, 0, 0);
        
        // 添加标题
        tempCtx.fillStyle = '#333';
        tempCtx.font = 'bold 16px Arial';
        tempCtx.textAlign = 'center';
        tempCtx.fillText('户型平面图', tempCanvas.width / 2, 25);
        
        // 添加时间戳
        tempCtx.font = '10px Arial';
        tempCtx.fillStyle = '#999';
        tempCtx.fillText(new Date().toLocaleString(), tempCanvas.width / 2, 40);
        
        // 转换为图片并下载
        const link = document.createElement('a');
        link.download = 'floorplan-' + Date.now() + '.png';
        link.href = tempCanvas.toDataURL('image/png');
        link.click();
    },
    
    notifyChange: function() {
        // 只有在启用自动同步时才触发回调
        if (this.autoSyncEnabled && this.onFloorplanChange) {
            this.onFloorplanChange(this.getFloorplanData());
        }
    },
    
    setAutoSync: function(enabled) {
        this.autoSyncEnabled = enabled;
    },
    
    syncTo3D: function() {
        // 手动同步到3D场景
        if (this.onFloorplanChange) {
            this.onFloorplanChange(this.getFloorplanData());
            console.log('户型图已同步到3D场景');
        }
    },
    
    clear: function() {
        this.walls = [];
        this.doors = [];
        this.windows = [];
        this.selectedElement = null;
        this.render();
    },
    
    createDefaultRoom: function() {
        // 创建一个默认的房间
        this.walls = [
            {
                type: 'wall',
                id: 'wall-default-1',
                start: { x: 0, y: 0 },
                end: { x: 8, y: 0 },
                thickness: 0.2,
                height: 2.8
            },
            {
                type: 'wall',
                id: 'wall-default-2',
                start: { x: 8, y: 0 },
                end: { x: 8, y: 6 },
                thickness: 0.2,
                height: 2.8
            },
            {
                type: 'wall',
                id: 'wall-default-3',
                start: { x: 8, y: 6 },
                end: { x: 0, y: 6 },
                thickness: 0.2,
                height: 2.8
            },
            {
                type: 'wall',
                id: 'wall-default-4',
                start: { x: 0, y: 6 },
                end: { x: 0, y: 0 },
                thickness: 0.2,
                height: 2.8
            }
        ];
        
        // 添加一个门
        this.doors = [
            {
                type: 'door',
                id: 'door-default-1',
                position: { x: 4, y: 0 },
                width: 0.9,
                height: 2.1
            }
        ];
        
        // 添加一个窗
        this.windows = [
            {
                type: 'window',
                id: 'window-default-1',
                position: { x: 8, y: 3 },
                width: 1.5,
                height: 1.2,
                elevation: 0.9
            }
        ];
        
        this.render();
        this.notifyChange();
    }
};

// 导出FloorplanEditor供其他模块使用
window.FloorplanEditor = FloorplanEditor;
