# 3D室内设计工具

一个基于 Three.js 的 Web 端 3D 室内设计应用，支持户型图绘制、家具拖拽摆放、材质编辑和报价单生成等功能。

## 项目概述

本项目是一个纯前端实现的 3D 室内设计工具，使用 Three.js 进行 3D 渲染，通过本地存储(localStorage)实现数据持久化。主要功能包括用户认证、户型图编辑、3D场景渲染、家具库管理、材质编辑和项目保存等。

## 技术栈

- **核心框架**: Three.js (3D渲染)
- **前端**: 原生 HTML5 + CSS3 + JavaScript (ES6+)
- **存储**: LocalStorage + SessionStorage
- **构建工具**: 无 (纯静态页面)

## 项目结构

```
├── index.html              # 主页面
├── css/
│   └── style.css          # 样式文件
├── js/
│   ├── app.js             # 主应用入口
│   ├── auth.js            # 认证模块
│   ├── storage.js         # 存储管理
│   ├── mockapi.js         # Mock API
│   ├── furniture-library.js  # 家具库管理
│   ├── floorplan-editor.js   # 户型图编辑器
│   ├── three-scene.js     # 3D场景管理
│   └── libs/
│       └── OrbitControls.js  # Three.js 控制器
└── package.json
```

## 快速开始

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 访问 http://localhost:8080
```

## 浏览器支持

- Chrome 80+
- Firefox 75+
- Safari 13+
- Edge 80+

## 许可证

MIT
