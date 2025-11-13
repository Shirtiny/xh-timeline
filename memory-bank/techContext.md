---
description: Technology stack, development environment, and technical constraints
author: Cline
version: 1.0
tags: ["technology-stack", "development-environment", "dependencies"]
globs: ["*.html", "*.css", "*.js", "package.json"]
---

# 技术栈和开发环境

## 核心技术栈
- **HTML5 + CSS3 + ES6+**: 原生Web技术栈
- **Canvas 2D API**: 图形渲染和交互
- **localStorage**: 客户端数据持久化

## 技术约束
- **浏览器兼容性**: Chrome 80+, Firefox 75+, Safari 13+, Edge 80+
- **性能目标**: 60FPS流畅交互，<500ms首次加载
- **存储限制**: localStorage 5-10MB

## 开发环境
```bash
# 本地开发服务器
python -m http.server 8000
# 访问: http://localhost:8000
```

## 项目结构
```
├── index.html          # 主页面
├── styles.css          # 样式文件
├── script.js           # 应用逻辑
└── memory-bank/        # 项目文档
```

## 依赖管理
- **外部依赖**: 无（纯原生技术栈）
- **浏览器API**: Canvas, localStorage, DOM, Events

## 构建部署
- **开发**: 浏览器热重载 + Chrome DevTools调试
- **生产**: 静态文件直接部署，无构建过程
