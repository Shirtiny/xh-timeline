---
description: Core project definition and requirements for the timeline tool
author: Cline
version: 1.0
tags: ["timeline-tool", "web-application", "canvas", "localStorage"]
globs: ["*.html", "*.css", "*.js"]
---

# 时间轴工具项目简介

## 项目概述
这是一个基于HTML/CSS/JavaScript的时间轴可视化工具，用于创建和管理时间轴上的事件节点，支持播放控制和数据持久化。

## 核心功能
1. **时间轴控制**: 0-180秒的时间轴，支持滑块控制、点击跳转和播放功能
2. **事件节点管理**: 左侧列表管理，支持CRUD操作和拖拽到时间轴定位
3. **时间段区分**: 每个事件包含生效时间和失效时间两个阶段
4. **充能系统**: 实时计算充能次数，支持冷却周期和最大充能限制
5. **数据持久化**: 使用localStorage保存用户数据
6. **可视化渲染**: Canvas绘制时间轴和事件，支持不同状态的视觉区分

## 技术栈
- **前端框架**: 原生HTML/CSS/JavaScript
- **绘图引擎**: HTML5 Canvas 2D API
- **数据存储**: Browser localStorage
- **样式框架**: 原生CSS

## 项目目标
创建一个直观易用的时间轴工具，帮助用户可视化管理时间相关的事件和状态变化，支持精确的时间控制和状态区分。

## 验收标准
- [x] 时间轴基础功能（滑块控制、播放控制）
- [x] 事件节点CRUD操作（创建、移动、删除）
- [x] 生效/失效时间区分和渲染
- [x] 数据本地持久化
- [x] 响应式界面设计
- [x] 完整的用户交互体验
