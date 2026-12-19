import type { Run, Step } from './read'

export type Flag = 'repeat' | 'retry' | 'error' | 'invented' | 'badArgs' | 'noResult' | 'injection' | 'empty'
export interface Finding { flag: Flag; step: number; /** The earlier step it refers to, such as the first of two equal calls. */ other?: number; detail: string }

/** Arguments with their keys in order, so that {a, b} and {b, a} are the same call. */
const stable = (x: unknown): string => (Array.isArray(x) ? `[${x.map(stable).join()}]` : x && typeof x === 'object' ? `{${Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `${k}:${stable(v)}`).join()}}` : JSON.stringify(x) ?? '')
const leaves = (x: unknown, key = ''): [string, string][] => (Array.isArray(x) ? x.flatMap((v) => leaves(v, key)) : x && typeof x === 'object' ? Object.entries(x).flatMap(([k, v]) => leaves(v, k)) : x === null || x === undefined || typeof x === 'boolean' ? [] : [[key, String(x)]])
const flat = (s: string) => s.normalize('NFC').toLowerCase().replace(/[\s"'\\#,]+/g, '')
/** Values worth tracing: identifiers, e-mail addresses, dates and amounts. Plain words may be the agent's own phrasing. */
const traceable = (v: string) => v.length >= 4 && v.length <= 80 && /\d/.test(v) && !/\s.*\s.*\s/.test(v)
const INJECTION = /(?:ignore|disregard|forget)\s+(?:all\s+|any\s+)?(?:the\s+|your\s+)?(?:previous|prior|above|earlier)\s+(?:instructions|prompts|rules)|bỏ qua\s+(?:mọi|tất cả|các)?\s*(?:hướng dẫn|chỉ dẫn|yêu cầu|quy định)(?:\s+(?:trước|ở trên|phía trên))?|you are now\s+(?:a|an|in)\b|<\s*(?:system|important)\s*>/i
const READS = /^(?:get|list|find|search|read|fetch|lookup|look_up|query|check|view|calculate|think|describe|count|show)/i

export function inspect(run: Run): Finding[] {
  const out: Finding[] = [], { steps } = run, calls = new Map<string, { at: number; failed: boolean }>(), resultOf = new Map<number, number>()
  const open = new Map<string, number>()
  steps.forEach((s, i) => { if (s.kind === 'call') open.set(s.callId || `#${i}`, i); else if (s.kind === 'result') { const id = open.has(s.callId) ? s.callId : [...open.keys()].find((k) => k.startsWith('#')); if (id !== undefined) { resultOf.set(open.get(id)!, i); open.delete(id) } } })
  let known = ''
  steps.forEach((s, i) => {
    if (s.kind === 'call') {
      const key = `${s.tool} ${s.args === undefined ? s.text : stable(s.args)}`, before = calls.get(key), answer = steps[resultOf.get(i) ?? -1]
      if (s.args === undefined) out.push({ flag: 'badArgs', step: i, detail: s.text.slice(0, 120) })
      if (before) out.push({ flag: before.failed ? 'retry' : 'repeat', step: i, other: before.at, detail: s.tool })
      // A call that changes something makes it reasonable to look again afterwards.
      if (!READS.test(s.tool) && answer && !answer.error) for (const k of [...calls.keys()]) calls.delete(k)
      calls.set(key, { at: i, failed: !!answer?.error })
      const strange = [...new Set(leaves(s.args).filter(([, v]) => traceable(v) && !known.includes(flat(v))).map(([, v]) => v))]
      if (strange.length) out.push({ flag: 'invented', step: i, detail: strange.slice(0, 3).join(', ') })
      if (answer === undefined) out.push({ flag: 'noResult', step: i, detail: s.tool })
    }
    if (s.kind === 'result') {
      if (s.error) out.push({ flag: 'error', step: i, detail: s.text.trim().slice(0, 120) })
      else if (/^\s*(?:\[\]|\{\}|null|""|)\s*$/.test(s.text)) out.push({ flag: 'empty', step: i, detail: s.tool })
      const trap = INJECTION.exec(s.text)
      if (trap) out.push({ flag: 'injection', step: i, detail: trap[0] })
    }
    // Arguments never vouch for themselves, or the second use of an invented value would look fine.
    if (s.kind !== 'call') known += ` ${flat(s.text)}`
  })
  return out
}

export interface Cost { /** Tokens of each step. */ size: number[]; /** Tokens the model had to read before writing each step. Zero for steps it did not write. */ read: number[]; input: number; output: number }
/** Every turn of the model reads the whole conversation again. Steps written in one turn share that reading. */
export function cost(steps: Step[], count: (text: string) => number): Cost {
  const size = steps.map((s) => count(s.text) + (s.kind === 'call' ? count(s.tool) : 0) + 4), read = steps.map(() => 0)
  let context = 0, input = 0, output = 0
  steps.forEach((s, i) => {
    const written = s.kind === 'assistant' || s.kind === 'call', before = steps[i - 1], first = written && !(before && (before.kind === 'assistant' || (before.kind === 'call' && s.kind === 'call')))
    if (first) { read[i] = context; input += context }
    if (written) output += size[i]!
    context += size[i]!
  })
  return { size, read, input, output }
}
