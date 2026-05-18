/**
 * Mock API - 模拟后端API
 * 所有数据使用本地缓存（localStorage）存储
 */

const MockAPI = {
    users: {
        login: function(credentials) {
            return new Promise((resolve, reject) => {
                setTimeout(() => {
                    const users = JSON.parse(localStorage.getItem('registeredUsers') || '[]');
                    const user = users.find(u => 
                        u.username === credentials.username && 
                        u.password === credentials.password
                    );
                    
                    if (user) {
                        const userData = {
                            id: user.id,
                            username: user.username,
                            email: user.email,
                            token: 'mock-token-' + Date.now()
                        };
                        resolve({ success: true, data: userData });
                    } else {
                        reject({ success: false, message: '用户名或密码错误' });
                    }
                }, 500);
            });
        },
        
        register: function(userData) {
            return new Promise((resolve, reject) => {
                setTimeout(() => {
                    const users = JSON.parse(localStorage.getItem('registeredUsers') || '[]');
                    
                    // 检查用户名是否已存在
                    const existingUser = users.find(u => u.username === userData.username);
                    if (existingUser) {
                        reject({ success: false, message: '用户名已存在' });
                        return;
                    }
                    
                    // 检查邮箱是否已存在
                    const existingEmail = users.find(u => u.email === userData.email);
                    if (existingEmail) {
                        reject({ success: false, message: '邮箱已被注册' });
                        return;
                    }
                    
                    const newUser = {
                        id: 'user-' + Date.now(),
                        username: userData.username,
                        email: userData.email,
                        password: userData.password,
                        createdAt: new Date().toISOString()
                    };
                    
                    users.push(newUser);
                    localStorage.setItem('registeredUsers', JSON.stringify(users));
                    
                    resolve({ 
                        success: true, 
                        data: { 
                            id: newUser.id, 
                            username: newUser.username,
                            email: newUser.email 
                        } 
                    });
                }, 500);
            });
        },
        
        getCurrentUser: function() {
            return new Promise((resolve) => {
                const userData = sessionStorage.getItem('currentUser');
                if (userData) {
                    resolve({ success: true, data: JSON.parse(userData) });
                } else {
                    resolve({ success: false, data: null });
                }
            });
        },
        
        logout: function() {
            return new Promise((resolve) => {
                sessionStorage.removeItem('currentUser');
                resolve({ success: true });
            });
        }
    },
    
    projects: {
        save: function(projectData) {
            return new Promise((resolve) => {
                setTimeout(() => {
                    const currentUser = JSON.parse(sessionStorage.getItem('currentUser') || '{}');
                    const userId = currentUser.id || 'guest';
                    
                    const projects = JSON.parse(localStorage.getItem('projects_' + userId) || '[]');
                    
                    if (projectData.id) {
                        const index = projects.findIndex(p => p.id === projectData.id);
                        if (index !== -1) {
                            projects[index] = {
                                ...projectData,
                                updatedAt: new Date().toISOString()
                            };
                        } else {
                            projectData.createdAt = new Date().toISOString();
                            projectData.updatedAt = projectData.createdAt;
                            projects.push(projectData);
                        }
                    } else {
                        projectData.id = 'project-' + Date.now();
                        projectData.createdAt = new Date().toISOString();
                        projectData.updatedAt = projectData.createdAt;
                        projects.push(projectData);
                    }
                    
                    localStorage.setItem('projects_' + userId, JSON.stringify(projects));
                    resolve({ success: true, data: projectData });
                }, 300);
            });
        },
        
        list: function() {
            return new Promise((resolve) => {
                setTimeout(() => {
                    const currentUser = JSON.parse(sessionStorage.getItem('currentUser') || '{}');
                    const userId = currentUser.id || 'guest';
                    
                    const projects = JSON.parse(localStorage.getItem('projects_' + userId) || '[]');
                    // 按时间倒序排序
                    projects.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
                    resolve({ success: true, data: projects });
                }, 300);
            });
        },
        
        get: function(projectId) {
            return new Promise((resolve, reject) => {
                setTimeout(() => {
                    const currentUser = JSON.parse(sessionStorage.getItem('currentUser') || '{}');
                    const userId = currentUser.id || 'guest';
                    
                    const projects = JSON.parse(localStorage.getItem('projects_' + userId) || '[]');
                    const project = projects.find(p => p.id === projectId);
                    
                    if (project) {
                        resolve({ success: true, data: project });
                    } else {
                        reject({ success: false, message: '项目不存在' });
                    }
                }, 300);
            });
        },
        
        delete: function(projectId) {
            return new Promise((resolve) => {
                setTimeout(() => {
                    const currentUser = JSON.parse(sessionStorage.getItem('currentUser') || '{}');
                    const userId = currentUser.id || 'guest';
                    
                    let projects = JSON.parse(localStorage.getItem('projects_' + userId) || '[]');
                    projects = projects.filter(p => p.id !== projectId);
                    
                    localStorage.setItem('projects_' + userId, JSON.stringify(projects));
                    resolve({ success: true });
                }, 300);
            });
        }
    },
    
    customModels: {
        save: function(modelData) {
            return new Promise((resolve) => {
                setTimeout(() => {
                    const currentUser = JSON.parse(sessionStorage.getItem('currentUser') || '{}');
                    const userId = currentUser.id || 'guest';
                    
                    const customModels = JSON.parse(localStorage.getItem('customModels_' + userId) || '[]');
                    
                    modelData.id = 'custom-' + Date.now();
                    modelData.createdAt = new Date().toISOString();
                    modelData.isCustom = true;
                    
                    customModels.push(modelData);
                    localStorage.setItem('customModels_' + userId, JSON.stringify(customModels));
                    
                    resolve({ success: true, data: modelData });
                }, 500);
            });
        },
        
        list: function() {
            return new Promise((resolve) => {
                setTimeout(() => {
                    const currentUser = JSON.parse(sessionStorage.getItem('currentUser') || '{}');
                    const userId = currentUser.id || 'guest';
                    
                    const customModels = JSON.parse(localStorage.getItem('customModels_' + userId) || '[]');
                    resolve({ success: true, data: customModels });
                }, 300);
            });
        },
        
        delete: function(modelId) {
            return new Promise((resolve) => {
                setTimeout(() => {
                    const currentUser = JSON.parse(sessionStorage.getItem('currentUser') || '{}');
                    const userId = currentUser.id || 'guest';
                    
                    let customModels = JSON.parse(localStorage.getItem('customModels_' + userId) || '[]');
                    customModels = customModels.filter(m => m.id !== modelId);
                    
                    localStorage.setItem('customModels_' + userId, JSON.stringify(customModels));
                    resolve({ success: true });
                }, 300);
            });
        }
    },
    
    furnitureLibrary: {
        // 获取默认家具库（预设数据）
        getDefaultFurniture: function() {
            return [
                // 客厅家具
                {
                    id: 'sofa-1',
                    name: '三人沙发',
                    category: 'living',
                    price: 2999,
                    icon: '🛋️',
                    color: '#8B4513',
                    dimensions: { width: 2.5, height: 0.9, depth: 1.0 },
                    material: 'fabric',
                    description: '舒适布艺三人沙发'
                },
                {
                    id: 'sofa-2',
                    name: '双人沙发',
                    category: 'living',
                    price: 1999,
                    icon: '🛋️',
                    color: '#4682B4',
                    dimensions: { width: 1.8, height: 0.9, depth: 1.0 },
                    material: 'leather',
                    description: '现代简约双人沙发'
                },
                {
                    id: 'coffee-table-1',
                    name: '茶几',
                    category: 'living',
                    price: 899,
                    icon: '🪑',
                    color: '#8B4513',
                    dimensions: { width: 1.2, height: 0.45, depth: 0.6 },
                    material: 'wood',
                    description: '实木茶几'
                },
                {
                    id: 'tv-cabinet-1',
                    name: '电视柜',
                    category: 'living',
                    price: 1599,
                    icon: '📺',
                    color: '#2F4F4F',
                    dimensions: { width: 2.0, height: 0.5, depth: 0.45 },
                    material: 'wood',
                    description: '简约现代电视柜'
                },
                {
                    id: 'armchair-1',
                    name: '单人休闲椅',
                    category: 'living',
                    price: 1299,
                    icon: '🪑',
                    color: '#CD853F',
                    dimensions: { width: 0.8, height: 0.9, depth: 0.85 },
                    material: 'fabric',
                    description: '舒适单人休闲椅'
                },
                {
                    id: 'bookshelf-1',
                    name: '书架',
                    category: 'living',
                    price: 1899,
                    icon: '📚',
                    color: '#8B4513',
                    dimensions: { width: 1.2, height: 2.0, depth: 0.35 },
                    material: 'wood',
                    description: '多层书架'
                },
                // 卧室家具
                {
                    id: 'bed-1',
                    name: '1.8米双人床',
                    category: 'bedroom',
                    price: 3999,
                    icon: '🛏️',
                    color: '#D2B48C',
                    dimensions: { width: 2.0, height: 1.2, depth: 2.2 },
                    material: 'wood',
                    description: '舒适实木双人床'
                },
                {
                    id: 'bed-2',
                    name: '1.5米单人床',
                    category: 'bedroom',
                    price: 2599,
                    icon: '🛏️',
                    color: '#87CEEB',
                    dimensions: { width: 1.6, height: 1.2, depth: 2.0 },
                    material: 'wood',
                    description: '简约单人床'
                },
                {
                    id: 'wardrobe-1',
                    name: '四门衣柜',
                    category: 'bedroom',
                    price: 4599,
                    icon: '🗄️',
                    color: '#DEB887',
                    dimensions: { width: 2.4, height: 2.4, depth: 0.6 },
                    material: 'wood',
                    description: '大容量四门衣柜'
                },
                {
                    id: 'nightstand-1',
                    name: '床头柜',
                    category: 'bedroom',
                    price: 499,
                    icon: '🗃️',
                    color: '#8B4513',
                    dimensions: { width: 0.5, height: 0.55, depth: 0.4 },
                    material: 'wood',
                    description: '简约床头柜'
                },
                {
                    id: 'dresser-1',
                    name: '梳妆台',
                    category: 'bedroom',
                    price: 1899,
                    icon: '🪞',
                    color: '#FAEBD7',
                    dimensions: { width: 1.2, height: 0.75, depth: 0.45 },
                    material: 'wood',
                    description: '带镜梳妆台'
                },
                // 餐厅家具
                {
                    id: 'dining-table-1',
                    name: '餐桌',
                    category: 'dining',
                    price: 2599,
                    icon: '🍽️',
                    color: '#8B4513',
                    dimensions: { width: 1.6, height: 0.75, depth: 0.9 },
                    material: 'wood',
                    description: '实木餐桌'
                },
                {
                    id: 'dining-chair-1',
                    name: '餐椅',
                    category: 'dining',
                    price: 399,
                    icon: '🪑',
                    color: '#2F4F4F',
                    dimensions: { width: 0.45, height: 0.9, depth: 0.5 },
                    material: 'wood',
                    description: '现代简约餐椅'
                },
                {
                    id: 'sideboard-1',
                    name: '餐边柜',
                    category: 'dining',
                    price: 1599,
                    icon: '🗄️',
                    color: '#8B4513',
                    dimensions: { width: 1.5, height: 0.85, depth: 0.4 },
                    material: 'wood',
                    description: '多功能餐边柜'
                },
                // 厨房家具
                {
                    id: 'kitchen-cabinet-1',
                    name: '整体橱柜',
                    category: 'kitchen',
                    price: 8999,
                    icon: '🍳',
                    color: '#F5F5F5',
                    dimensions: { width: 3.0, height: 0.85, depth: 0.6 },
                    material: 'particleboard',
                    description: '现代整体橱柜'
                },
                {
                    id: 'kitchen-island-1',
                    name: '厨房中岛',
                    category: 'kitchen',
                    price: 4999,
                    icon: '🏠',
                    color: '#D2B48C',
                    dimensions: { width: 1.8, height: 0.9, depth: 0.9 },
                    material: 'stone',
                    description: '多功能厨房中岛'
                },
                // 卫浴家具
                {
                    id: 'bathroom-cabinet-1',
                    name: '浴室柜',
                    category: 'bathroom',
                    price: 1899,
                    icon: '🚿',
                    color: '#F5F5F5',
                    dimensions: { width: 1.0, height: 0.8, depth: 0.5 },
                    material: 'PVC',
                    description: '现代简约浴室柜'
                },
                {
                    id: 'toilet-1',
                    name: '马桶',
                    category: 'bathroom',
                    price: 2999,
                    icon: '🚽',
                    color: '#FFFFFF',
                    dimensions: { width: 0.4, height: 0.7, depth: 0.7 },
                    material: 'ceramic',
                    description: '智能马桶'
                },
                {
                    id: 'bathtub-1',
                    name: '浴缸',
                    category: 'bathroom',
                    price: 4599,
                    icon: '🛁',
                    color: '#FFFFFF',
                    dimensions: { width: 0.8, height: 0.6, depth: 1.7 },
                    material: 'acrylic',
                    description: '独立式浴缸'
                },
                // 书房家具
                {
                    id: 'desk-1',
                    name: '书桌',
                    category: 'office',
                    price: 1999,
                    icon: '🖥️',
                    color: '#8B4513',
                    dimensions: { width: 1.6, height: 0.75, depth: 0.8 },
                    material: 'wood',
                    description: '实木书桌'
                },
                {
                    id: 'office-chair-1',
                    name: '办公椅',
                    category: 'office',
                    price: 1299,
                    icon: '🪑',
                    color: '#2F4F4F',
                    dimensions: { width: 0.6, height: 1.1, depth: 0.6 },
                    material: 'fabric',
                    description: '人体工学办公椅'
                },
                {
                    id: 'bookcase-1',
                    name: '文件柜',
                    category: 'office',
                    price: 899,
                    icon: '📁',
                    color: '#708090',
                    dimensions: { width: 0.8, height: 1.8, depth: 0.4 },
                    material: 'metal',
                    description: '钢制文件柜'
                },
                {
                    id: 'computer-desk-1',
                    name: '电脑桌',
                    category: 'office',
                    price: 1599,
                    icon: '💻',
                    color: '#1a1a1a',
                    dimensions: { width: 1.4, height: 0.75, depth: 0.7 },
                    material: 'wood',
                    description: '电竞电脑桌'
                }
            ];
        },
        
        getByCategory: function(category) {
            return new Promise((resolve) => {
                setTimeout(() => {
                    const defaultFurniture = this.getDefaultFurniture();
                    let furniture = [...defaultFurniture];
                    
                    // 加载自定义模型
                    const currentUser = JSON.parse(sessionStorage.getItem('currentUser') || '{}');
                    const userId = currentUser.id || 'guest';
                    const customModels = JSON.parse(localStorage.getItem('customModels_' + userId) || '[]');
                    
                    if (customModels.length > 0) {
                        furniture = furniture.concat(customModels);
                    }
                    
                    // 按分类过滤
                    if (category !== 'all') {
                        if (category === 'custom') {
                            furniture = furniture.filter(item => item.isCustom);
                        } else {
                            furniture = furniture.filter(item => item.category === category);
                        }
                    }
                    
                    resolve({ success: true, data: furniture });
                }, 200);
            });
        },
        
        getAll: function() {
            return this.getByCategory('all');
        }
    }
};

// 导出MockAPI供其他模块使用
window.MockAPI = MockAPI;
