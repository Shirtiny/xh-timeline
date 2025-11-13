---
description: System architecture, key technical decisions, and design patterns
author: Cline
version: 1.0
tags: ["system-architecture", "design-patterns", "technical-decisions"]
globs: ["*.html", "*.css", "*.js"]
---

# 系统架构和技术决策

## 架构模式
MVC模式变体：TimelineTool类整合Controller+View+Model，集中式状态管理。

## 核心技术决策

### 渲染引擎
**HTML5 Canvas 2D API**
- 精确图形控制，适合动态时间轴
- 原生浏览器支持，无额外依赖
- 良好的性能表现

### 数据存储
**Browser localStorage**
- 客户端完全自治，无需服务器
- 简单可靠的序列化API
- 适合小型数据结构

### 数据结构
```javascript
{
  name: string,           // 事件名称
  startTime: number,      // 开始时间（秒）
  activeTime: number,     // 生效时间（秒）
  inactiveTime: number,   // 失效时间（秒）
  currentCharges: number, // 当前充能次数（实时计算）
  maxCharges: number,     // 最大充能次数
  id: number             // 唯一标识符
}
```

## 关键算法

### 坐标转换
- 像素坐标 ↔ 时间坐标的精确转换
- 支持小数点精度的时间设置

### 碰撞检测
- 基于距离计算的事件节点选择
- 支持拖拽移动和点击选择

## 性能优化
- Canvas仅在状态变更时重绘
- 事件处理优化，避免高频操作阻塞
- 内存管理，防止泄漏

## 扩展性设计
- 预留插件钩子，支持自定义扩展
- 配置化设计，支持主题和参数定制
