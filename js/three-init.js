/**
 * Three.js 模块初始化
 * 将 ES 模块挂载到 THREE 全局对象
 */

// 全局状态
window.THREE_MODULES_LOADED = false;
window.THREE_MODULES_ERROR = null;

// 使用动态导入加载模块
(async function() {
    // 等待 THREE 加载完成
    if (typeof THREE === 'undefined') {
        console.error('THREE is not loaded');
        window.THREE_MODULES_ERROR = 'THREE is not loaded';
        return;
    }

    try {
        // 从 node_modules 加载 OrbitControls
        const orbitControlsModule = await import('../node_modules/three/examples/jsm/controls/OrbitControls.js');
        THREE.OrbitControls = orbitControlsModule.OrbitControls;
        console.log('OrbitControls loaded');
    } catch (e) {
        console.warn('Failed to load OrbitControls from node_modules:', e);
        // 尝试备用路径
        try {
            const orbitControlsModule = await import('./node_modules/three/examples/jsm/controls/OrbitControls.js');
            THREE.OrbitControls = orbitControlsModule.OrbitControls;
            console.log('OrbitControls loaded from alternate path');
        } catch (e2) {
            console.warn('Failed to load OrbitControls from alternate path:', e2);
        }
    }

    try {
        // 从 node_modules 加载 GLTFLoader
        const gltfLoaderModule = await import('../node_modules/three/examples/jsm/loaders/GLTFLoader.js');
        THREE.GLTFLoader = gltfLoaderModule.GLTFLoader;
        console.log('GLTFLoader loaded');
    } catch (e) {
        console.warn('Failed to load GLTFLoader from node_modules:', e);
        try {
            const gltfLoaderModule = await import('./node_modules/three/examples/jsm/loaders/GLTFLoader.js');
            THREE.GLTFLoader = gltfLoaderModule.GLTFLoader;
            console.log('GLTFLoader loaded from alternate path');
        } catch (e2) {
            console.warn('Failed to load GLTFLoader from alternate path:', e2);
        }
    }

    try {
        // 从 node_modules 加载 DRACOLoader
        const dracoLoaderModule = await import('../node_modules/three/examples/jsm/loaders/DRACOLoader.js');
        THREE.DRACOLoader = dracoLoaderModule.DRACOLoader;
        console.log('DRACOLoader loaded');
    } catch (e) {
        console.warn('Failed to load DRACOLoader from node_modules:', e);
        try {
            const dracoLoaderModule = await import('./node_modules/three/examples/jsm/loaders/DRACOLoader.js');
            THREE.DRACOLoader = dracoLoaderModule.DRACOLoader;
            console.log('DRACOLoader loaded from alternate path');
        } catch (e2) {
            console.warn('Failed to load DRACOLoader from alternate path:', e2);
        }
    }

    // 标记模块已加载
    window.THREE_MODULES_LOADED = true;

    // 触发自定义事件，表示模块已加载完成
    const event = new CustomEvent('threeModulesLoaded');
    document.dispatchEvent(event);
    console.log('Three.js modules initialization complete');
})();

// 提供一个等待函数
window.waitForThreeModules = function(timeout = 10000) {
    return new Promise((resolve, reject) => {
        if (window.THREE_MODULES_LOADED) {
            resolve(true);
            return;
        }

        if (window.THREE_MODULES_ERROR) {
            reject(new Error(window.THREE_MODULES_ERROR));
            return;
        }

        const startTime = Date.now();
        
        const checkInterval = setInterval(() => {
            if (window.THREE_MODULES_LOADED) {
                clearInterval(checkInterval);
                resolve(true);
            } else if (window.THREE_MODULES_ERROR) {
                clearInterval(checkInterval);
                reject(new Error(window.THREE_MODULES_ERROR));
            } else if (Date.now() - startTime > timeout) {
                clearInterval(checkInterval);
                reject(new Error('Timeout waiting for Three.js modules'));
            }
        }, 100);

        // 同时监听事件
        document.addEventListener('threeModulesLoaded', () => {
            clearInterval(checkInterval);
            resolve(true);
        }, { once: true });
    });
};
