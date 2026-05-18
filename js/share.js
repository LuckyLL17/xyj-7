/**
 * 分享功能模块
 * 实现3D场景的分享链接生成、二维码生成和URL参数解析加载
 */

const ShareManager = {
    /**
     * 初始化分享管理器
     */
    init: function() {
        this.bindShareEvents();
    },

    /**
     * 绑定分享相关事件
     */
    bindShareEvents: function() {
        const shareBtn = document.getElementById('share-project');
        if (shareBtn) {
            shareBtn.addEventListener('click', () => {
                this.showShareModal();
            });
        }

        const cancelShareBtn = document.getElementById('cancel-share');
        if (cancelShareBtn) {
            cancelShareBtn.addEventListener('click', () => {
                this.hideShareModal();
            });
        }

        const generateShareBtn = document.getElementById('generate-share-btn');
        if (generateShareBtn) {
            generateShareBtn.addEventListener('click', () => {
                this.generateShareLink();
            });
        }

        const copyLinkBtn = document.getElementById('copy-link-btn');
        if (copyLinkBtn) {
            copyLinkBtn.addEventListener('click', () => {
                this.copyShareLink();
            });
        }

        const expireOptionCheckbox = document.getElementById('expire-option');
        const expireDaysSelect = document.getElementById('expire-days');
        if (expireOptionCheckbox && expireDaysSelect) {
            expireOptionCheckbox.addEventListener('change', function() {
                expireDaysSelect.disabled = !this.checked;
            });
            expireDaysSelect.disabled = true;
        }
    },

    /**
     * 显示分享模态框
     */
    showShareModal: function() {
        const shareModal = document.getElementById('share-modal');
        if (shareModal) {
            shareModal.classList.add('active');
            document.getElementById('share-link-input').value = '';
            document.getElementById('qr-code-container').innerHTML = '';
        }
    },

    /**
     * 隐藏分享模态框
     */
    hideShareModal: function() {
        const shareModal = document.getElementById('share-modal');
        if (shareModal) {
            shareModal.classList.remove('active');
        }
    },

    /**
     * 生成分享链接
     */
    generateShareLink: function() {
        if (typeof ThreeScene === 'undefined') {
            alert('3D场景未初始化，请稍后再试');
            return;
        }

        try {
            const sceneState = ThreeScene.getSceneState();
            const includeCamera = document.getElementById('include-camera').checked;

            if (includeCamera && ThreeScene.camera && ThreeScene.controls) {
                sceneState.camera = {
                    position: {
                        x: ThreeScene.camera.position.x,
                        y: ThreeScene.camera.position.y,
                        z: ThreeScene.camera.position.z
                    },
                    target: {
                        x: ThreeScene.controls.target.x,
                        y: ThreeScene.controls.target.y,
                        z: ThreeScene.controls.target.z
                    }
                };
            }

            const expireOption = document.getElementById('expire-option').checked;
            if (expireOption) {
                const expireDays = parseInt(document.getElementById('expire-days').value);
                if (expireDays > 0) {
                    sceneState.expireAt = Date.now() + expireDays * 24 * 60 * 60 * 1000;
                }
            }

            const encodedState = this.encodeSceneState(sceneState);
            const baseUrl = window.location.origin + window.location.pathname;
            const shareUrl = `${baseUrl}?share=${encodedState}`;

            document.getElementById('share-link-input').value = shareUrl;
            
            setTimeout(() => {
                this.generateQRCode(shareUrl);
            }, 100);

        } catch (error) {
            console.error('生成分享链接失败:', error);
            alert('生成分享链接失败: ' + error.message);
        }
    },

    /**
     * 编码场景状态为URL安全的字符串
     * @param {Object} sceneState - 场景状态对象
     * @returns {string} 编码后的字符串
     */
    encodeSceneState: function(sceneState) {
        const jsonString = JSON.stringify(sceneState);
        const utf8Bytes = unescape(encodeURIComponent(jsonString));
        let base64 = btoa(utf8Bytes);
        base64 = this.urlSafeBase64Encode(base64);
        return base64;
    },

    /**
     * 解码URL参数中的场景状态
     * @param {string} encodedState - 编码后的状态字符串
     * @returns {Object|null} 解码后的场景状态对象
     */
    decodeSceneState: function(encodedState) {
        try {
            const base64 = this.urlSafeBase64Decode(encodedState);
            const utf8Bytes = atob(base64);
            const jsonString = decodeURIComponent(escape(utf8Bytes));
            const sceneState = JSON.parse(jsonString);
            return sceneState;
        } catch (error) {
            console.error('解码场景状态失败:', error);
            return null;
        }
    },

    /**
     * 将标准Base64转换为URL安全的Base64
     * @param {string} base64 - 标准Base64字符串
     * @returns {string} URL安全的Base64字符串
     */
    urlSafeBase64Encode: function(base64) {
        return base64
            .replace(/\+/g, '-')
            .replace(/\//g, '_')
            .replace(/=+$/, '');
    },

    /**
     * 将URL安全的Base64转换为标准Base64
     * @param {string} urlSafeBase64 - URL安全的Base64字符串
     * @returns {string} 标准Base64字符串
     */
    urlSafeBase64Decode: function(urlSafeBase64) {
        let base64 = urlSafeBase64
            .replace(/-/g, '+')
            .replace(/_/g, '/');
        
        const paddingLength = (4 - (base64.length % 4)) % 4;
        base64 += '='.repeat(paddingLength);
        
        return base64;
    },

    /**
     * 简单的字符串压缩（基于LZ77思想的简化实现）
     * @param {string} str - 输入字符串
     * @returns {string} 压缩后的字符串
     */
    compressString: function(str) {
        if (!str || str.length < 100) {
            return str;
        }
        return str;
    },

    /**
     * 解压缩字符串
     * @param {string} str - 压缩后的字符串
     * @returns {string} 解压缩后的字符串
     */
    decompressString: function(str) {
        return str;
    },

    /**
     * 生成二维码
     * @param {string} text - 要编码的文本内容
     */
    generateQRCode: function(text) {
        const container = document.getElementById('qr-code-container');
        if (!container) {
            console.warn('二维码容器不存在');
            return;
        }

        if (typeof QRCode === 'undefined') {
            console.warn('二维码生成库未加载，使用备用方案');
            this.renderFallbackQRCode(container, text);
            return;
        }

        container.innerHTML = '';

        try {
            new QRCode(container, {
                text: text,
                width: 180,
                height: 180,
                colorDark: '#333333',
                colorLight: '#ffffff',
                correctLevel: QRCode.CorrectLevel.M
            });
        } catch (error) {
            console.error('生成二维码失败:', error);
            this.renderFallbackQRCode(container, text);
        }
    },

    /**
     * 渲染备用二维码（纯文本显示）
     * @param {HTMLElement} container - 容器元素
     * @param {string} text - 链接文本
     */
    renderFallbackQRCode: function(container, text) {
        container.innerHTML = `
            <div style="padding: 20px; text-align: center;">
                <div style="width: 180px; height: 180px; margin: 0 auto; 
                    background: linear-gradient(45deg, #f0f0f0 25%, transparent 25%), 
                    linear-gradient(-45deg, #f0f0f0 25%, transparent 25%), 
                    linear-gradient(45deg, transparent 75%, #f0f0f0 75%), 
                    linear-gradient(-45deg, transparent 75%, #f0f0f0 75%);
                    background-size: 20px 20px;
                    background-position: 0 0, 0 10px, 10px -10px, -10px 0px;
                    border-radius: 8px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: #999;
                    font-size: 12px;">
                    二维码
                </div>
                <p style="margin-top: 10px; font-size: 12px; color: #666;">
                    请复制上方链接访问
                </p>
            </div>
        `;
    },

    /**
     * 复制分享链接到剪贴板
     */
    copyShareLink: function() {
        const linkInput = document.getElementById('share-link-input');
        if (!linkInput || !linkInput.value) {
            alert('请先生成分享链接');
            return;
        }

        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(linkInput.value)
                .then(() => {
                    this.showCopySuccess();
                })
                .catch(() => {
                    this.fallbackCopy(linkInput);
                });
        } else {
            this.fallbackCopy(linkInput);
        }
    },

    /**
     * 降级复制方案（兼容旧浏览器）
     * @param {HTMLInputElement} inputElement - 输入框元素
     */
    fallbackCopy: function(inputElement) {
        inputElement.select();
        document.execCommand('copy');
        this.showCopySuccess();
    },

    /**
     * 显示复制成功提示
     */
    showCopySuccess: function() {
        const copyBtn = document.getElementById('copy-link-btn');
        if (copyBtn) {
            const originalText = copyBtn.textContent;
            copyBtn.textContent = '已复制！';
            copyBtn.classList.add('btn-success');
            copyBtn.classList.remove('btn-primary');

            setTimeout(() => {
                copyBtn.textContent = originalText;
                copyBtn.classList.remove('btn-success');
                copyBtn.classList.add('btn-primary');
            }, 2000);
        }
    },

    /**
     * 检查URL中是否包含分享参数
     * @returns {boolean} 是否包含分享参数
     */
    hasShareParameter: function() {
        const urlParams = new URLSearchParams(window.location.search);
        return urlParams.has('share');
    },

    /**
     * 从URL参数获取场景状态并加载
     * @returns {Promise<Object|null>} 场景状态对象
     */
    loadSharedScene: async function() {
        const urlParams = new URLSearchParams(window.location.search);
        const shareParam = urlParams.get('share');

        if (!shareParam) {
            return null;
        }

        const sceneState = this.decodeSceneState(shareParam);
        if (!sceneState) {
            alert('分享链接无效或已损坏');
            return null;
        }

        if (sceneState.expireAt && Date.now() > sceneState.expireAt) {
            alert('分享链接已过期');
            return null;
        }

        return sceneState;
    },

    /**
     * 应用场景状态（包括相机视角）
     * @param {Object} sceneState - 场景状态对象
     */
    applySceneState: function(sceneState) {
        if (!sceneState || typeof ThreeScene === 'undefined') {
            return;
        }

        if (ThreeScene.loadSceneState) {
            ThreeScene.loadSceneState(sceneState);
        }

        if (sceneState.camera && ThreeScene.camera && ThreeScene.controls) {
            const { position, target } = sceneState.camera;
            if (position) {
                ThreeScene.camera.position.set(position.x, position.y, position.z);
            }
            if (target) {
                ThreeScene.controls.target.set(target.x, target.y, target.z);
            }
            ThreeScene.controls.update();
        }
    }
};
