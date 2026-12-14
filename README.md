# prompt-section-router

[English](./README.en.md) | **简体中文**

![License](https://img.shields.io/badge/license-MIT-blue.svg) ![Node](https://img.shields.io/badge/node-%3E%3D18-green.svg) ![Zero Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)

一个**零依赖、按轮动态路由 System Prompt** 的轻量库。把几十 KB 的大型系统提示词拆成「常驻核心段 + 按需规则段」，每轮只发送与当前用户消息相关的分段，日常闲聊可节省 **70%–90%** 的系统提示词 Token。

## 核心特性

- **子句级否定词过滤**：输入 `「今天不要聊 SQL，改聊 React 组件」` 时，自动忽略被否定的子句，只挂载 React 段，不误触 SQL 段。
- **中英文词边界安全匹配**：英文关键词自动加词边界保护（防止 `sql` / `ai` 等短词误命中无关子串），中文自然子串匹配。
- **短追问自动继承**：当用户输入 `「继续」「展开说说」「go on」` 时，自动沿用上一轮激活的分段，不丢上下文。
- **原生 Markdown 支持**：直接用 `## 标题` + `<!-- triggers: ... -->` / `<!-- always -->` 注释即可声明路由，也支持通过配置对象传入。

## 快速上手

```js
import { createPromptRouter } from 'prompt-section-router'

const router = createPromptRouter(markdownPrompt)

// 1. 正常路由：只返回常驻段 + 命中的 SQL 段
const turn1 = router.route('帮我优化 postgres 查询', { sessionId: 'user-1' })
console.log(turn1.matchedIds, turn1.savedRatio)

// 2. 否定子句过滤：不误触 SQL，只挂载 React
const turn2 = router.route('不要聊 sql，改聊 react 组件', { sessionId: 'user-1' })

// 3. 短追问继承：自动沿用上一轮的 React 段
const turn3 = router.route('继续', { sessionId: 'user-1' })
```

## 运行测试

```bash
npm test
```

## License

MIT
