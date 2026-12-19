import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { cost, inspect, type Cost, type Finding, type Flag } from './engine/inspect'
import { read, type Run, type Step } from './engine/read'
import { texts, type Lang, type T } from './i18n'

const firstLang = (): Lang => ((new URLSearchParams(location.search).get('lang') ?? navigator.language).startsWith('en') ? 'en' : 'vi')
const SERIOUS: Flag[] = ['injection', 'invented', 'retry', 'badArgs']
const guess = (text: string) => Math.ceil(text.length / 3.5)

export default function App() {
  const [lang, setLang] = useState(firstLang), t = texts[lang]
  const [runs, setRuns] = useState<Run[]>([]), [pick, setPick] = useState(0), [at, setAt] = useState(0), [problem, setProblem] = useState(false), [byWorst, setByWorst] = useState(false)
  const [count, setCount] = useState<{ of: (text: string) => number } | null>(null), [prices, setPrices] = useState<[number, number]>([2.5, 10])
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => { document.documentElement.lang = lang; document.title = 'AgentReplay' }, [lang])
  // The tokenizer is larger than the rest of the app, so it arrives after the page works.
  useEffect(() => { void import('gpt-tokenizer/encoding/o200k_base').then((m) => setCount({ of: (text) => m.encode(text, { disallowedSpecial: new Set() }).length }), () => undefined) }, [])
  const take = useCallback((next: Run[]) => { setRuns(next); setPick(0); setAt(0); setByWorst(false); setProblem(false) }, [])
  const load = useCallback(async () => take(read(await (await fetch('./sample.json')).text(), 'sample.json')), [take])
  const started = useRef(false)
  useEffect(() => { if (!started.current) { started.current = true; void load().catch(() => setProblem(true)) } }, [load])

  const all = useMemo(() => runs.map(inspect), [runs]), order = useMemo(() => { const ids = runs.map((_, i) => i); return byWorst ? ids.sort((a, b) => all[b]!.length - all[a]!.length || a - b) : ids }, [runs, all, byWorst])
  const run = runs[pick], found = all[pick] ?? [], steps = run?.steps ?? []
  const money = useMemo(() => cost(steps, count?.of ?? guess), [steps, count])
  const go = useCallback((n: number) => setAt(Math.max(0, Math.min((run?.steps.length ?? 1) - 1, n))), [run])
  // Before the next paint, so that a key pressed right after loading is not lost.
  useLayoutEffect(() => {
    const key = (e: KeyboardEvent) => { if ((e.target as HTMLElement).matches('input, select, textarea') || e.altKey || e.ctrlKey || e.metaKey) return; if (e.key === 'ArrowRight') { go(at + 1); e.preventDefault() } else if (e.key === 'ArrowLeft') { go(at - 1); e.preventDefault() } }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [at, go])
  const open = async (file?: File) => { if (!file) return; try { if (file.size > 60e6) throw new Error(); take(read(await file.text(), file.name)) } catch { setProblem(true) } }
  const step = steps[at], here = found.filter((f) => f.step === at)

  return (
    <div onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void open(e.dataTransfer.files[0]) }}>
      <header>
        <div className="bar"><strong>AgentReplay</strong><button className="link" lang={t.switchTo} onClick={() => setLang(t.switchTo)}>{t.switch}</button></div>
        {run && <h1>{found.length ? t.title(t.n(found.length), t.n(steps.length)) : t.clean(t.n(steps.length))}</h1>}<p className="lead">{t.lead}</p>
        <div className="source"><button className="solid" onClick={() => input.current!.click()}>{t.open}</button><button className="link" onClick={() => void load()}>{t.sample}</button><p>{t.kinds}</p><input ref={input} data-testid="file" type="file" hidden accept=".json,.jsonl" onChange={(e) => { void open(e.target.files?.[0]); e.target.value = '' }} /></div>
        {problem && <p role="alert" className="problem">{t.problem}</p>}
        {runs.length > 1 && <div className="runs"><label>{t.runs(t.n(runs.length))}<select value={pick} onChange={(e) => { setPick(+e.target.value); setAt(0) }}>{order.map((i) => <option key={i} value={i}>{`${t.run} ${t.n(i + 1)}: ${all[i]!.length ? t.title(t.n(all[i]!.length), t.n(runs[i]!.steps.length)) : t.clean(t.n(runs[i]!.steps.length))}${runs[i]!.outcome && ` (${runs[i]!.outcome})`}`}</option>)}</select></label><button className="link" onClick={() => setByWorst(!byWorst)}>{byWorst ? t.order : t.worst}</button></div>}
      </header>
      {run && step && <>
        <Tape steps={steps} money={money} found={found} at={at} onGo={go} t={t} />
        <main>
          <article aria-live="polite">
            <div className="where"><h2 className={step.kind}>{t.kind[step.kind]}{step.tool && <code>{step.tool}</code>}</h2><p>{t.step(t.n(at + 1))} {t.of} {t.n(steps.length)}</p><div><button onClick={() => go(at - 1)} disabled={!at} aria-label={t.prev}>◀</button><button onClick={() => go(at + 1)} disabled={at === steps.length - 1} aria-label={t.next}>▶</button></div></div>
            {here.map((f, i) => <div key={i} className={SERIOUS.includes(f.flag) ? 'flag serious' : 'flag'}><b>{t.flag[f.flag]}{f.flag === 'invented' || f.flag === 'injection' ? `: ${f.detail}` : ''}</b> {t.why[f.flag]} {f.other !== undefined && <button className="link" onClick={() => go(f.other!)}>{t.same(t.n(f.other + 1))}</button>}</div>)}
            <Body step={step} />
            <p className="quiet">{t.tokens(t.n(money.size[at]!))}. {money.read[at]! > 0 && t.reads(t.n(money.read[at]!))}</p><p className="quiet keys">{t.keys}</p>
          </article>
          <aside>
            <section><h2>{t.found}</h2>{found.length ? <ol>{found.map((f, i) => <li key={i}><button className={f.step === at ? 'spot on' : 'spot'} onClick={() => go(f.step)}><span className={SERIOUS.includes(f.flag) ? 'mark serious' : 'mark'}>{t.n(f.step + 1)}</span><span><b>{t.flag[f.flag]}</b><small>{f.detail}</small></span></button></li>)}</ol> : <p className="quiet">{t.none}</p>}</section>
            <section><h2>{t.cost}</h2><p className="sum">{t.money((money.input * prices[0] + money.output * prices[1]) / 1e6)}</p><p className="quiet">{t.costText(t.n(money.input), t.n(money.output))}</p>
              <div className="prices">{([0, 1] as const).map((i) => <label key={i}>{i ? t.outPrice : t.inPrice}<input type="number" min="0" step="0.1" value={prices[i]} onChange={(e) => { const v = Math.max(0, +e.target.value || 0); setPrices(i ? [prices[0], v] : [v, prices[1]]) }} /></label>)}</div><p className="quiet">{count ? t.costHint : t.counting}</p></section>
            {run.outcome && <section><h2>{t.outcome}</h2><p>{run.outcome}</p></section>}
          </aside>
        </main>
      </>}
      <footer><a href="https://github.com/huvimal/AgentReplayDebugger">{t.code}</a></footer>
    </div>
  )
}

