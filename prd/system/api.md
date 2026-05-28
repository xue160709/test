# API 接入方案

## MiniMax LLM API

### 用途

用于简明解读功能：将专业八字术语翻译成通俗语言。

### 接入方式

- 主进程从 `.env.local` 读取 `MINIMAX_API_KEY`
- 通过 `ipcMain.handle('call-minimax-llm')` 调用 MiniMax API
- 渲染进程通过 `window.electronAPI.callMiniMaxLLM()` 调用
- API Key 不进入渲染进程，通过主进程安全处理

### 当前状态

已完整接入，实现以下功能：
- MiniMax-M2.7 模型调用
- API 失败时自动降级为本地静态解读
- 命盘结果缓存30分钟

### API 调用

```
POST https://api.minimaxi.com/anthropic/v1/messages
Authorization: Bearer <MINIMAX_API_KEY>
Model: MiniMax-M2.7
Max tokens: 1024
```

### 代码文件

- `electron/main.ts` - API Key 读取、MiniMax API 调用、截图功能
- `electron/preload.ts` - contextBridge 暴露 API
- `src/App.ts` - Fortune 模块、LML 调用、本地降级、缓存