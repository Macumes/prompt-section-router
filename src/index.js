const normalizeText = (value) => String(value || '').normalize('NFKC').toLowerCase()

const FOLLOW_UP_RE = /^(?:请|那就)?(?:继续(?:吧|写|说|讲)?|接着(?:写|说|讲)|往下(?:写|说|讲)|展开(?:说说)?|go on|continue|more)[。.!！?？\s]*$/u
const CLAUSE_BREAK_RE = /[，,。.!！?？;；\n]+|(?:改为|改成|改聊|只谈|只说|而是|但是|继续说|继续聊)|\b(?:but|instead|however)\b/u
const SKIP_TOPIC_RE = /(?:别|不要|不用|不必|无需|不想|先不|不)(?:再|继续)?(?:聊|说|谈|提|讨论|考虑|分析|生成|写)|(?:跳过|忽略)|\b(?:skip|ignore|avoid|don't discuss|do not discuss)\b/u

export function compileKeyword(key) {
  const word = normalizeText(String(key || '').trim())
  if (!word) return null
  const literal = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const left = /^[a-z0-9_]/.test(word) ? '(?<![a-z0-9_])' : ''
  const right = /[a-z0-9_]$/.test(word) ? '(?![a-z0-9_])' : ''
  return new RegExp(left + literal + right, 'u')
}

export function isShortFollowUp(userInput) {
  const norm = normalizeText(userInput).trim()
  return Boolean(norm) && FOLLOW_UP_RE.test(norm)
}

export function extractActiveClauses(userInput) {
  const norm = normalizeText(userInput)
  return norm
    .split(CLAUSE_BREAK_RE)
    .map((c) => c.trim())
    .filter((c) => c && !SKIP_TOPIC_RE.test(c))
}

/**
 * Parse a Markdown system prompt split by `## Heading` into structured sections.
 * Sections tagged with `<!-- always -->` or `alwaysOn` are always included.
 */
export function parseMarkdownSections(rawText, sectionMeta = {}) {
  const lines = String(rawText || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').split('\n')
  const sections = []
  let currentId = '__base__'
  let currentTitle = '__base__'
  let buf = []

  const flush = () => {
    const body = buf.join('\n').trim()
    if (!body) return
    const meta = sectionMeta[currentTitle] || sectionMeta[currentId] || {}
    const alwaysOn = currentId === '__base__' || Boolean(meta.alwaysOn) || /<!--\s*always\s*-->/i.test(body)
    const rawTriggers = Array.isArray(meta.triggers) ? meta.triggers : []
    const inlineTriggers = []
    const tagMatch = body.match(/<!--\s*triggers?:\s*([^>]+?)\s*-->/i)
    if (tagMatch) {
      for (const t of tagMatch[1].split(/[,，、|]+/)) {
        if (t.trim()) inlineTriggers.push(t.trim())
      }
    }
    const regexes = [...new Set([...rawTriggers, ...inlineTriggers])]
      .map(compileKeyword)
      .filter(Boolean)
    sections.push({
      id: currentId,
      title: currentTitle,
      body,
      alwaysOn,
      regexes,
    })
  }

  for (const line of lines) {
    const m = line.match(/^##\s+(.+?)\s*$/)
    if (m) {
      flush()
      currentTitle = m[1].trim()
      currentId = currentTitle
      buf = [line]
    } else {
      buf.push(line)
    }
  }
  flush()
  return sections
}

export function createPromptRouter(rawText, options = {}) {
  const sections = parseMarkdownSections(rawText, options.sections || {})
  const fullLength = String(rawText || '').length || 1
  const lastMatchedBySession = new Map()

  function route(userInput, opts = {}) {
    const sessionId = opts.sessionId || 'default'
    if (opts.forceFull) {
      const full = sections.map((s) => s.body).join('\n\n')
      return {
        prompt: full,
        matchedIds: sections.map((s) => s.id),
        inherited: false,
        fullLength,
        routedLength: full.length,
        savedRatio: 0,
      }
    }

    const followUp = isShortFollowUp(userInput)
    let matchedIds
    let inherited = false

    if (followUp && lastMatchedBySession.has(sessionId)) {
      matchedIds = new Set(lastMatchedBySession.get(sessionId))
      inherited = true
    } else {
      const clauses = extractActiveClauses(userInput)
      matchedIds = new Set()
      for (const sec of sections) {
        if (sec.alwaysOn) {
          matchedIds.add(sec.id)
          continue
        }
        if (clauses.some((clause) => sec.regexes.some((re) => re.test(clause)))) {
          matchedIds.add(sec.id)
        }
      }
      lastMatchedBySession.set(sessionId, matchedIds)
    }

    const selected = sections.filter((s) => s.alwaysOn || matchedIds.has(s.id))
    const prompt = selected.map((s) => s.body).join('\n\n')
    const savedRatio = Math.max(0, Number((1 - prompt.length / fullLength).toFixed(4)))

    return {
      prompt,
      matchedIds: selected.map((s) => s.id),
      inherited,
      fullLength,
      routedLength: prompt.length,
      savedRatio,
    }
  }

  return { route, sections }
}
