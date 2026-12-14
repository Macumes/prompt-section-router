import test from 'node:test'
import assert from 'node:assert/strict'
import { createPromptRouter, extractActiveClauses } from '../src/index.js'

const SAMPLE_PROMPT = `
You are a concise, helpful engineering assistant.

## SQL Guidelines
<!-- triggers: sql, postgres, database, 查询 -->
Always use parameterized queries and explain index usage.

## React Guidelines
<!-- triggers: react, jsx, hook, 组件 -->
Prefer functional components and keep state minimal.

## Security Policy
<!-- always -->
Never leak secrets or API keys.
`.trim()

test('routes only matching section and always-on base', () => {
  const router = createPromptRouter(SAMPLE_PROMPT)
  const res = router.route('帮我优化一下 postgres 查询性能', { sessionId: 's1' })
  assert.ok(res.matchedIds.includes('__base__'))
  assert.ok(res.matchedIds.includes('SQL Guidelines'))
  assert.ok(res.matchedIds.includes('Security Policy'))
  assert.ok(!res.matchedIds.includes('React Guidelines'))
  assert.ok(res.savedRatio > 0)
})

test('clause-level negation prevents false trigger', () => {
  const clauses = extractActiveClauses('今天不要聊 sql，改聊 react 组件')
  assert.equal(clauses.length, 1)
  assert.match(clauses[0], /react/)

  const router = createPromptRouter(SAMPLE_PROMPT)
  const res = router.route('今天不要聊 sql，改聊 react 组件', { sessionId: 's2' })
  assert.ok(res.matchedIds.includes('React Guidelines'))
  assert.ok(!res.matchedIds.includes('SQL Guidelines'))
})

test('short follow-up inherits previous turn route', () => {
  const router = createPromptRouter(SAMPLE_PROMPT)
  router.route('写一个 React hook', { sessionId: 's3' })
  const res = router.route('继续', { sessionId: 's3' })
  assert.equal(res.inherited, true)
  assert.ok(res.matchedIds.includes('React Guidelines'))
})
