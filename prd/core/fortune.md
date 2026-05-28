# 运势解读

## 功能概述

展示四大运势（事业、感情、财运、健康）的详细解读。

## 核心功能

- Tab切换（事业运/感情运/财运/健康）
- 基于问卷结果的个性化解读
- 玻璃拟态卡片展示

## 数据流

问卷结果 + 人生阶段 → 生成个性化解读文本

```typescript
// 困惑对应基础解读
const confusions: Record<string, string> = {
  '职业': '你适合做协调类工作...',
  '情感': '感情方面正处于关键节点...',
  // ...
}

// 人生阶段补充
const stageResponses: Record<string, string> = {
  '新人': '当前处于积累期...',
  '晋升': '关键时期...',
  // ...
}
```

## 代码文件

- `src/App.ts` - `createResultView()`, `showFortuneContent()`

## 待接入

- MiniMax LLM API（专业术语通俗化翻译）

## 相关模块

- 八字排盘 `bazi.md`