function Body({ step }: { step: Step }) {
  let text = step.text
  if (step.kind === 'call' && step.args !== undefined) text = JSON.stringify(step.args, null, 2)
  else if (step.kind === 'result') try { text = JSON.stringify(JSON.parse(step.text), null, 2) } catch { /* Plain text stays as it is. */ }
  return <pre className={step.kind === 'call' || step.kind === 'result' ? 'data' : 'talk'}>{text}</pre>
}

/** The whole run on one tape: the curve above is what the model had to read, the blocks below are the steps. */
function Tape({ steps, money, found, at, onGo, t }: { steps: Step[]; money: Cost; found: Finding[]; at: number; onGo: (n: number) => void; t: T }) {
  const on = useRef<HTMLButtonElement>(null)
  useEffect(() => { const b = on.current, box = b?.parentElement; if (b && box) box.scrollTo({ left: b.offsetLeft - box.clientWidth / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) }, [at])
  let sum = 0
  const total = money.size.reduce((a, b) => a + b, 0) || 1, after = money.size.map((s) => (sum += s)), marks = new Map<number, boolean>()
  for (const f of found) marks.set(f.step, (marks.get(f.step) ?? false) || SERIOUS.includes(f.flag))
  return (
    <section className="tape" aria-label={t.height}>
      <div className="roll">{steps.map((s, i) => (
        <button key={i} ref={i === at ? on : null} className={`${s.kind}${i === at ? ' at' : ''}`} style={{ flexGrow: Math.sqrt(money.size[i]!) }} onClick={() => onGo(i)} aria-current={i === at ? 'step' : undefined} aria-label={`${t.step(t.n(i + 1))}: ${t.kind[s.kind]}${s.tool && ` ${s.tool}`}`} title={`${i + 1}. ${t.kind[s.kind]}${s.tool && ` ${s.tool}`}`}>
          <span className="level" style={{ height: `${(88 * after[i]!) / total}%` }} />{marks.has(i) && <span className={marks.get(i) ? 'pin serious' : 'pin'} />}<span className="block" />
        </button>))}</div>
      <p className="key">{(['user', 'assistant', 'call', 'result'] as const).map((k) => <span key={k} className={k}>{t.kind[k]}</span>)}<em>{t.height}</em></p>
    </section>
  )
}
