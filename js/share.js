/**
 * 分享功能模块
 * 支持将当前3D设计空间导出为可分享的链接与二维码，点击链接即可在新页面中预览设计效果
 *
 * 实现原理：
 * 1. 调用 ThreeScene.getSceneState() 获取当前场景的完整状态（墙体、家具、相机视角等）
 * 2. 将状态数据通过 JSON 序列化并进行 Base64 + URL 编码，作为 URL 的 hash 参数
 * 3. 生成预览页面链接，同时生成对应的二维码图片
 * 4. 访问者打开链接时，share.js 从 URL hash 中解析数据并自动加载 3D 场景
 *
 * 注意：
 *  - URL hash 可以承载大量数据，且不会触发服务器请求，适合纯前端分享场景
 *  - Base64 编码后会增加约 33% 的数据体积，若场景过大建议使用后端存储方案
 *  - 预览页面默认启用 OrbitControls 相机控制，并提供简单的重置视角按钮
 */

const ShareManager = {
    /** 当前模块是否已初始化 */
    isReady: false,

    /** 模态框 DOM 引用 */
    shareModal: null,

    /** 分享链接输入框 */
    shareLinkInput: null,

    /** 二维码容器 */
    qrCodeContainer: null,

    /** 场景缩略图容器 */
    sceneThumbContainer: null,

    /** 复制状态提示文本 */
    copyStatusText: null,

    /** 场景状态缓存（预览页面使用） */
    previewSceneState: null,

    /** 预览页面标识，避免多次注入脚本 */
    isPreviewMode: false,

    /** 初始化分享模块，注入模态框结构并绑定事件 */
    init: function () {
        if (this.isReady) return;

        // 标记是否为预览模式（URL 中包含 preview=1 参数）
        this.isPreviewMode = this.isPreviewPage();

        // 注入分享模态框 HTML 结构
        this.injectShareModal();

        // 获取 DOM 引用
        this.shareModal = document.getElementById('share-modal');
        this.shareLinkInput = document.getElementById('share-link-input');
        this.qrCodeContainer = document.getElementById('qr-code-container');
        this.sceneThumbContainer = document.getElementById('scene-thumb');
        this.copyStatusText = document.getElementById('share-copy-status');

        // 绑定分享模态框内部事件
        this.bindShareModalEvents();

        // 若为预览模式，启动预览逻辑
        if (this.isPreviewMode) {
            this.initPreviewMode();
        }

        this.isReady = true;
        console.log('ShareManager initialized, preview mode:', this.isPreviewMode);
    },

    /** 判断当前页面是否为分享预览页面 */
    isPreviewPage: function () {
        const params = new URLSearchParams(window.location.search);
        return params.get('preview') === '1';
    },

    /** 注入分享模态框结构，仅在非预览模式下显示 */
    injectShareModal: function () {
        if (document.getElementById('share-modal')) return;

        const modalHtml = `
            <div id="share-modal" class="modal">
                <div class="modal-content share-modal-content">
                    <div class="share-modal-header">
                        <h3>分享3D设计空间</h3>
                        <button type="button" class="share-close-btn" id="share-close-btn" title="关闭">&times;</button>
                    </div>
                    <div class="share-modal-body">
                        <p class="share-tip">生成的链接和二维码包含当前场景状态，访问者可在新页面中预览您的设计。</p>
                        <div class="share-form-group">
                            <label>分享链接</label>
                            <div class="share-link-row">
                                <input type="text" id="share-link-input" readonly placeholder="点击下方按钮生成链接">
                                <button type="button" class="btn btn-primary" id="share-generate-btn">生成链接</button>
                                <button type="button" class="btn btn-secondary" id="share-copy-btn" disabled>复制链接</button>
                            </div>
                            <div class="share-copy-status" id="share-copy-status"></div>
                        </div>
                        <div class="share-qr-row">
                            <div class="share-qr-box">
                                <div class="share-qr-header">场景二维码</div>
                                <div id="qr-code-container" class="share-qr-container">
                                    <span class="share-placeholder">生成链接后显示二维码</span>
                                </div>
                                <button type="button" class="btn btn-small" id="share-download-qr" disabled>下载二维码</button>
                            </div>
                            <div class="share-thumb-box">
                                <div class="share-thumb-header">场景预览</div>
                                <div id="scene-thumb" class="share-thumb-container">
                                    <span class="share-placeholder">生成链接后显示缩略图</span>
                                </div>
                                <button type="button" class="btn btn-small" id="share-download-image" disabled>下载缩略图</button>
                            </div>
                        </div>
                        <div class="share-extra-actions">
                            <button type="button" class="btn btn-small" id="share-open-new-tab" disabled>在新页面打开预览</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHtml);
    },

    /** 打开分享模态框 */
    openShareModal: function () {
        if (!this.isReady) this.init();
        this.shareModal.classList.add('active');
    },

    /** 关闭分享模态框 */
    closeShareModal: function () {
        if (this.shareModal) {
            this.shareModal.classList.remove('active');
        }
    },

    /** 绑定分享模态框内部交互事件 */
    bindShareModalEvents: function () {
        const self = this;

        // 关闭按钮
        document.getElementById('share-close-btn').addEventListener('click', function () {
            self.closeShareModal();
        });

        // 点击遮罩区域关闭
        this.shareModal.addEventListener('click', function (e) {
            if (e.target === self.shareModal) {
                self.closeShareModal();
            }
        });

        // 生成分享链接
        document.getElementById('share-generate-btn').addEventListener('click', function () {
            self.generateShareLink();
        });

        // 复制链接
        document.getElementById('share-copy-btn').addEventListener('click', function () {
            self.copyShareLink();
        });

        // 下载二维码
        document.getElementById('share-download-qr').addEventListener('click', function () {
            self.downloadQrCode();
        });

        // 下载缩略图
        document.getElementById('share-download-image').addEventListener('click', function () {
            self.downloadSceneThumb();
        });

        // 在新页面打开预览
        document.getElementById('share-open-new-tab').addEventListener('click', function () {
            const link = self.shareLinkInput.value;
            if (link) {
                window.open(link, '_blank');
            }
        });
    },

    /**
     * 从 ThreeScene 获取当前场景状态并生成分享链接
     * 同时生成场景缩略图和二维码
     */
    generateShareLink: function () {
        if (!window.ThreeScene || typeof ThreeScene.getSceneState !== 'function') {
            this.setCopyStatus('无法获取场景状态，请确认 Three.js 场景已初始化', 'error');
            return;
        }

        try {
            // 获取场景状态；若 FloorplanEditor 未初始化，使用空数据作为降级方案
            let sceneState = null;
            try {
                sceneState = ThreeScene.getSceneState();
            } catch (err) {
                console.warn('获取场景状态失败，使用降级数据：', err);
                sceneState = { furniture: [], floorplan: { walls: [], doors: [], windows: [] } };
            }

            // 将状态编码为 URL hash
            const encodedState = this.encodeSceneState(sceneState);
            if (!encodedState) {
                this.setCopyStatus('场景数据编码失败', 'error');
                return;
            }

            // 构造分享链接（添加 preview=1 参数，预览页面据此启用预览模式）
            const baseUrl = window.location.origin + window.location.pathname;
            const shareUrl = baseUrl + '?preview=1#' + encodedState;

            // 更新分享链接输入框
            this.shareLinkInput.value = shareUrl;
            this.shareLinkInput.disabled = false;

            // 启用相关按钮
            document.getElementById('share-copy-btn').disabled = false;
            document.getElementById('share-open-new-tab').disabled = false;

            // 生成场景缩略图
            this.generateSceneThumb();

            // 生成二维码
            this.generateQrCode(shareUrl);

            this.setCopyStatus('链接生成成功，可复制分享或下载二维码', 'success');
            console.log('Share link generated, length:', shareUrl.length);
        } catch (error) {
            console.error('生成分享链接失败：', error);
            this.setCopyStatus('生成链接失败：' + error.message, 'error');
        }
    },

    /**
     * 将场景状态对象序列化为可放入 URL hash 的字符串
     * 使用 JSON 序列化 + Base64 编码 + URL 安全替换，以便通过 URL 进行分享
     *
     * @param {Object} sceneState ThreeScene.getSceneState() 返回的状态对象
     * @returns {string} 编码后的安全字符串
     */
    encodeSceneState: function (sceneState) {
        try {
            // 序列化场景状态
            const json = JSON.stringify(sceneState);

            // 将 UTF-8 字符串转换为 UTF-8 字节数组，再进行 Base64 编码
            // 这样可以正确处理中文等多字节字符
            const bytes = new TextEncoder().encode(json);
            let binary = '';
            bytes.forEach(function (byte) {
                binary += String.fromCharCode(byte);
            });

            // Base64 编码
            let base64 = btoa(binary);

            // 替换为 URL 安全的 Base64 变体（- 替代 +，_ 替代 /，去除 = 填充）
            base64 = base64
                .replace(/\+/g, '-')
                .replace(/\//g, '_')
                .replace(/=+$/, '');

            return base64;
        } catch (error) {
            console.error('编码场景状态失败：', error);
            return null;
        }
    },

    /**
     * 从 URL hash 中解析场景状态
     * 预览模式下使用
     *
     * @returns {Object|null} 解析后的场景状态对象
     */
    decodeSceneStateFromHash: function () {
        const hash = window.location.hash;
        if (!hash || hash.length < 2) return null;

        try {
            // 提取 hash 内容（去掉 # 前缀）
            let base64 = hash.substring(1);

            // 还原标准 Base64（还原 + / =）
            base64 = base64
                .replace(/-/g, '+')
                .replace(/_/g, '/');

            // 补全 Base64 填充（长度必须是 4 的倍数）
            while (base64.length % 4 !== 0) {
                base64 += '=';
            }

            // 解码 Base64
            const binary = atob(base64);

            // 转换为 UTF-8 字节数组并解码为字符串
            const bytes = new Uint8Array(binary.length);
            for (let i = 0; i < binary.length; i++) {
                bytes[i] = binary.charCodeAt(i);
            }
            const json = new TextDecoder().decode(bytes);

            // 解析为 JSON 对象
            return JSON.parse(json);
        } catch (error) {
            console.error('解析场景状态失败：', error);
            return null;
        }
    },

    /** 复制分享链接到剪贴板 */
    copyShareLink: function () {
        const link = this.shareLinkInput.value;
        if (!link) return;

        const self = this;

        // 优先使用现代 Clipboard API
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(link).then(function () {
                self.setCopyStatus('链接已复制到剪贴板', 'success');
            }).catch(function () {
                self.fallbackCopyLink(link);
            });
        } else {
            this.fallbackCopyLink(link);
        }
    },

    /**
     * Clipboard API 不可用时的降级复制方案
     * @param {string} link 要复制的链接
     */
    fallbackCopyLink: function (link) {
        this.shareLinkInput.removeAttribute('disabled');
        this.shareLinkInput.select();
        this.shareLinkInput.setSelectionRange(0, link.length);
        let copied = false;
        try {
            copied = document.execCommand('copy');
        } catch (err) {
            console.warn('execCommand copy 失败', err);
        }
        if (copied) {
            this.setCopyStatus('链接已复制到剪贴板', 'success');
        } else {
            this.setCopyStatus('复制失败，请手动复制', 'error');
        }
    },

    /**
     * 设置复制状态提示信息
     * @param {string} message 提示内容
     * @param {string} type 提示类型：success / error / info
     */
    setCopyStatus: function (message, type) {
        if (!this.copyStatusText) return;
        this.copyStatusText.textContent = message;
        this.copyStatusText.className = 'share-copy-status share-copy-status-' + (type || 'info');
        if (type === 'success') {
            setTimeout(function () {
                const status = document.getElementById('share-copy-status');
                if (status) status.textContent = '';
            }, 3000);
        }
    },

    /** 生成场景缩略图并更新到 DOM */
    generateSceneThumb: function () {
        if (!window.ThreeScene || !ThreeScene.renderer) return;

        try {
            // 将渲染器当前画面导出为 PNG DataURL
            const canvas = ThreeScene.renderer.domElement;
            const dataUrl = canvas.toDataURL('image/png');

            this.sceneThumbContainer.innerHTML =
                '<img src="' + dataUrl + '" alt="场景缩略图" class="share-thumb-img">' +
                '<span class="share-thumb-info">已生成场景截图</span>';

            // 缓存缩略图以便下载使用
            this.sceneThumbContainer.dataset.dataUrl = dataUrl;

            // 启用下载按钮
            document.getElementById('share-download-image').disabled = false;
        } catch (error) {
            console.warn('生成场景缩略图失败：', error);
            this.sceneThumbContainer.innerHTML = '<span class="share-placeholder">缩略图生成失败</span>';
        }
    },

    /** 生成二维码并渲染到二维码容器 */
    generateQrCode: function (shareUrl) {
        const self = this;

        // 加载二维码库（qrcodejs），首次调用时通过 CDN 动态注入
        this.loadQrCodeLibrary().then(function () {
            if (typeof QRCode === 'undefined') {
                self.qrCodeContainer.innerHTML = '<span class="share-placeholder">二维码库加载失败，请检查网络</span>';
                return;
            }

            // 清空现有二维码
            self.qrCodeContainer.innerHTML = '';

            // 创建二维码实例（qrcodejs 自动处理 DOM 渲染）
            new QRCode(self.qrCodeContainer, {
                text: shareUrl,
                width: 200,
                height: 200,
                colorDark: '#2c3e50',
                colorLight: '#ffffff',
                correctLevel: QRCode.CorrectLevel.H
            });

            // 启用下载按钮
            document.getElementById('share-download-qr').disabled = false;
        }).catch(function (error) {
            console.error('二维码库加载失败：', error);
            self.qrCodeContainer.innerHTML = '<span class="share-placeholder">二维码库加载失败</span>';
        });
    },

    /**
     * 动态加载二维码库（qrcodejs），仅需加载一次
     * @returns {Promise<void>} 加载完成后的 Promise
     */
    loadQrCodeLibrary: function () {
        return new Promise(function (resolve, reject) {
            if (typeof QRCode !== 'undefined') {
                resolve();
                return;
            }

            // 查找是否已注入（但可能仍在加载中）
            let scriptTag = document.querySelector('script[data-qr="qrcodejs"]');
            if (!scriptTag) {
                scriptTag = document.createElement('script');
                scriptTag.src = 'https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js';
                scriptTag.async = true;
                scriptTag.setAttribute('data-qr', 'qrcodejs');
                document.head.appendChild(scriptTag);
            }

            scriptTag.onload = function () { resolve(); };
            scriptTag.onerror = function () { reject(new Error('qrcodejs 加载失败')); };
        });
    },

    /** 下载二维码图片 */
    downloadQrCode: function () {
        const qrImg = this.qrCodeContainer.querySelector('img');
        if (!qrImg || !qrImg.src) {
            alert('请先生成二维码');
            return;
        }

        // 创建临时下载链接
        const downloadLink = document.createElement('a');
        downloadLink.href = qrImg.src;
        downloadLink.download = 'share-qrcode-' + Date.now() + '.png';
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);
    },

    /** 下载场景缩略图 */
    downloadSceneThumb: function () {
        const dataUrl = this.sceneThumbContainer.dataset.dataUrl;
        if (!dataUrl) {
            alert('请先生成缩略图');
            return;
        }

        const downloadLink = document.createElement('a');
        downloadLink.href = dataUrl;
        downloadLink.download = 'scene-thumb-' + Date.now() + '.png';
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);
    },

    /**
     * 预览模式初始化：解析 URL hash 并加载 3D 场景
     * 预览页面默认开启 OrbitControls 相机控制
     */
    initPreviewMode: function () {
        const self = this;

        // 解析 URL 中的场景状态
        const sceneState = this.decodeSceneStateFromHash();
        if (!sceneState) {
            console.warn('预览页面：未能从 URL 中解析出场景状态');
            return;
        }

        this.previewSceneState = sceneState;
        console.log('预览模式：已解析场景状态', sceneState);

        // 等待 Three.js 场景初始化完成后自动加载场景
        const waitAndLoad = function () {
            if (window.ThreeScene && typeof ThreeScene.loadSceneState === 'function' && ThreeScene.furnitureGroup) {
                // 加载场景状态
                ThreeScene.loadSceneState(sceneState);

                // 预览模式下调整相机以展示整个场景
                self.adjustPreviewCamera();
            } else {
                // 每 200ms 检查一次
                setTimeout(waitAndLoad, 200);
            }
        };

        waitAndLoad();
    },

    /** 预览模式下调整相机，使场景整体更清晰可见 */
    adjustPreviewCamera: function () {
        if (!window.ThreeScene || !ThreeScene.camera || !ThreeScene.controls) return;

        // 计算场景中家具的包围盒中心，相机围绕该中心
        if (ThreeScene.furnitureItems && ThreeScene.furnitureItems.length > 0) {
            let minX = Infinity, maxX = -Infinity;
            let minZ = Infinity, maxZ = -Infinity;

            ThreeScene.furnitureItems.forEach(function (item) {
                minX = Math.min(minX, item.position.x);
                maxX = Math.max(maxX, item.position.x);
                minZ = Math.min(minZ, item.position.z);
                maxZ = Math.max(maxZ, item.position.z);
            });

            const centerX = (minX + maxX) / 2;
            const centerZ = (minZ + maxZ) / 2;

            // 估算合适的相机距离
            const distance = Math.max(maxX - minX, maxZ - minZ) * 2 + 8;

            ThreeScene.controls.target.set(centerX, 0, centerZ);
            ThreeScene.camera.position.set(centerX + distance * 0.6, distance * 0.6, centerZ + distance * 0.6);
            ThreeScene.controls.update();
        }
    }
};

// 导出 ShareManager 供其他模块使用
window.ShareManager = ShareManager;
