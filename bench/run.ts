/** Runs every check on real agent transcripts with known outcomes, and compares how often flagged and unflagged runs failed. */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { inspect, type Flag } from '../src/engine/inspect'
import { read } from '../src/engine/read'

/** Published runs of two models on tau-bench (Yao et al., 2024): an agent serves a shop or an airline, and the final database decides. Downloaded when needed. */
const dir = process.env.TAU ?? join(import.meta.dirname, 'cache', 'tau-bench')
if (!existsSync(dir)) execFileSync('git', ['clone', '-q', '--depth', '1', 'https://github.com/sierra-research/tau-bench', dir], { stdio: 'inherit' })
const FILES = { 'GPT-4o, airline': 'gpt-4o-airline', 'GPT-4o, shop': 'gpt-4o-retail', 'Claude 3.5 Sonnet, airline': 'sonnet-35-new-airline', 'Claude 3.5 Sonnet, shop': 'sonnet-35-new-retail' }
const start = performance.now(), runs = Object.entries(FILES).flatMap(([set, f]) => read(readFileSync(join(dir, 'historical_trajectories', `${f}.json`), 'utf8'), f).map((r) => ({ set, failed: Number(r.outcome) < 0.999, steps: r.steps.length, flags: new Map<Flag, number>(), run: r })))
for (const r of runs) for (const f of inspect(r.run)) r.flags.set(f.flag, (r.flags.get(f.flag) ?? 0) + 1)
const took = performance.now() - start
const pc = (a: number, b: number) => (b ? `${((100 * a) / b).toFixed(0)}%` : 'n/a'), fails = (l: typeof runs) => l.filter((r) => r.failed).length
/** Two-sided p value of a difference between two shares. */
const p = (a: number, n: number, b: number, m: number) => { const q = (a + b) / (n + m), z = Math.abs(a / n - b / m) / Math.sqrt(q * (1 - q) * (1 / n + 1 / m)); const t = 1 / (1 + 0.2316419 * z), d = 0.3989423 * Math.exp((-z * z) / 2); return 2 * d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))) }
const NAMES: Partial<Record<Flag, string>> = { invented: 'A value with no known origin in a call', error: 'A tool answered with an error', retry: 'The same call again after an error', repeat: 'The same successful call again', noResult: 'A call without an answer', empty: 'An empty answer', badArgs: 'Arguments that are not valid JSON', injection: 'Text in an answer that gives orders' }
const line = (name: string, hit: typeof runs, rest: typeof runs) => `| ${name} | ${hit.length.toLocaleString('en')} | ${pc(fails(hit), hit.length)} | ${pc(fails(rest), rest.length)} | ${hit.length < 10 ? 'too few' : ((v) => (v < 0.001 ? '< 0.001' : v.toFixed(3)))(p(fails(hit), hit.length, fails(rest), rest.length))} |`
const long = [...runs].sort((a, b) => a.steps - b.steps)[Math.floor(runs.length * 0.75)]!.steps
const report = `# Results

${runs.length.toLocaleString('en')} published runs of GPT-4o and Claude 3.5 Sonnet on [tau-bench](https://github.com/sierra-research/tau-bench), ${runs.reduce((n, r) => n + r.steps, 0).toLocaleString('en')} steps. A run failed when the database at its end differed from the right one.

## Do flagged runs fail more often?

| Check | Runs flagged | Failed when flagged | Failed otherwise | p |
| --- | ---: | ---: | ---: | ---: |
${(Object.keys(NAMES) as Flag[]).map((f) => line(NAMES[f]!, runs.filter((r) => r.flags.has(f)), runs.filter((r) => !r.flags.has(f)))).join('\n')}
${line(`More than ${long} steps (longest quarter)`, runs.filter((r) => r.steps > long), runs.filter((r) => r.steps <= long))}
${line('Any of the checks', runs.filter((r) => r.flags.size), runs.filter((r) => !r.flags.size))}

## By model and task

| Runs | Number | Failed | Flagged | Failed when flagged | Failed otherwise |
| --- | ---: | ---: | ---: | ---: | ---: |
${Object.keys(FILES).map((s) => { const l = runs.filter((r) => r.set === s), a = l.filter((r) => r.flags.size), b = l.filter((r) => !r.flags.size); return `| ${s} | ${l.length} | ${pc(fails(l), l.length)} | ${pc(a.length, l.length)} | ${pc(fails(a), a.length)} | ${pc(fails(b), b.length)} |` }).join('\n')}

Reading and checking all runs took ${(took / 1000).toFixed(1)} s.
`
console.log(report)
if (process.argv.includes('--save')) writeFileSync(new URL('../reports/benchmark.md', import.meta.url), report)
if (process.argv.includes('--show')) for (const f of ['invented', 'repeat'] as Flag[]) runs.filter((r) => r.flags.has(f)).filter((_, i) => i % 60 === 0).slice(0, 10).forEach((r) => console.log(f, r.run.name, inspect(r.run).filter((x) => x.flag === f).slice(0, 2).map((x) => `${r.run.steps[x.step]!.tool}: ${x.detail}`).join(' | ')))
