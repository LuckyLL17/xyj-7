/**
 * 本地存储管理模块
 * 封装localStorage和sessionStorage的操作
 */

const StorageManager = {
    localStorage: {
        set: function(key, value) {
            try {
                const serialized = JSON.stringify(value);
                localStorage.setItem(key, serialized);
                return { success: true };
            } catch (error) {
                console.error('localStorage set error:', error);
                return { success: false, error: error };
            }
        },
        
        get: function(key, defaultValue = null) {
            try {
                const serialized = localStorage.getItem(key);
                if (serialized === null) {
                    return { success: true, data: defaultValue };
                }
                const value = JSON.parse(serialized);
                return { success: true, data: value };
            } catch (error) {
                console.error('localStorage get error:', error);
                return { success: false, data: defaultValue, error: error };
            }
        },
        
        remove: function(key) {
            try {
                localStorage.removeItem(key);
                return { success: true };
            } catch (error) {
                console.error('localStorage remove error:', error);
                return { success: false, error: error };
            }
        },
        
        clear: function() {
            try {
                localStorage.clear();
                return { success: true };
            } catch (error) {
                console.error('localStorage clear error:', error);
                return { success: false, error: error };
            }
        }
    },
    
    sessionStorage: {
        set: function(key, value) {
            try {
                const serialized = JSON.stringify(value);
                sessionStorage.setItem(key, serialized);
                return { success: true };
            } catch (error) {
                console.error('sessionStorage set error:', error);
                return { success: false, error: error };
            }
        },
        
        get: function(key, defaultValue = null) {
            try {
                const serialized = sessionStorage.getItem(key);
                if (serialized === null) {
                    return { success: true, data: defaultValue };
                }
                const value = JSON.parse(serialized);
                return { success: true, data: value };
            } catch (error) {
                console.error('sessionStorage get error:', error);
                return { success: false, data: defaultValue, error: error };
            }
        },
        
        remove: function(key) {
            try {
                sessionStorage.removeItem(key);
                return { success: true };
            } catch (error) {
                console.error('sessionStorage remove error:', error);
                return { success: false, error: error };
            }
        },
        
        clear: function() {
            try {
                sessionStorage.clear();
                return { success: true };
            } catch (error) {
                console.error('sessionStorage clear error:', error);
                return { success: false, error: error };
            }
        }
    },
    
    cache: {
        _prefix: 'cache_',
        _defaultTTL: 3600000,
        
        set: function(key, value, ttl = null) {
            const cacheData = {
                value: value,
                timestamp: Date.now(),
                ttl: ttl || this._defaultTTL
            };
            return this.localStorage.set(this._prefix + key, cacheData);
        },
        
        get: function(key) {
            const result = this.localStorage.get(this._prefix + key);
            if (!result.success || !result.data) {
                return { success: true, data: null, expired: false };
            }
            
            const cacheData = result.data;
            const now = Date.now();
            
            if (now - cacheData.timestamp > cacheData.ttl) {
                this.localStorage.remove(this._prefix + key);
                return { success: true, data: null, expired: true };
            }
            
            return { success: true, data: cacheData.value, expired: false };
        },
        
        remove: function(key) {
            return this.localStorage.remove(this._prefix + key);
        },
        
        clear: function() {
            const keys = Object.keys(localStorage);
            keys.forEach(key => {
                if (key.startsWith(this._prefix)) {
                    localStorage.removeItem(key);
                }
            });
            return { success: true };
        }
    },
    
    projects: {
        _prefix: 'projects_',
        
        save: function(project) {
            const currentUser = JSON.parse(sessionStorage.getItem('currentUser') || '{}');
            const userId = currentUser.id || 'guest';
            const key = this._prefix + userId;
            
            const result = this.localStorage.get(key, []);
            const projects = result.data || [];
            
            if (project.id) {
                const index = projects.findIndex(p => p.id === project.id);
                if (index !== -1) {
                    projects[index] = {
                        ...project,
                        updatedAt: new Date().toISOString()
                    };
                } else {
                    project.createdAt = new Date().toISOString();
                    project.updatedAt = project.createdAt;
                    projects.push(project);
                }
            } else {
                project.id = 'project-' + Date.now();
                project.createdAt = new Date().toISOString();
                project.updatedAt = project.createdAt;
                projects.push(project);
            }
            
            return this.localStorage.set(key, projects);
        },
        
        list: function() {
            const currentUser = JSON.parse(sessionStorage.getItem('currentUser') || '{}');
            const userId = currentUser.id || 'guest';
            const key = this._prefix + userId;
            
            const result = this.localStorage.get(key, []);
            const projects = result.data || [];
            
            projects.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
            return { success: true, data: projects };
        },
        
        get: function(projectId) {
            const projects = this.list().data || [];
            const project = projects.find(p => p.id === projectId);
            
            if (project) {
                return { success: true, data: project };
            } else {
                return { success: false, data: null, error: '项目不存在' };
            }
        },
        
        delete: function(projectId) {
            const currentUser = JSON.parse(sessionStorage.getItem('currentUser') || '{}');
            const userId = currentUser.id || 'guest';
            const key = this._prefix + userId;
            
            const result = this.localStorage.get(key, []);
            let projects = result.data || [];
            
            projects = projects.filter(p => p.id !== projectId);
            
            return this.localStorage.set(key, projects);
        }
    },
    
    customModels: {
        _prefix: 'customModels_',
        
        save: function(model) {
            const currentUser = JSON.parse(sessionStorage.getItem('currentUser') || '{}');
            const userId = currentUser.id || 'guest';
            const key = this._prefix + userId;
            
            const result = this.localStorage.get(key, []);
            const models = result.data || [];
            
            model.id = 'custom-' + Date.now();
            model.createdAt = new Date().toISOString();
            model.isCustom = true;
            
            models.push(model);
            
            return this.localStorage.set(key, models);
        },
        
        list: function() {
            const currentUser = JSON.parse(sessionStorage.getItem('currentUser') || '{}');
            const userId = currentUser.id || 'guest';
            const key = this._prefix + userId;
            
            const result = this.localStorage.get(key, []);
            return { success: true, data: result.data || [] };
        },
        
        delete: function(modelId) {
            const currentUser = JSON.parse(sessionStorage.getItem('currentUser') || '{}');
            const userId = currentUser.id || 'guest';
            const key = this._prefix + userId;
            
            const result = this.localStorage.get(key, []);
            let models = result.data || [];
            
            models = models.filter(m => m.id !== modelId);
            
            return this.localStorage.set(key, models);
        }
    },
    
    currentUser: {
        set: function(userData) {
            return this.sessionStorage.set('currentUser', userData);
        },
        
        get: function() {
            return this.sessionStorage.get('currentUser');
        },
        
        remove: function() {
            return this.sessionStorage.remove('currentUser');
        }
    },
    
    sceneState: {
        _key: 'sceneState',
        
        save: function(state) {
            return this.localStorage.set(this._key, {
                data: state,
                timestamp: Date.now()
            });
        },
        
        get: function() {
            const result = this.localStorage.get(this._key);
            if (result.success && result.data) {
                return { success: true, data: result.data.data };
            }
            return { success: false, data: null };
        },
        
        remove: function() {
            return this.localStorage.remove(this._key);
        }
    }
};

// 导出StorageManager供其他模块使用
window.StorageManager = StorageManager;
