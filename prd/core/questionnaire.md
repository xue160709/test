# 引导问卷

## 功能概述

三步问卷收集用户基本信息，推荐对应功能模块。

## 核心功能

- 年龄段选择（20-25 / 26-30 / 31-40 / 40+）
- 人生阶段选择（职场新人 / 晋升期 / 转型期 / 稳定期）
- 近期困惑选择（职业发展 / 婚恋情感 / 财务状况 / 健康状态）
- 进度条指示当前位置
- 上一步/下一步导航

## 数据结构

```typescript
interface QuestionnaireState {
  currentStep: 'age' | 'lifeStage' | 'confusion' | 'done'
  age: string | null
  lifeStage: string | null
  confusion: string | null
}
```

## 代码文件

- `src/App.ts` - `createGuideView()`, `startGuide()`, `refreshGuideView()`

## 相关模块

- 首页 `home.md`
- 八字排盘 `bazi.md`