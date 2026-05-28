# 八字通

命理小白的第一款算命工具。

## 功能

- 八字排盘：输入出生年月日时，自动生成命盘
- 简明解读：专业术语通俗化
- 四大运势：事业、感情、财运、健康分项解读
- 引导问卷：年龄段+人生阶段+近期困惑推荐功能

## 技术栈

- Electron 30
- Vite 5
- TypeScript 5

## 安装依赖

```bash
npm install
```

## 开发

```bash
npm run dev
```

## 构建

```bash
npm run build
```

## 项目结构

```
bazi-tong/
├── electron/          # 主进程
│   ├── main.ts       # Electron 主进程
│   └── preload.ts    # 预加载脚本
├── src/              # 渲染进程
│   ├── App.ts        # 主应用
│   ├── main.ts       # 入口
│   ├── index.html    # HTML
│   └── styles/       # 样式
├── design-system/    # 设计系统
└── prd/              # 产品文档
```

## 配置

API Key 保存在 `.env.local`（不提交到仓库）：

```env
MINIMAX_API_KEY=这里粘贴你的_Token_Plan_API_Key
```