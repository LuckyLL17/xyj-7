/**
 * 认证模块
 * 处理用户登录、注册、登出等认证相关功能
 * 使用sessionStorage存储当前用户信息
 */

const AuthManager = {
    currentUser: null,
    
    init: function() {
        // 从sessionStorage恢复用户信息
        const userData = sessionStorage.getItem('currentUser');
        if (userData) {
            this.currentUser = JSON.parse(userData);
        }
    },
    
    login: function(username, password) {
        return new Promise((resolve, reject) => {
            // 从localStorage获取已注册用户
            const registeredUsers = JSON.parse(localStorage.getItem('registeredUsers') || '[]');
            
            // 查找匹配的用户
            const user = registeredUsers.find(u => 
                u.username === username && u.password === password
            );
            
            if (user) {
                // 登录成功
                const userData = {
                    id: user.id,
                    username: user.username,
                    email: user.email,
                    token: 'mock-token-' + Date.now()
                };
                
                // 保存到sessionStorage
                sessionStorage.setItem('currentUser', JSON.stringify(userData));
                this.currentUser = userData;
                
                resolve({
                    success: true,
                    data: userData
                });
            } else {
                // 登录失败
                reject({
                    success: false,
                    message: '用户名或密码错误'
                });
            }
        });
    },
    
    register: function(username, email, password) {
        return new Promise((resolve, reject) => {
            // 从localStorage获取已注册用户
            let registeredUsers = JSON.parse(localStorage.getItem('registeredUsers') || '[]');
            
            // 检查用户名是否已存在
            const existingUsername = registeredUsers.find(u => u.username === username);
            if (existingUsername) {
                reject({
                    success: false,
                    message: '用户名已存在'
                });
                return;
            }
            
            // 检查邮箱是否已存在
            const existingEmail = registeredUsers.find(u => u.email === email);
            if (existingEmail) {
                reject({
                    success: false,
                    message: '邮箱已被注册'
                });
                return;
            }
            
            // 创建新用户
            const newUser = {
                id: 'user-' + Date.now(),
                username: username,
                email: email,
                password: password,
                createdAt: new Date().toISOString()
            };
            
            // 保存到localStorage
            registeredUsers.push(newUser);
            localStorage.setItem('registeredUsers', JSON.stringify(registeredUsers));
            
            // 自动登录
            const userData = {
                id: newUser.id,
                username: newUser.username,
                email: newUser.email,
                token: 'mock-token-' + Date.now()
            };
            
            sessionStorage.setItem('currentUser', JSON.stringify(userData));
            this.currentUser = userData;
            
            resolve({
                success: true,
                data: userData
            });
        });
    },
    
    logout: function() {
        return new Promise((resolve) => {
            // 清除sessionStorage中的用户信息
            sessionStorage.removeItem('currentUser');
            this.currentUser = null;
            
            resolve({
                success: true
            });
        });
    },
    
    getCurrentUser: function() {
        return this.currentUser;
    },
    
    isLoggedIn: function() {
        return this.currentUser !== null;
    },
    
    checkAuth: function() {
        // 检查用户是否已登录
        if (this.isLoggedIn()) {
            return {
                success: true,
                data: this.currentUser
            };
        }
        
        // 尝试从sessionStorage恢复
        const userData = sessionStorage.getItem('currentUser');
        if (userData) {
            this.currentUser = JSON.parse(userData);
            return {
                success: true,
                data: this.currentUser
            };
        }
        
        return {
            success: false,
            data: null
        };
    }
};

// 初始化AuthManager
AuthManager.init();

// 导出AuthManager供其他模块使用
window.AuthManager = AuthManager;
