# REDEX LAB

An interactive small-step interpreter for a tiny Haskell-like language. Write a program, then walk through every reduction — `let`, lambda application, `map`, and `fold` included — with explanations and list visualizations.

Browser-only. There is no backend. User programs are **never** executed with `eval()`.

## Setup

```bash
npm install
npm run dev
```

Open the printed local URL (typically `http://localhost:5173`).

Other commands:

```bash
npm test        # interpreter unit tests
npm run build   # type-check + production bundle
```

## Supported syntax

```text
numbers, True / False
+ - * /    == /= < > <= >=
(expr)     [e1, e2, e3]     nested lists
let x = e1 in e2
\x -> expr                 \x y -> expr   (curried)
f arg                      function application
(+) (*)                    operators as values
map f xs
fold f z xs                left fold
filter p xs
if e then e1 else e2
-- comments
```

Examples:

```haskell
(2 + 3) * 4
let x = 10 in x + 5
(\x -> x * 2) 5
let inc = \x -> x + 1 in inc 4
map (\x -> x * 2) [2, 4, 6]
fold (+) 0 [1, 2, 3, 4]
```

## Evaluation strategy

**Call-by-value, leftmost-innermost.**

1. Reduce the innermost redex that is ready (arguments are already values).
2. Do not reduce under a lambda.
3. `let x = e1 in e2` reduces `e1` to a value, then substitutes it into `e2` (capture-avoiding).
4. Application of `\x -> body` is β-reduction via substitution, not string replacement.
5. `map f [x, ...xs]` unfolds to `(f x) : map f xs`.
6. `fold f z [x, ...xs]` unfolds to `fold f (f z x) xs` (left fold). Arithmetic operators compute immediately when both sides are numbers.

Evaluation stops at a value, on an error, or after 400 steps (divergence guard).

## Architecture

| Path | Role |
| --- | --- |
| `src/lang/tokenize.ts` | Lexer |
| `src/lang/parse.ts` | Recursive-descent parser |
| `src/lang/ast.ts` | Expression types and constructors |
| `src/lang/eval.ts` | Small-step reduction rules |
| `src/lang/substitute.ts` | Capture-avoiding substitution |
| `src/lang/session.ts` | Immutable snapshot traces |
| `src/lang/viz.ts` | Map/fold views derived from the current AST |
| `src/lang/examples.ts` | Gallery programs |
| `src/components/` | Editor, expression, visualization, history, quiz UI |

`createSession(source)` parses once, then records every `step()` result so Previous / Next / Reset / Auto-play only move an index through snapshots.

## Known limitations

- `let` is not `letrec`; a binding is not in scope inside its own right-hand side.
- No algebraic data types, pattern matching, or type checker.
- Division uses JavaScript numbers (floats).
- Operator sections other than `(op)` are not supported.
- Strings and character literals are not in the language.
