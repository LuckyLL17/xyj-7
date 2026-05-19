/**
 * 分享管理模块
 * 负责将当前3D空间设计生成为可分享链接、二维码，
 * 以及从链接参数中恢复场景预览
 *
 * 核心流程：
 * 1. 获取当前场景状态（家具 + 户型图）
 * 2. 将场景状态序列化 → Base64 编码 → 嵌入 URL 参数
 * 3. 使用 qrcode-generator 生成二维码图片
 * 4. 预览模式：页面加载时检测 URL 参数，解码还原场景（无需登录、无需 localStorage）
 *
 * 数据流（完全基于 URL，跨浏览器可用）：
 *   场景对象 → JSON.stringify → encodeURIComponent → btoa → URL安全替换 → 嵌入 ?share=xxx
 *   ?share=xxx → 还原替换 → atob → decodeURIComponent → JSON.parse → 场景对象
 */

const ShareManager = {

    /** 分享链接中使用的查询参数键名 */
    SHARE_PARAM_KEY: 'share',

    /** 二维码单元格尺寸（像素） */
    QR_CELL_SIZE: 4,

    /** 二维码边距（单元格数） */
    QR_MARGIN: 4,

    /**
     * 生成分享链接
     * 将当前场景状态完整编码嵌入 URL，确保跨浏览器可直接访问
     *
     * @returns {string} 分享链接
     */
    generateShareLink: function () {
        var sceneState = ThreeScene.getSceneState();
        var jsonString = JSON.stringify(sceneState);
        var encodedData = this.encodeSceneData(jsonString);

        if (!encodedData) {
            console.error('生成分享链接失败：场景数据编码为空');
            return window.location.href;
        }

        var baseUrl = window.location.href.split('?')[0].split('#')[0];
        var shareUrl = baseUrl + '?' + this.SHARE_PARAM_KEY + '=' + encodedData;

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
        var qr = qrcode(0, 'M');
        qr.addData(shareLink);
        qr.make();

        var dataUrl = qr.createDataURL(this.QR_CELL_SIZE, this.QR_MARGIN);
        return dataUrl;
    },

    /**
     * 将场景数据编码为 URL 安全的 Base64 字符串
     * 编码流程：JSON → encodeURIComponent（处理 Unicode）→ btoa（Base64）→ 替换 URL 不安全字符
     *
     * @param {string} jsonString - JSON 字符串
     * @returns {string} 编码后的字符串
     */
    encodeSceneData: function (jsonString) {
        try {
            var encoded = encodeURIComponent(jsonString);
            var base64 = btoa(encoded);
            // 替换 Base64 中 URL 不安全的字符：+ → -，/ → _，去掉末尾 =
            return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
        } catch (error) {
            console.error('编码场景数据失败:', error);
            return '';
        }
    },

    /**
     * 将 URL 安全的 Base64 字符串解码还原为 JSON 字符串
     * 解码流程：还原 URL 安全字符 → 补齐 = → atob（Base64 解码）→ decodeURIComponent
     *
     * @param {string} encodedData - 编码后的字符串
     * @returns {string|null} JSON 字符串，失败返回 null
     */
    decodeSceneData: function (encodedData) {
        try {
            // 还原 URL 安全字符
            var base64 = encodedData.replace(/-/g, '+').replace(/_/g, '/');
            // 补齐 Base64 填充字符
            var padding = base64.length % 4;
            if (padding) {
                base64 += '='.repeat(4 - padding);
            }
            var decoded = atob(base64);
            return decodeURIComponent(decoded);
        } catch (error) {
            console.error('解码场景数据失败:', error);
            return null;
        }
    },

    /**
     * 检查当前 URL 是否包含分享参数
     * 如果存在，解码场景数据并返回
     *
     * @returns {object|null} 场景状态对象，无分享参数或解码失败返回 null
     */
    checkShareParam: function () {
        var urlParams = new URLSearchParams(window.location.search);
        var shareValue = urlParams.get(this.SHARE_PARAM_KEY);

        if (!shareValue) {
            return null;
        }

        // 直接从 URL 参数中解码场景数据
        var jsonString = this.decodeSceneData(shareValue);
        if (!jsonString) {
            console.error('分享参数解码失败，无法恢复场景');
            return null;
        }

        try {
            var sceneState = JSON.parse(jsonString);
            return sceneState;
        } catch (e) {
            console.error('解析场景数据失败:', e);
            return null;
        }
    },

    /**
     * 进入预览模式
     * 设置访客会话 → 隐藏登录界面 → 直接加载场景 → 显示预览横幅
     *
     * @param {object} sceneState - 场景状态数据
     */
    enterPreviewMode: function (sceneState) {
        // 设置访客用户会话，跳过登录校验
        this.setupPreviewGuestSession();

        // 隐藏登录和注册模态框
        var loginModal = document.getElementById('login-modal');
        var registerModal = document.getElementById('register-modal');
        if (loginModal) loginModal.classList.remove('active');
        if (registerModal) registerModal.classList.remove('active');

        // 显示主应用区域
        var mainApp = document.getElementById('main-app');
        if (mainApp) mainApp.classList.remove('hidden');

        // 显示预览横幅
        this.showPreviewBanner();

        // 初始化户型图编辑器
        if (typeof FloorplanEditor !== 'undefined') {
            FloorplanEditor.init();
        }

        // 初始化家具库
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
            var self = this;
            setTimeout(function () {
                self.loadPreviewScene(sceneState);
            }, 500);
        }
    },

    /**
     * 为预览模式创建访客用户会话
     * 将访客信息写入 sessionStorage 并同步 AuthManager 内存状态
     * 使所有依赖用户会话的模块无需登录即可正常运行
     */
    setupPreviewGuestSession: function () {
        var guestUser = {
            id: 'guest-preview',
            username: '预览访客',
            email: '',
            token: 'preview-guest-' + Date.now()
        };

        sessionStorage.setItem('currentUser', JSON.stringify(guestUser));

        if (typeof AuthManager !== 'undefined') {
            AuthManager.currentUser = guestUser;
        }
    },

    /**
     * 加载预览场景数据
     *
     * @param {object} sceneState - 场景状态数据
     */
    loadPreviewScene: function (sceneState) {
        if (!sceneState) return;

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
        if (document.getElementById('preview-banner')) return;

        var banner = document.createElement('div');
        banner.id = 'preview-banner';
        banner.innerHTML = '<div class="preview-banner-content">' +
            '<span class="preview-banner-icon">👁️</span>' +
            '<span class="preview-banner-text">预览模式 — 您正在查看分享的3D空间设计</span>' +
            '<button id="enter-edit-mode" class="btn btn-primary btn-small">进入编辑</button>' +
            '<button id="close-preview-banner" class="btn btn-secondary btn-small">关闭提示</button>' +
            '</div>';

        document.body.appendChild(banner);

        document.getElementById('enter-edit-mode').addEventListener('click', function () {
            var cleanUrl = window.location.href.split('?')[0].split('#')[0];
            window.location.href = cleanUrl;
        });

        document.getElementById('close-preview-banner').addEventListener('click', function () {
            banner.style.display = 'none';
        });
    },

    /**
     * 显示分享模态框
     * 生成分享链接和二维码，展示在模态框中
     */
    showShareModal: function () {
        var shareLink = this.generateShareLink();

        var linkInput = document.getElementById('share-link-input');
        if (linkInput) {
            linkInput.value = shareLink;
        }

        var qrCodeImg = document.getElementById('share-qrcode-img');
        if (qrCodeImg) {
            try {
                var qrDataUrl = this.generateQrCode(shareLink);
                qrCodeImg.src = qrDataUrl;
                qrCodeImg.style.display = 'block';
            } catch (error) {
                console.error('生成二维码失败:', error);
                qrCodeImg.style.display = 'none';
            }
        }

        var modal = document.getElementById('share-modal');
        if (modal) {
            modal.classList.add('active');
        }
    },

    /**
     * 隐藏分享模态框
     */
    hideShareModal: function () {
        var modal = document.getElementById('share-modal');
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
        var linkInput = document.getElementById('share-link-input');
        if (!linkInput) return false;

        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                var self = this;
                navigator.clipboard.writeText(linkInput.value).then(function () {
                    self.showCopySuccess();
                }).catch(function () {
                    self.fallbackCopy(linkInput);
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
        var copyBtn = document.getElementById('copy-share-link');
        if (copyBtn) {
            var originalText = copyBtn.textContent;
            copyBtn.textContent = '已复制 ✓';
            copyBtn.classList.add('btn-success');
            setTimeout(function () {
                copyBtn.textContent = originalText;
                copyBtn.classList.remove('btn-success');
            }, 2000);
        }
    },

    /**
     * 下载二维码图片
     */
    downloadQrCode: function () {
        var qrCodeImg = document.getElementById('share-qrcode-img');
        if (!qrCodeImg || !qrCodeImg.src) return;

        var link = document.createElement('a');
        link.download = '3d-design-share-' + Date.now() + '.png';
        link.href = qrCodeImg.src;
        link.click();
    },

    /**
     * 初始化分享模块
     * 绑定所有 UI 事件
     */
    init: function () {
        var self = this;

        var shareBtn = document.getElementById('share-project');
        if (shareBtn) {
            shareBtn.addEventListener('click', function () {
                self.showShareModal();
            });
        }

        var closeBtn = document.getElementById('close-share-modal');
        if (closeBtn) {
            closeBtn.addEventListener('click', function () {
                self.hideShareModal();
            });
        }

        var copyBtn = document.getElementById('copy-share-link');
        if (copyBtn) {
            copyBtn.addEventListener('click', function () {
                self.copyShareLink();
            });
        }

        var downloadQrBtn = document.getElementById('download-qrcode');
        if (downloadQrBtn) {
            downloadQrBtn.addEventListener('click', function () {
                self.downloadQrCode();
            });
        }

        var modal = document.getElementById('share-modal');
        if (modal) {
            modal.addEventListener('click', function (e) {
                if (e.target === modal) {
                    self.hideShareModal();
                }
            });
        }

        var linkInput = document.getElementById('share-link-input');
        if (linkInput) {
            linkInput.addEventListener('click', function () {
                linkInput.select();
            });
        }
    }
};

window.ShareManager = ShareManager;
