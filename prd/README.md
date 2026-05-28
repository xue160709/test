# 八字通 产品文档

## 产品概述

八字通是一款面向命理小白的桌面算命工具，帮助零基础用户轻松了解自己的命盘并获取运势解读。

## 模块划分

```
prd/
├── README.md           # 产品总览
├── core/               # 核心模块
│   ├── home.md         # 首页/主界面
│   ├── questionnaire.md # 引导问卷
│   ├── bazi.md          # 八字排盘
│   └── fortune.md      # 运势解读
└── system/             # 系统级
    ├── api.md          # API 接入方案
    └── design-system.md # 设计系统
```

## 入口路径

- 首页：`src/App.ts` → `createHomeView()`
- 问卷：`src/App.ts` → `createGuideView()`
- 排盘：`src/App.ts` → `createInputView()`
- 结果：`src/App.ts` → `createResultView()`

## 数据流

1. 用户进入首页，选择「引导问卷」或「快速排盘」
2. 问卷用户回答三步问题，结果存入 `QuestionnaireState`
3. 快速排盘用户输入出生年月日时
4. `calculateGanzi()` 计算天干地支
5. `calculateWuxing()` 统计五行分布
6. 调用 MiniMax LLM 获取个性化解读（或降级为本地静态解读）
7. 结果展示命盘+五行+四大运势Tab
8. 用户可截图分享

## 核心代码文件

- `electron/main.ts` - Electron主进程，窗口管理，API Key读取，MiniMax LLM调用，截图功能
- `electron/preload.ts` - 预加载脚本，contextBridge暴露electronAPI
- `src/App.ts` - 主应用逻辑，UI渲染，状态管理，LLM调用，本地降级，缓存
- `src/styles/global.css` - 全局样式，CSS变量
- `src/main.ts` - 渲染进程入口

## 已完成功能

- MiniMax LLM API 调用（简明解读增强）
- 应用内截图分享（desktopCapturer + saveDialog）
- 命盘结果缓存（30分钟localStorage）
- 本地降级规则（API失败时使用静态解读）

## 待完善功能

- 精确真太阳时排盘

## 设计系统

详见 `design-system/八字通/MASTER.md`