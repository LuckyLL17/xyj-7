/**
 * 家具库管理模块
 * 管理家具数据、分类、UI渲染和拖拽功能
 */

const FurnitureLibrary = {
    currentCategory: 'all',
    furnitureData: [],
    customModels: [],
    
    init: async function() {
        // 加载家具数据
        await this.loadFurniture();
        this.bindEvents();
        this.render();
    },
    
    loadFurniture: async function() {
        // 从MockAPI加载默认家具
        const defaultFurniture = MockAPI.furnitureLibrary.getDefaultFurniture();
        this.furnitureData = [...defaultFurniture];
        
        // 加载自定义模型
        const currentUser = JSON.parse(sessionStorage.getItem('currentUser') || '{}');
        const userId = currentUser.id || 'guest';
        const customModels = JSON.parse(localStorage.getItem('customModels_' + userId) || '[]');
        this.customModels = customModels;
        
        if (customModels.length > 0) {
            this.furnitureData = this.furnitureData.concat(customModels);
        }
    },
    
    getFurnitureByCategory: function(category) {
        if (category === 'all') {
            return this.furnitureData;
        }
        
        if (category === 'custom') {
            return this.furnitureData.filter(item => item.isCustom);
        }
        
        return this.furnitureData.filter(item => item.category === category);
    },
    
    getFurnitureById: function(id) {
        return this.furnitureData.find(item => item.id === id);
    },
    
    render: function() {
        const furnitureList = document.getElementById('furniture-list');
        const filteredFurniture = this.getFurnitureByCategory(this.currentCategory);
        
        if (filteredFurniture.length === 0) {
            furnitureList.innerHTML = `
                <div class="empty-state" style="grid-column: span 2; width: 100%;">
                    <p>暂无家具</p>
                </div>
            `;
            return;
        }
        
        const html = filteredFurniture.map(item => `
            <div class="furniture-item" 
                 draggable="true" 
                 data-id="${item.id}"
                 data-name="${item.name}"
                 data-category="${item.category}"
                 data-price="${item.price}"
                 data-color="${item.color || '#8b4513'}"
                 data-width="${item.dimensions?.width || 1}"
                 data-height="${item.dimensions?.height || 1}"
                 data-depth="${item.dimensions?.depth || 1}"
                 data-material="${item.material || 'wood'}"
                 data-is-custom="${item.isCustom || false}">
                <div class="furniture-icon">${item.icon || '🪑'}</div>
                <div class="furniture-name">${item.name}</div>
                <div class="furniture-price">¥${item.price}</div>
            </div>
        `).join('');
        
        furnitureList.innerHTML = html;
    },
    
    setCategory: function(category) {
        this.currentCategory = category;
        
        // 更新分类按钮样式
        document.querySelectorAll('.category-item').forEach(item => {
            item.classList.remove('active');
            if (item.dataset.category === category) {
                item.classList.add('active');
            }
        });
        
        this.render();
    },
    
    bindEvents: function() {
        // 分类切换
        document.querySelectorAll('.category-item').forEach(item => {
            item.addEventListener('click', () => {
                this.setCategory(item.dataset.category);
            });
        });
        
        // 家具拖拽事件
        document.getElementById('furniture-list').addEventListener('dragstart', (e) => {
            if (e.target.classList.contains('furniture-item')) {
                // 存储拖拽数据
                const furnitureData = {
                    id: e.target.dataset.id,
                    name: e.target.dataset.name,
                    category: e.target.dataset.category,
                    price: parseFloat(e.target.dataset.price),
                    color: e.target.dataset.color,
                    dimensions: {
                        width: parseFloat(e.target.dataset.width),
                        height: parseFloat(e.target.dataset.height),
                        depth: parseFloat(e.target.dataset.depth)
                    },
                    material: e.target.dataset.material,
                    isCustom: e.target.dataset.isCustom === 'true'
                };
                
                e.dataTransfer.setData('application/json', JSON.stringify(furnitureData));
                e.dataTransfer.effectAllowed = 'copy';
            }
        });
    },
    
    addCustomModel: function(modelData) {
        // 保存到本地存储
        const currentUser = JSON.parse(sessionStorage.getItem('currentUser') || '{}');
        const userId = currentUser.id || 'guest';
        
        let customModels = JSON.parse(localStorage.getItem('customModels_' + userId) || '[]');
        
        const newModel = {
            ...modelData,
            id: 'custom-' + Date.now(),
            createdAt: new Date().toISOString(),
            isCustom: true
        };
        
        customModels.push(newModel);
        localStorage.setItem('customModels_' + userId, JSON.stringify(customModels));
        
        // 更新内存数据
        this.customModels.push(newModel);
        this.furnitureData.push(newModel);
        
        // 重新渲染
        this.render();
        
        return newModel;
    },
    
    getMaterialColor: function(material) {
        const materialColors = {
            'wood': '#8B4513',
            'fabric': '#708090',
            'leather': '#654321',
            'metal': '#708090',
            'glass': '#E0FFFF',
            'stone': '#D2B48C',
            'ceramic': '#FFFFFF',
            'acrylic': '#FFFFFF',
            'PVC': '#F5F5F5',
            'particleboard': '#DEB887'
        };
        
        return materialColors[material] || '#8B4513';
    }
};

// 导出FurnitureLibrary供其他模块使用
window.FurnitureLibrary = FurnitureLibrary;
