export type Kind = 'system' | 'user' | 'assistant' | 'call' | 'result'
export interface Step { kind: Kind; text: string; /** Tool name of calls and results. */ tool: string; /** Parsed arguments of a call. Undefined when they are not valid JSON. */ args?: unknown; callId: string; error: boolean }
export interface Run { name: string; steps: Step[]; outcome: string }
export class ReadError extends Error {}

type Obj = Record<string, unknown>
const isObj = (x: unknown): x is Obj => !!x && typeof x === 'object' && !Array.isArray(x)
const str = (x: unknown): string => (typeof x === 'string' ? x : x === null || x === undefined ? '' : JSON.stringify(x, null, 1))
const textOf = (content: unknown): string => (Array.isArray(content) ? content.map((c) => (isObj(c) ? str(c.text ?? c.content ?? c.refusal ?? (c.type === 'image_url' || c.type === 'image' || c.type === 'input_image' ? '[image]' : '')) : str(c))).filter(Boolean).join('\n') : str(content))
const FAILED = /^\s*(?:\{\s*"?(?:error|is_error|isError)"?\s*:(?!\s*(?:null|false|""))|error\b|exception\b|traceback\b|lỗi\b)/i

const call = (tool: unknown, raw: unknown, id: unknown): Step => {
  let args: unknown = raw
  if (typeof raw === 'string') try { args = raw.trim() ? JSON.parse(raw) : {} } catch { args = undefined }
  return { kind: 'call', tool: str(tool) || '?', text: typeof raw === 'string' ? raw : str(raw), args, callId: str(id), error: false }
}
const result = (content: unknown, id: unknown, tool: unknown, failed = false): Step => { const text = textOf(content); return { kind: 'result', tool: str(tool), text, callId: str(id), error: failed || FAILED.test(text) } }
const say = (kind: Kind, text: string): Step[] => (text.trim() ? [{ kind, text, tool: '', callId: '', error: false }] : [])

/** One message of OpenAI chat, OpenAI responses or Anthropic format becomes one step for each thing that happened. */
function message(m: unknown): Step[] {
  if (!isObj(m)) return []
  if (m.type === 'function_call') return [call(m.name, m.arguments, m.call_id ?? m.id)]
  if (m.type === 'function_call_output') return [result(m.output, m.call_id, '')]
  const role = m.role
  if (role === 'tool' || role === 'function') return [result(m.content, m.tool_call_id, m.name)]
  if (role === 'system' || role === 'developer') return say('system', textOf(m.content))
  if (role !== 'user' && role !== 'assistant') return []
  const blocks = Array.isArray(m.content) ? m.content.filter(isObj) : [], special = blocks.filter((b) => b.type === 'tool_use' || b.type === 'tool_result')
  if (special.length) return blocks.flatMap((b) => (b.type === 'tool_use' ? [call(b.name, b.input, b.id)] : b.type === 'tool_result' ? [result(b.content, b.tool_use_id, '', b.is_error === true)] : say(role, textOf([b]))))
  const calls = Array.isArray(m.tool_calls) ? m.tool_calls.filter(isObj) : [], text = textOf(m.content)
  // Some logs repeat a call as markup in the text. It is shown once, as a call.
  return [...say(role, calls.length ? text.replace(/<function_calls>[\s\S]*?<\/function_calls>/g, '') : text), ...calls.map((c) => { const f = isObj(c.function) ? c.function : c; return call(f.name, f.arguments ?? f.args, c.id) })]
}

function run(list: unknown[], name: string, outcome = ''): Run | null {
  const steps = list.flatMap(message), names = new Map(steps.filter((s) => s.kind === 'call' && s.callId).map((s) => [s.callId, s.tool]))
  for (const s of steps) if (s.kind === 'result' && !s.tool) s.tool = names.get(s.callId) ?? ''
  return steps.length > 1 ? { name, steps, outcome } : null
}
const looksLikeMessage = (x: unknown) => isObj(x) && ('role' in x || x.type === 'function_call' || x.type === 'function_call_output' || x.type === 'message')
const listIn = (x: Obj): unknown[] | null => { for (const k of ['messages', 'traj', 'trajectory', 'conversation', 'history', 'input', 'items']) if (Array.isArray(x[k]) && (x[k] as unknown[]).some(looksLikeMessage)) return x[k] as unknown[]; return null }

/** Reads one run or many, from JSON or JSON lines. */
export function read(text: string, file: string): Run[] {
  let data: unknown
  try { data = JSON.parse(text) } catch { try { data = text.split(/\r?\n/).filter((l) => l.trim()).map((l) => JSON.parse(l) as unknown) } catch { throw new ReadError('json') } }
  const base = file.replace(/\.[^.]+$/, ''), runs: Run[] = []
  const add = (x: unknown, i: number | null) => {
    if (!isObj(x)) return
    const list = listIn(x)
    if (!list) return
    // Anthropic requests and many logs keep the system prompt outside the messages.
    const system = typeof x.system === 'string' || Array.isArray(x.system) ? [{ role: 'system', content: x.system }] : [], made = run([...system, ...list], i === null ? base : `${base} ${i + 1}`, x.reward !== undefined ? str(x.reward) : '')
    if (made) runs.push(made)
  }
  if (Array.isArray(data)) { if (data.some(looksLikeMessage)) { const one = run(data, base); if (one) runs.push(one) } else data.forEach(add) } else add(data, null)
  if (!runs.length) throw new ReadError('none')
  return runs
}
