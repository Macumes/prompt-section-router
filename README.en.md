# prompt-section-router

**English** | [简体中文](./README.md)

![License](https://img.shields.io/badge/license-MIT-blue.svg) ![Node](https://img.shields.io/badge/node-%3E%3D18-green.svg) ![Zero Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)

A **zero-dependency, per-turn dynamic system prompt router**. Split large multi-KB system prompts into an always-on core + on-demand sections, injecting only what matches the current turn and saving **70%–90%** of system prompt tokens on everyday chat.

## Highlights

- **Clause-Level Negation Filtering**: Splits input into clauses and skips negated topics (e.g., `"don't discuss SQL, let's talk about React hooks instead"` activates only the React section).
- **Bilingual Word-Boundary Matching**: Automatically applies ASCII word-boundary guards for English keywords while preserving natural substring matching for CJK terms.
- **Short Follow-Up Inheritance**: Brief continuations (`"continue"`, `"go on"`, `"继续"`, `"展开说说"`) automatically inherit the previously matched sections per session.
- **Markdown-Native Declarations**: Declare `<!-- always -->` and `<!-- triggers: kw1, kw2 -->` directly inside `## Heading` sections, or pass metadata programmatically.

## Quick Start

```js
import { createPromptRouter } from 'prompt-section-router'

const prompt = `
You are a concise engineering assistant.

## SQL Guidelines
<!-- triggers: sql, postgres, database -->
Always use parameterized queries.

## React Guidelines
<!-- triggers: react, jsx, hook -->
Prefer functional components.

## Security Policy
<!-- always -->
Never leak secrets.
`

const router = createPromptRouter(prompt)

const r1 = router.route('Help me optimize this postgres query', { sessionId: 's1' })
console.log(r1.matchedIds, r1.savedRatio)

const r2 = router.route("Don't discuss sql, talk about react hooks instead", { sessionId: 's1' })
console.log(r2.matchedIds) // includes React Guidelines, excludes SQL Guidelines

const r3 = router.route('continue', { sessionId: 's1' })
console.log(r3.inherited, r3.matchedIds) // true, inherits React Guidelines
```

## Run Tests

```bash
npm test
```

## License

MIT
