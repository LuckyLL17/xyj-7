/**
 * 分享管理模块
 * 负责将当前3D空间设计生成为可分享链接、二维码，
 * 以及从链接参数中恢复场景预览
 *
 * 核心流程：
 * 1. 获取当前场景状态（家具 + 户型图）
 * 2. 将场景状态序列化 → 压缩 → Base64 编码
 * 3. 编码数据附加到 URL 查询参数（share=xxx）
 * 4. 使用 qrcode-generator 生成二维码图片
 * 5. 预览模式：页面加载时检测 URL 参数，自动还原场景
 */

const ShareManager = {

    /** 分享链接中使用的查询参数键名 */
    SHARE_PARAM_KEY: 'share',

    /** 场景数据存储前缀，用于 localStorage 缓存 */
    STORAGE_PREFIX: 'shared_scene_',

    /** 二维码单元格尺寸（像素） */
    QR_CELL_SIZE: 4,

    /** 二维码边距（单元格数） */
    QR_MARGIN: 4,

    /**
     * 生成分享链接
     * 将当前场景状态编码后附加到当前页面 URL 上
     *
     * @returns {string} 分享链接
     */
    generateShareLink: function () {
        // 获取当前场景的完整状态
        const sceneState = ThreeScene.getSceneState();

        // 序列化为 JSON 字符串
        const jsonString = JSON.stringify(sceneState);

        // 压缩并编码为 URL 安全字符串
        const encodedData = this.encodeSceneData(jsonString);

        // 生成唯一 ID，同时将完整数据存入 localStorage 缓存
        const shareId = this.generateShareId();
        this.cacheSharedScene(shareId, jsonString);

        // 构建分享 URL（优先使用 ID 引用，fallback 为内联数据）
        const baseUrl = window.location.href.split('?')[0].split('#')[0];
        const shareUrl = baseUrl + '?' + this.SHARE_PARAM_KEY + '=' + shareId;

        return shareUrl;
    },

    /**
     * 生成二维码
     * 根据分享链接内容生成二维码的 Data URL
     *
     * @param {string} shareLink - 分享链接
     * @returns {string} 二维码图片的 Data URL（PNG 格式）
     */
    generateQrCode: function (shareLink) {
        // 使用 qrcode-generator 库创建二维码
        // typeNumber = 0 表示自动选择最佳版本
        const qr = qrcode(0, 'M');
        qr.addData(shareLink);
        qr.make();

        // 生成 Data URL 格式的二维码图片
        const dataUrl = qr.createDataURL(this.QR_CELL_SIZE, this.QR_MARGIN);
        return dataUrl;
    },

    /**
     * 将场景数据编码为 URL 安全的 Base64 字符串
     * 使用 LZString 风格的简易压缩（URI 编码 + Base64）
     *
     * @param {string} jsonString - JSON 字符串
     * @returns {string} 编码后的字符串
     */
    encodeSceneData: function (jsonString) {
        try {
            // 使用 encodeURIComponent 处理 Unicode 字符
            const encoded = encodeURIComponent(jsonString);
            // 转换为 Base64
            const base64 = btoa(encoded);
            // 替换 Base64 中 URL 不安全的字符
            return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
        } catch (error) {
            console.error('编码场景数据失败:', error);
            return '';
        }
    },

    /**
     * 解码 URL 安全的 Base64 字符串还原为 JSON 字符串
     *
     * @param {string} encodedData - 编码后的字符串
     * @returns {string} JSON 字符串
     */
    decodeSceneData: function (encodedData) {
        try {
            // 还原 Base64 中的 URL 安全字符
            let base64 = encodedData.replace(/-/g, '+').replace(/_/g, '/');
            // 补齐 Base64 填充字符
            const padding = base64.length % 4;
            if (padding) {
                base64 += '='.repeat(4 - padding);
            }
            // Base64 解码
            const decoded = atob(base64);
            // URI 解码
            return decodeURIComponent(decoded);
        } catch (error) {
            console.error('解码场景数据失败:', error);
            return null;
        }
    },

    /**
     * 生成唯一的分享 ID
     * 格式：时间戳 + 随机字符
     *
     * @returns {string} 分享 ID
     */
    generateShareId: function () {
        const timestamp = Date.now().toString(36);
        const randomPart = Math.random().toString(36).substring(2, 8);
        return 's_' + timestamp + '_' + randomPart;
    },

    /**
     * 将分享的场景数据缓存到 localStorage
     * 用于后续通过 ID 快速加载
     *
     * @param {string} shareId - 分享 ID
     * @param {string} jsonString - 场景 JSON 字符串
     */
    cacheSharedScene: function (shareId, jsonString) {
        try {
            const cacheKey = this.STORAGE_PREFIX + shareId;
            const cacheData = {
                data: jsonString,
                createdAt: new Date().toISOString()
            };
            localStorage.setItem(cacheKey, JSON.stringify(cacheData));
        } catch (error) {
            console.error('缓存分享场景失败:', error);
        }
    },

    /**
     * 从缓存中加载分享的场景数据
     *
     * @param {string} shareId - 分享 ID
     * @returns {object|null} 场景状态对象，失败返回 null
     */
    loadCachedScene: function (shareId) {
        try {
            const cacheKey = this.STORAGE_PREFIX + shareId;
            const cached = localStorage.getItem(cacheKey);
            if (!cached) {
                return null;
            }
            const cacheData = JSON.parse(cached);
            if (cacheData && cacheData.data) {
                return JSON.parse(cacheData.data);
            }
            return null;
        } catch (error) {
            console.error('加载缓存场景失败:', error);
            return null;
        }
    },

    /**
     * 检查当前 URL 是否包含分享参数
     * 如果存在，进入预览模式并还原场景
     *
     * @returns {object|null} 如果存在分享参数，返回场景状态；否则返回 null
     */
    checkShareParam: function () {
        const urlParams = new URLSearchParams(window.location.search);
        const shareValue = urlParams.get(this.SHARE_PARAM_KEY);

        if (!shareValue) {
            return null;
        }

        // 先尝试作为分享 ID 从 localStorage 缓存加载
        let sceneState = this.loadCachedScene(shareValue);

        // 如果缓存中没有，尝试直接解码内联数据
        if (!sceneState) {
            const jsonString = this.decodeSceneData(shareValue);
            if (jsonString) {
                try {
                    sceneState = JSON.parse(jsonString);
                } catch (e) {
                    console.error('解析内联场景数据失败:', e);
                }
            }
        }

        return sceneState;
    },

    /**
     * 进入预览模式
     * 隐藏登录界面，直接加载场景，并显示预览横幅
     *
     * @param {object} sceneState - 场景状态数据
     */
    enterPreviewMode: function (sceneState) {
        // 隐藏登录和注册模态框
        document.getElementById('login-modal').classList.remove('active');
        document.getElementById('register-modal').classList.remove('active');

        // 显示主应用区域
        document.getElementById('main-app').classList.remove('hidden');

        // 显示预览横幅
        this.showPreviewBanner();

        // 初始化户型图编辑器
        if (typeof FloorplanEditor !== 'undefined') {
            FloorplanEditor.init();
        }

        // 初始化家具库（预览模式不需要交互）
        if (typeof FurnitureLibrary !== 'undefined') {
            FurnitureLibrary.init();
        }

        // 等待 Three.js 模块加载后初始化场景
        if (typeof window.waitForThreeModules === 'function') {
            window.waitForThreeModules(5000).then(() => {
                this.loadPreviewScene(sceneState);
            }).catch(() => {
                this.loadPreviewScene(sceneState);
            });
        } else {
            setTimeout(() => {
                this.loadPreviewScene(sceneState);
            }, 500);
        }
    },

    /**
     * 加载预览场景数据
     *
     * @param {object} sceneState - 场景状态数据
     */
    loadPreviewScene: function (sceneState) {
        if (!sceneState) return;

        // 初始化 Three.js 场景
        if (typeof ThreeScene !== 'undefined') {
            ThreeScene.init();
            ThreeScene.loadSceneState(sceneState);
        }
    },

    /**
     * 显示预览横幅
     * 横幅提示用户当前处于预览模式，可进入编辑模式
     */
    showPreviewBanner: function () {
        // 检查是否已存在预览横幅
        if (document.getElementById('preview-banner')) return;

        const banner = document.createElement('div');
        banner.id = 'preview-banner';
        banner.innerHTML = '<div class="preview-banner-content">' +
            '<span class="preview-banner-icon">👁️</span>' +
            '<span class="preview-banner-text">预览模式 — 您正在查看分享的3D空间设计</span>' +
            '<button id="enter-edit-mode" class="btn btn-primary btn-small">进入编辑</button>' +
            '<button id="close-preview-banner" class="btn btn-secondary btn-small">关闭提示</button>' +
            '</div>';

        document.body.appendChild(banner);

        // 绑定"进入编辑"按钮事件
        document.getElementById('enter-edit-mode').addEventListener('click', () => {
            // 移除 URL 中的分享参数，刷新页面进入正常模式
            const cleanUrl = window.location.href.split('?')[0].split('#')[0];
            window.location.href = cleanUrl;
        });

        // 绑定"关闭提示"按钮事件
        document.getElementById('close-preview-banner').addEventListener('click', () => {
            banner.style.display = 'none';
        });
    },

    /**
     * 显示分享模态框
     * 生成分享链接和二维码，展示在模态框中
     */
    showShareModal: function () {
        // 生成分享链接
        const shareLink = this.generateShareLink();

        // 更新模态框中的链接
        const linkInput = document.getElementById('share-link-input');
        if (linkInput) {
            linkInput.value = shareLink;
        }

        // 生成二维码
        const qrCodeImg = document.getElementById('share-qrcode-img');
        if (qrCodeImg) {
            try {
                const qrDataUrl = this.generateQrCode(shareLink);
                qrCodeImg.src = qrDataUrl;
                qrCodeImg.style.display = 'block';
            } catch (error) {
                console.error('生成二维码失败:', error);
                qrCodeImg.style.display = 'none';
            }
        }

        // 显示模态框
        const modal = document.getElementById('share-modal');
        if (modal) {
            modal.classList.add('active');
        }
    },

    /**
     * 隐藏分享模态框
     */
    hideShareModal: function () {
        const modal = document.getElementById('share-modal');
        if (modal) {
            modal.classList.remove('active');
        }
    },

    /**
     * 复制分享链接到剪贴板
     *
     * @returns {boolean} 是否复制成功
     */
    copyShareLink: function () {
        const linkInput = document.getElementById('share-link-input');
        if (!linkInput) return false;

        try {
            // 优先使用现代 Clipboard API
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(linkInput.value).then(() => {
                    this.showCopySuccess();
                }).catch(() => {
                    this.fallbackCopy(linkInput);
                });
            } else {
                this.fallbackCopy(linkInput);
            }
            return true;
        } catch (error) {
            console.error('复制链接失败:', error);
            return false;
        }
    },

    /**
     * 兼容旧浏览器的复制方案
     * 使用选中 + execCommand 方式
     *
     * @param {HTMLInputElement} inputElement - 包含链接的输入框
     */
    fallbackCopy: function (inputElement) {
        inputElement.select();
        inputElement.setSelectionRange(0, 99999);
        try {
            document.execCommand('copy');
            this.showCopySuccess();
        } catch (error) {
            console.error('兼容复制失败:', error);
        }
    },

    /**
     * 显示复制成功提示
     */
    showCopySuccess: function () {
        const copyBtn = document.getElementById('copy-share-link');
        if (copyBtn) {
            const originalText = copyBtn.textContent;
            copyBtn.textContent = '已复制 ✓';
            copyBtn.classList.add('btn-success');
            setTimeout(() => {
                copyBtn.textContent = originalText;
                copyBtn.classList.remove('btn-success');
            }, 2000);
        }
    },

    /**
     * 下载二维码图片
     */
    downloadQrCode: function () {
        const qrCodeImg = document.getElementById('share-qrcode-img');
        if (!qrCodeImg || !qrCodeImg.src) return;

        const link = document.createElement('a');
        link.download = '3d-design-share-' + Date.now() + '.png';
        link.href = qrCodeImg.src;
        link.click();
    },

    /**
     * 初始化分享模块
     * 绑定所有 UI 事件
     */
    init: function () {
        // 绑定"分享"按钮
        const shareBtn = document.getElementById('share-project');
        if (shareBtn) {
            shareBtn.addEventListener('click', () => {
                this.showShareModal();
            });
        }

        // 绑定模态框"关闭"按钮
        const closeBtn = document.getElementById('close-share-modal');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                this.hideShareModal();
            });
        }

        // 绑定"复制链接"按钮
        const copyBtn = document.getElementById('copy-share-link');
        if (copyBtn) {
            copyBtn.addEventListener('click', () => {
                this.copyShareLink();
            });
        }

        // 绑定"下载二维码"按钮
        const downloadQrBtn = document.getElementById('download-qrcode');
        if (downloadQrBtn) {
            downloadQrBtn.addEventListener('click', () => {
                this.downloadQrCode();
            });
        }

        // 点击模态框背景关闭
        const modal = document.getElementById('share-modal');
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.hideShareModal();
                }
            });
        }

        // 分享链接输入框点击全选
        const linkInput = document.getElementById('share-link-input');
        if (linkInput) {
            linkInput.addEventListener('click', () => {
                linkInput.select();
            });
        }
    }
};

// 导出 ShareManager 供其他模块使用
window.ShareManager = ShareManager;
