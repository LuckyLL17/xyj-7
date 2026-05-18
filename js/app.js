/**
 * 主应用入口
 * 整合所有模块，处理UI事件绑定和初始化
 */

const App = {
    currentProjectId: null,
    
    init: function() {
        // 检查认证状态
        this.checkAuth();
        
        // 绑定所有UI事件
        this.bindAllEvents();
    },
    
    checkAuth: function() {
        const hasShareParam = typeof ShareManager !== 'undefined' && ShareManager.hasShareParameter();
        
        if (hasShareParam) {
            this.showMainApp();
            this.initMainApp();
            return;
        }
        
        const authResult = AuthManager.checkAuth();
        
        if (authResult.success) {
            this.showMainApp();
            this.initMainApp();
        } else {
            this.showLoginModal();
        }
    },
    
    showLoginModal: function() {
        document.getElementById('login-modal').classList.add('active');
        document.getElementById('register-modal').classList.remove('active');
        document.getElementById('main-app').classList.add('hidden');
    },
    
    showRegisterModal: function() {
        document.getElementById('login-modal').classList.remove('active');
        document.getElementById('register-modal').classList.add('active');
        document.getElementById('main-app').classList.add('hidden');
    },
    
    showMainApp: function() {
        document.getElementById('login-modal').classList.remove('active');
        document.getElementById('register-modal').classList.remove('active');
        document.getElementById('main-app').classList.remove('hidden');
        
        // 更新用户信息显示
        const user = AuthManager.getCurrentUser();
        if (user) {
            document.getElementById('current-user').textContent = user.username;
        }
    },
    
    initMainApp: async function() {
        // 初始化户型图编辑器
        FloorplanEditor.init();
        
        // 初始化家具库
        FurnitureLibrary.init();
        
        // 初始化分享管理器
        if (typeof ShareManager !== 'undefined') {
            ShareManager.init();
        }
        
        // 等待 Three.js 模块加载完成
        try {
            await window.waitForThreeModules(5000);
            console.log('Three.js modules loaded, initializing scene...');
        } catch (error) {
            console.warn('Warning: Three.js modules may not be fully loaded:', error);
        }
        
        // 初始化Three.js场景
        ThreeScene.init();
        
        // 绑定户型图变化回调
        FloorplanEditor.onFloorplanChange = (floorplanData) => {
            this.onFloorplanChange(floorplanData);
        };
        
        // 检查是否有分享参数
        if (typeof ShareManager !== 'undefined' && ShareManager.hasShareParameter()) {
            const sceneState = await ShareManager.loadSharedScene();
            if (sceneState) {
                // 应用分享的场景状态
                ShareManager.applySceneState(sceneState);
                // 显示提示
                this.showSharedSceneNotice();
            }
        } else {
            // 创建默认房间
            FloorplanEditor.createDefaultRoom();
        }
    },
    
    bindAllEvents: function() {
        // 登录相关事件
        this.bindAuthEvents();
        
        // 主应用事件
        this.bindMainAppEvents();
        
        // 项目管理事件
        this.bindProjectEvents();
        
        // 模型上传事件
        this.bindUploadEvents();
        
        // 面板切换事件
        this.bindPanelEvents();
        
        // 属性面板事件
        this.bindPropertyEvents();
        
        // 材质面板事件
        this.bindMaterialEvents();
        
        // 视图控制事件
        this.bindViewControlEvents();
        
        // 报价单事件
        this.bindQuoteEvents();
        
        // 户型图事件
        this.bindFloorplanEvents();
    },
    
    bindAuthEvents: function() {
        // 登录表单
        document.getElementById('login-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value;
            
            try {
                const result = await AuthManager.login(username, password);
                if (result.success) {
                    this.showMainApp();
                    this.initMainApp();
                }
            } catch (error) {
                alert(error.message || '登录失败');
            }
        });
        
        // 注册表单
        document.getElementById('register-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const username = document.getElementById('reg-username').value;
            const email = document.getElementById('reg-email').value;
            const password = document.getElementById('reg-password').value;
            const confirmPassword = document.getElementById('reg-confirm-password').value;
            
            // 用户名校验
            if (!username || username.trim() === '') {
                alert('请输入用户名');
                return;
            }
            if (username.length < 2) {
                alert('用户名至少需要2个字符');
                return;
            }
            if (username.length > 20) {
                alert('用户名不能超过20个字符');
                return;
            }
            const usernameRegex = /^[a-zA-Z0-9_\u4e00-\u9fa5]+$/;
            if (!usernameRegex.test(username)) {
                alert('用户名只能包含字母、数字、下划线和中文');
                return;
            }
            
            // 邮箱校验
            if (!email || email.trim() === '') {
                alert('请输入邮箱');
                return;
            }
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                alert('请输入有效的邮箱地址');
                return;
            }
            
            // 密码校验
            if (!password) {
                alert('请输入密码');
                return;
            }
            if (password.length < 6) {
                alert('密码至少需要6个字符');
                return;
            }
            if (password.length > 32) {
                alert('密码不能超过32个字符');
                return;
            }
            // 密码强度检查
            const hasLetter = /[a-zA-Z]/.test(password);
            const hasNumber = /[0-9]/.test(password);
            if (!hasLetter || !hasNumber) {
                alert('密码需要同时包含字母和数字');
                return;
            }
            
            // 确认密码校验
            if (password !== confirmPassword) {
                alert('两次输入的密码不一致');
                return;
            }
            
            try {
                const result = await AuthManager.register(username, email, password);
                if (result.success) {
                    this.showMainApp();
                    this.initMainApp();
                }
            } catch (error) {
                alert(error.message || '注册失败');
            }
        });
        
        // 切换登录/注册
        document.getElementById('show-register').addEventListener('click', (e) => {
            e.preventDefault();
            this.showRegisterModal();
        });
        
        document.getElementById('show-login').addEventListener('click', (e) => {
            e.preventDefault();
            this.showLoginModal();
        });
        
        // 退出登录
        document.getElementById('logout').addEventListener('click', async () => {
            if (confirm('确定要退出登录吗？')) {
                await AuthManager.logout();
                this.showLoginModal();
                // 清理Three.js场景
                if (ThreeScene) {
                    ThreeScene.dispose();
                }
            }
        });
    },
    
    bindMainAppEvents: function() {
        // 新建项目
        document.getElementById('new-project').addEventListener('click', () => {
            if (confirm('确定要新建项目吗？当前未保存的更改将丢失。')) {
                this.newProject();
            }
        });
        
        // 保存项目
        document.getElementById('save-project').addEventListener('click', () => {
            this.showSaveProjectModal();
        });
        
        // 加载项目
        document.getElementById('load-project').addEventListener('click', () => {
            this.showLoadProjectModal();
        });
    },
    
    bindProjectEvents: function() {
        // 保存项目表单
        document.getElementById('save-project-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const projectName = document.getElementById('project-name').value;
            const projectDescription = document.getElementById('project-description').value;
            
            const projectData = {
                id: this.currentProjectId,
                name: projectName,
                description: projectDescription,
                sceneState: ThreeScene.getSceneState()
            };
            
            try {
                const result = await MockAPI.projects.save(projectData);
                if (result.success) {
                    this.currentProjectId = result.data.id;
                    alert('项目保存成功！');
                    this.hideProjectModal();
                }
            } catch (error) {
                alert('保存失败: ' + (error.message || '未知错误'));
            }
        });
        
        // 取消保存项目
        document.getElementById('cancel-project').addEventListener('click', () => {
            this.hideProjectModal();
        });
        
        // 取消加载项目
        document.getElementById('cancel-load-project').addEventListener('click', () => {
            this.hideProjectModal();
        });
    },
    
    bindUploadEvents: function() {
        // 打开上传模态框
        document.getElementById('upload-model').addEventListener('click', () => {
            document.getElementById('upload-modal').classList.add('active');
        });
        
        // 取消上传
        document.getElementById('cancel-upload').addEventListener('click', () => {
            document.getElementById('upload-modal').classList.remove('active');
            this.clearUploadForm();
        });
        
        // 上传表单
        document.getElementById('upload-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const modelName = document.getElementById('model-name').value;
            const modelCategory = document.getElementById('model-category').value;
            const modelPrice = parseFloat(document.getElementById('model-price').value) || 0;
            const modelFile = document.getElementById('model-file').files[0];
            
            if (!modelFile) {
                alert('请选择3D模型文件');
                return;
            }
            
            // 读取文件
            const reader = new FileReader();
            
            reader.onload = async (event) => {
                const modelData = {
                    name: modelName,
                    category: modelCategory,
                    price: modelPrice,
                    icon: '📦',
                    color: '#808080',
                    dimensions: { width: 1, height: 1, depth: 1 },
                    material: 'custom',
                    fileData: event.target.result,
                    fileName: modelFile.name,
                    fileType: modelFile.type
                };
                
                try {
                    const result = await MockAPI.customModels.save(modelData);
                    if (result.success) {
                        // 添加到家具库
                        FurnitureLibrary.addCustomModel(modelData);
                        alert('模型上传成功！');
                        document.getElementById('upload-modal').classList.remove('active');
                        this.clearUploadForm();
                    }
                } catch (error) {
                    alert('上传失败: ' + (error.message || '未知错误'));
                }
            };
            
            reader.readAsDataURL(modelFile);
        });
    },
    
    bindPanelEvents: function() {
        // 右侧面板标签切换
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const tab = btn.dataset.tab;
                
                // 更新按钮状态
                document.querySelectorAll('.tab-btn').forEach(b => {
                    b.classList.remove('active');
                });
                btn.classList.add('active');
                
                // 显示对应面板
                document.querySelectorAll('.panel-content').forEach(panel => {
                    panel.classList.remove('active');
                });
                document.getElementById(tab + '-panel').classList.add('active');
            });
        });
    },
    
    bindPropertyEvents: function() {
        // 位置输入框变化
        const propInputs = ['prop-x', 'prop-y', 'prop-z', 'rot-x', 'rot-y', 'rot-z', 'scale-x', 'scale-y', 'scale-z'];
        
        propInputs.forEach(id => {
            const input = document.getElementById(id);
            if (input) {
                input.addEventListener('change', () => {
                    ThreeScene.updatePropertyFromInput();
                });
            }
        });
        
        // 删除选中家具
        document.getElementById('delete-selected').addEventListener('click', () => {
            if (ThreeScene.selectedFurniture && confirm('确定要删除选中的家具吗？')) {
                ThreeScene.removeFurniture(ThreeScene.selectedFurniture);
            }
        });
    },
    
    bindMaterialEvents: function() {
        // 颜色选择器
        document.getElementById('material-color').addEventListener('input', (e) => {
            ThreeScene.changeMaterialColor(e.target.value);
        });
        
        // 粗糙度滑块
        document.getElementById('material-roughness').addEventListener('input', (e) => {
            const value = parseFloat(e.target.value);
            document.getElementById('roughness-value').textContent = value.toFixed(2);
            ThreeScene.changeMaterialRoughness(value);
        });
        
        // 金属度滑块
        document.getElementById('material-metalness').addEventListener('input', (e) => {
            const value = parseFloat(e.target.value);
            document.getElementById('metalness-value').textContent = value.toFixed(2);
            ThreeScene.changeMaterialMetalness(value);
        });
        
        // 预设材质
        const materialPresets = {
            'wood': { color: '#8B4513', roughness: 0.7, metalness: 0.1 },
            'white': { color: '#FFFFFF', roughness: 0.5, metalness: 0.0 },
            'black': { color: '#1a1a1a', roughness: 0.4, metalness: 0.2 },
            'gray': { color: '#808080', roughness: 0.5, metalness: 0.3 },
            'blue': { color: '#4169E1', roughness: 0.6, metalness: 0.1 },
            'red': { color: '#DC143C', roughness: 0.5, metalness: 0.1 },
            'green': { color: '#228B22', roughness: 0.6, metalness: 0.1 },
            'yellow': { color: '#FFD700', roughness: 0.4, metalness: 0.3 },
            'pink': { color: '#FFB6C1', roughness: 0.6, metalness: 0.0 },
            'purple': { color: '#800080', roughness: 0.5, metalness: 0.1 },
            'leather': { color: '#654321', roughness: 0.8, metalness: 0.1 },
            'fabric': { color: '#708090', roughness: 0.9, metalness: 0.0 }
        };
        
        document.querySelectorAll('.preset-item').forEach(preset => {
            preset.addEventListener('click', () => {
                const presetName = preset.dataset.preset;
                const presetData = materialPresets[presetName];
                
                if (presetData) {
                    // 更新UI
                    document.getElementById('material-color').value = presetData.color;
                    document.getElementById('material-roughness').value = presetData.roughness;
                    document.getElementById('roughness-value').textContent = presetData.roughness.toFixed(2);
                    document.getElementById('material-metalness').value = presetData.metalness;
                    document.getElementById('metalness-value').textContent = presetData.metalness.toFixed(2);
                    
                    // 更新材质
                    ThreeScene.changeMaterialColor(presetData.color);
                    ThreeScene.changeMaterialRoughness(presetData.roughness);
                    ThreeScene.changeMaterialMetalness(presetData.metalness);
                }
                
                // 更新预设选中状态
                document.querySelectorAll('.preset-item').forEach(p => {
                    p.classList.remove('active');
                });
                preset.classList.add('active');
            });
        });
    },
    
    bindViewControlEvents: function() {
        // 视图控制按钮
        const viewButtons = [
            { id: 'view-front', view: 'front' },
            { id: 'view-back', view: 'back' },
            { id: 'view-left', view: 'left' },
            { id: 'view-right', view: 'right' },
            { id: 'view-top', view: 'top' },
            { id: 'view-perspective', view: 'perspective' },
            { id: 'reset-view', view: 'reset' }
        ];
        
        viewButtons.forEach(btn => {
            const element = document.getElementById(btn.id);
            if (element) {
                element.addEventListener('click', () => {
                    ThreeScene.setView(btn.view);
                    
                    // 更新按钮状态
                    if (btn.view !== 'reset') {
                        document.querySelectorAll('.control-btn').forEach(b => {
                            b.classList.remove('active');
                        });
                        element.classList.add('active');
                    }
                });
            }
        });
    },
    
    bindQuoteEvents: function() {
        // 导出报价单
        document.getElementById('export-quote').addEventListener('click', () => {
            ThreeScene.exportQuote();
        });
    },
    
    bindFloorplanEvents: function() {
        // 编辑户型
        document.getElementById('edit-floorplan').addEventListener('click', () => {
            const tools = document.getElementById('floorplan-tools');
            const editBtn = document.getElementById('edit-floorplan');
            
            if (tools) {
                // 检查当前是否显示（考虑 CSS 默认值）
                const isHidden = tools.style.display === 'none' || 
                    (tools.style.display === '' && window.getComputedStyle(tools).display === 'none');
                
                if (isHidden) {
                    // 进入编辑模式
                    tools.style.display = 'block';
                    editBtn.classList.add('active');
                    editBtn.textContent = '完成编辑';
                    
                    // 禁用自动同步，编辑完成后再同步
                    FloorplanEditor.setAutoSync(false);
                    
                    // 提示用户
                    alert('已进入户型编辑模式。\n\n操作提示：\n• 点击"墙"工具，在画布上拖拽绘制墙体\n• 点击"门"或"窗"工具，在墙体上点击添加\n• 点击"完成编辑"或"生成3D户型"将户型应用到3D场景\n\n注意：编辑过程中不会实时同步，请在完成后点击"完成编辑"。');
                } else {
                    // 退出编辑模式
                    tools.style.display = 'none';
                    editBtn.classList.remove('active');
                    editBtn.textContent = '编辑户型';
                    
                    // 启用自动同步
                    FloorplanEditor.setAutoSync(true);
                    
                    // 手动同步到3D场景
                    FloorplanEditor.syncTo3D();
                    
                    // 提示用户
                    alert('户型编辑完成，已同步到3D场景。');
                }
            }
        });
        
        // 截图保存
        document.getElementById('screenshot-floorplan').addEventListener('click', () => {
            // 优先使用Three.js的俯视图截图
            if (confirm('是否使用3D场景俯视图截图？\n(确定=3D视图，取消=2D户型图)')) {
                ThreeScene.takeTopViewScreenshot();
            } else {
                FloorplanEditor.takeScreenshot();
            }
        });
    },
    
    newProject: function() {
        this.currentProjectId = null;
        
        // 清除场景
        ThreeScene.clearFurniture();
        ThreeScene.clearWalls();
        
        // 清除户型图
        FloorplanEditor.clear();
        
        // 创建默认房间
        ThreeScene.createDefaultRoom();
        FloorplanEditor.createDefaultRoom();
        
        // 更新报价单
        ThreeScene.updateQuote();
    },
    
    showSaveProjectModal: function() {
        document.getElementById('project-modal-title').textContent = '保存项目';
        document.getElementById('project-form-wrapper').classList.remove('hidden');
        document.getElementById('project-list-wrapper').classList.add('hidden');
        
        // 如果是已有项目，填充表单
        if (this.currentProjectId) {
            // 这里可以从localStorage加载项目信息
        } else {
            document.getElementById('project-name').value = '';
            document.getElementById('project-description').value = '';
        }
        
        document.getElementById('project-modal').classList.add('active');
    },
    
    async showLoadProjectModal() {
        document.getElementById('project-modal-title').textContent = '加载项目';
        document.getElementById('project-form-wrapper').classList.add('hidden');
        document.getElementById('project-list-wrapper').classList.remove('hidden');
        
        try {
            const result = await MockAPI.projects.list();
            const projects = result.data || [];
            
            const projectList = document.getElementById('project-list');
            
            if (projects.length === 0) {
                projectList.innerHTML = `
                    <div class="empty-state">
                        <p>暂无保存的项目</p>
                    </div>
                `;
            } else {
                projectList.innerHTML = projects.map(project => `
                    <div class="project-item" data-id="${project.id}">
                        <div class="project-item-info">
                            <h5>${project.name}</h5>
                            <p>${project.description || '无描述'}</p>
                            <p style="font-size: 12px; color: #999;">
                                最后修改: ${new Date(project.updatedAt).toLocaleString()}
                            </p>
                        </div>
                        <div class="project-item-actions">
                            <button class="btn btn-small" data-action="load">加载</button>
                            <button class="btn btn-small btn-danger" data-action="delete">删除</button>
                        </div>
                    </div>
                `).join('');
                
                // 绑定项目项事件
                projectList.querySelectorAll('.project-item').forEach(item => {
                    const projectId = item.dataset.id;
                    
                    // 加载按钮
                    item.querySelector('[data-action="load"]').addEventListener('click', async (e) => {
                        e.stopPropagation();
                        await this.loadProject(projectId);
                    });
                    
                    // 删除按钮
                    item.querySelector('[data-action="delete"]').addEventListener('click', async (e) => {
                        e.stopPropagation();
                        if (confirm('确定要删除此项目吗？此操作不可撤销。')) {
                            await MockAPI.projects.delete(projectId);
                            this.showLoadProjectModal(); // 刷新列表
                        }
                    });
                });
            }
        } catch (error) {
            console.error('加载项目列表失败:', error);
            document.getElementById('project-list').innerHTML = `
                <div class="empty-state">
                    <p>加载项目列表失败</p>
                </div>
            `;
        }
        
        document.getElementById('project-modal').classList.add('active');
    },
    
    hideProjectModal: function() {
        document.getElementById('project-modal').classList.remove('active');
    },
    
    loadProject: async function(projectId) {
        // 检查当前是否有未保存的更改
        const hasUnsavedChanges = this.checkForUnsavedChanges();
        
        let confirmLoad = true;
        if (hasUnsavedChanges) {
            confirmLoad = confirm('当前项目有未保存的更改，加载新项目将覆盖这些更改。\n\n确定要继续吗？');
        } else {
            confirmLoad = confirm('加载新项目将覆盖当前场景。\n\n确定要继续吗？');
        }
        
        if (!confirmLoad) {
            return;
        }
        
        try {
            const result = await MockAPI.projects.get(projectId);
            
            if (result.success && result.data) {
                this.currentProjectId = result.data.id;
                
                // 加载场景状态
                if (result.data.sceneState) {
                    ThreeScene.loadSceneState(result.data.sceneState);
                }
                
                this.hideProjectModal();
                alert('项目加载成功！');
            }
        } catch (error) {
            alert('加载项目失败: ' + (error.message || '未知错误'));
        }
    },
    
    checkForUnsavedChanges: function() {
        // 检查是否有家具
        if (ThreeScene.furnitureItems && ThreeScene.furnitureItems.length > 0) {
            return true;
        }
        
        // 检查当前项目是否已保存
        if (this.currentProjectId) {
            // 这里可以更复杂地检查是否有更改
            // 简单处理：如果有当前项目ID，认为可能有未保存更改
            return false;
        }
        
        return false;
    },
    
    clearUploadForm: function() {
        document.getElementById('model-name').value = '';
        document.getElementById('model-category').value = 'living';
        document.getElementById('model-price').value = '';
        document.getElementById('model-file').value = '';
    },
    
    onFloorplanChange: function(floorplanData) {
        // 户型图变化时，同步更新3D场景
        console.log('户型图已更新:', floorplanData);
        
        // 调用 ThreeScene 生成 3D 墙体
        if (ThreeScene && ThreeScene.loadFloorplanData) {
            ThreeScene.loadFloorplanData(floorplanData);
        }
    },

    /**
     * 显示分享场景加载成功的提示
     */
    showSharedSceneNotice: function() {
        const notice = document.createElement('div');
        notice.className = 'shared-scene-notice';
        notice.innerHTML = `
            <div class="notice-content">
                <p>🎉 您正在查看分享的3D设计</p>
                <button class="btn btn-small btn-primary" id="close-notice">知道了</button>
            </div>
        `;
        document.body.appendChild(notice);

        setTimeout(() => {
            notice.classList.add('show');
        }, 100);

        document.getElementById('close-notice').addEventListener('click', () => {
            notice.classList.remove('show');
            setTimeout(() => {
                notice.remove();
            }, 300);
        });

        setTimeout(() => {
            if (notice.parentNode) {
                notice.classList.remove('show');
                setTimeout(() => {
                    if (notice.parentNode) {
                        notice.remove();
                    }
                }, 300);
            }
        }, 8000);
    }
};

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});
