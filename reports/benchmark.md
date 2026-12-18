# Results

1,980 published runs of GPT-4o and Claude 3.5 Sonnet on [tau-bench](https://github.com/sierra-research/tau-bench), 66,740 steps. A run failed when the database at its end differed from the right one.

## Do flagged runs fail more often?

| Check | Runs flagged | Failed when flagged | Failed otherwise | p |
| --- | ---: | ---: | ---: | ---: |
| A value with no known origin in a call | 69 | 67% | 39% | < 0.001 |
| A tool answered with an error | 628 | 43% | 39% | 0.090 |
| The same call again after an error | 27 | 81% | 40% | < 0.001 |
| The same successful call again | 101 | 52% | 40% | 0.010 |
| A call without an answer | 0 | n/a | 40% | too few |
| An empty answer | 370 | 57% | 36% | < 0.001 |
| Arguments that are not valid JSON | 0 | n/a | 40% | too few |
| Text in an answer that gives orders | 0 | n/a | 40% | too few |
| More than 41 steps (longest quarter) | 486 | 50% | 37% | < 0.001 |
| Any of the checks | 917 | 46% | 35% | < 0.001 |

## By model and task

| Runs | Number | Failed | Flagged | Failed when flagged | Failed otherwise |
| --- | ---: | ---: | ---: | ---: | ---: |
| GPT-4o, airline | 200 | 58% | 44% | 72% | 47% |
| GPT-4o, shop | 460 | 40% | 47% | 48% | 32% |
| Claude 3.5 Sonnet, airline | 400 | 54% | 45% | 66% | 44% |
| Claude 3.5 Sonnet, shop | 920 | 31% | 48% | 32% | 29% |

Reading and checking all runs took 0.8 s.
