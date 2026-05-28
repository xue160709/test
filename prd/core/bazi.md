# 八字排盘

## 功能概述

输入出生信息，计算并展示八字命盘和五行分布。

## 核心功能

- 出生年月日时输入表单
- 本地八字排盘算法（天干地支计算）
- 五行统计（金/木/水/火/土）
- 命盘可视化（表盘元素）
- 五行分布条形图

## 排盘算法

```typescript
calculateGanzi(year, month, day, hour) → {
  year: 天干+地支
  month: 天干+地支
  day: 天干+地支
  hour: 天干+地支
}

calculateWuxing(ganzi) → {
  metal: number
  wood: number
  water: number
  fire: number
  earth: number
}
```

## 代码文件

- `src/App.ts` - `createInputView()`, `calculateBaZi()`, `calculateGanzi()`, `calculateWuxing()`, `showBaZiResult()`

## 相关模块

- 首页 `home.md`
- 运势解读 `fortune.md`