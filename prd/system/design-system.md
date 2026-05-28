# 设计系统

设计系统位于 `design-system/八字通/MASTER.md`。

## 核心设计决策

- **风格**：科技神秘感 + 玻璃拟态
- **主色**：深黑 `#0D0D0D` + 荧光绿 `#00FF66` + 暗金 `#C9A962`
- **圆角**：12px（卡片）、8px（按钮/输入框）
- **动效**：150-300ms，ease-out/ease-in

## 设计落地

- CSS 变量定义在 `src/styles/global.css`
- Electron 主进程和预加载脚本在 `electron/` 目录
- 渲染进程入口在 `src/`

## 设计规范来源

- PRD【UI 设计风格】章节
- ui-ux-pro-max Skill 玻璃拟态规则