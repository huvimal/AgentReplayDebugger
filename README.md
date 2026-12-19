# AgentReplay

Replay one run of an AI agent step by step, and see where it repeated itself, ran into errors or used a value that came from nowhere. Runs in the browser: logs are never uploaded.

![A run on a tape, with the suspicious steps marked](docs/demo.png)

## What it does

- Reads OpenAI chat, OpenAI responses and Anthropic messages, as JSON or JSON lines, one run or thousands
- Draws the run on a tape: what each step was, and how much the model had to read before it
- Marks eight kinds of suspicious steps and explains each
- Estimates tokens and cost, counting that every turn reads the whole conversation again

## Does it point at real trouble?

I checked 1,980 published runs of GPT-4o and Claude 3.5 Sonnet on [tau-bench](https://github.com/sierra-research/tau-bench), where an agent serves a shop or an airline and the final database shows whether it succeeded.

| Check | Runs flagged | Failed when flagged | Failed otherwise |
| --- | ---: | ---: | ---: |
| The same call again after an error | 27 | **81%** | 40% |
| A value with no known origin in a call | 69 | **67%** | 39% |
| An empty answer | 370 | **57%** | 36% |
| The same successful call again | 101 | **52%** | 40% |
| A tool answered with an error | 628 | 43% | 39% |

- **Stubborn retries and invented values are the strongest signs.** They are also rare: most failed runs show neither.
- **A tool error alone says almost nothing.** The difference could be chance (p = 0.09). Agents usually recover.
- 35% of runs without any mark failed too. A clean tape does not mean a right answer: breaking a shop's rules leaves no trace these checks can see.
- These runs held no broken arguments, missing answers or hidden orders, so those checks are covered by unit tests only.

[Full report](reports/benchmark.md)

## How it works

```mermaid
flowchart LR
    A[Log] --> B[Steps: instructions, user, agent, call, answer]
    B --> C[Compare each call with the ones before]
    B --> D[Trace IDs, dates and amounts back to their first mention]
    B --> E[Look for orders inside answers]
    C --> F[Tape and list]
    D --> F
    E --> F
```

- **The checks are rules, not a model**, so the same log always gives the same marks and reading 1,980 runs takes a second.
- **Looking again after a change is not a repeat.** A call that changes something clears the list of earlier calls.
- **An invented value cannot vouch for itself.** Only what the user, the instructions and the tools said counts as a source.

## Limits

- "Unknown origin" includes values the agent worked out correctly, such as turning "20 May" into 2024-05-20.
- Which calls change something is judged by their name: `get_`, `list_`, `search_` and similar count as reading.
- Costs leave out tool definitions and caching, and use the tokenizer of GPT-4o.

## Run it

Needs Node 22:

```bash
npm install
npm run dev
```

Checks: `npm test`, `npm run bench` (downloads tau-bench), and `npm run build && npm run e2e`.

The site is static. To publish it on GitHub Pages, open Settings > Pages and set Source to GitHub Actions.

## The earlier version

[`python/`](python) holds the first experiment with replaying recorded tool results.
