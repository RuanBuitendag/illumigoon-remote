# Proof of each lint check, 13 December 2026

Each check got a file with a deliberate violation. The check failed on it. Then the file was removed and `npm run lint` ended with `lint passed (15 checks)`.

| Check | Violation | Result |
| --- | --- | --- |
| `lint:types` | A string in a `number` constant | Failed |
| `lint:type-coverage` | A value of type `any` | Failed, 3 places named |
| `lint:eslint` | A promise with no handler, `any`, a hook in a branch, an image with no text, a click on a `div`, a query key that misses a value, a character twice in a regular expression class | Failed on each rule |
| `lint:eslint` (API) | A regular expression from a text of the caller, `process.exit` | `security/detect-non-literal-regexp` and `n/no-process-exit` failed |
| `lint:oxlint` | 14 branches, depth 6, 5 parameters, a function of 160 lines, a file over 600 lines, `debugger` | Failed on each limit |
| `lint:biome` | The same file | Cognitive complexity, hook position, `debugger` and `any` failed |
| `lint:layers` | One wrong import for each of the 17 rules | All 17 rules failed |
| `lint:unused` | An export that nothing imports | Failed |
| `lint:copies` | A copy of `times.ts` | Failed |
| `lint:styles` | `color: #ff0000` and `padding: 13px` | Failed |
| `lint:rules` | A `div` in the domain, a component with no story, an import from another page, `z.object` in the domain, a hand-written `LightState` | All 5 rules failed |
| `lint:spelling` | Two misspelled words in a doc | Failed |
| `lint:docs` | A heading that jumps a level | Failed |
| `lint:secrets` | A made-up private key block and a made-up Slack token | Failed |
| `lint:size` | The JavaScript limit set to 24 kB for one run | Failed, then the limit went back to 240 kB |
| `lint:stories` | A story with a button that has no name | The accessibility check failed |

The proof found one gap: the security rules applied only to the Node adapter. They now apply to all of `packages/api/src`. That found 6 places (objects used as lookup tables with a key from a light or a server, and one slow regular expression), which now use `Map` and a simpler expression.
