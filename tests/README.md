# Golden test set — procedure

41 questions across three files in `golden/`:

| File | Topics | Count |
|---|---|---|
| `part1-fundamentals.json` | Arithmetic, order of operations, percentages, fractions, decimals, ratio, negatives, indices | 15 |
| `part2-algebra.json` | Linear/quadratic equations, inequalities, simultaneous equations, manipulation, sequences, absolute value | 14 |
| `part3-geometry-calc.json` | Surds, geometry, trigonometry, differentiation/integration, graphs, word problems | 12 |

Acceptance target: ≥30 questions with known correct answers.

## Validate structure

```
npm run test:golden
```

Checks JSON validity, required fields, unique ids, ≥2 keyPoints per question, and minimum 30 questions.

## Manual spot check (run after every prompt change)

1. `npm run dev`, open the app.
2. For each question: paste it in **Type or paste**, confirm, solve.
3. Compare against the entry:
   - `finalAnswer` matches `expectedAnswer` (equivalent forms accepted, e.g. `x=6` vs `x = 6`).
   - Steps cover every item in `keyPoints`.
   - Each step has a non-empty **why**.
   - Concept summary present and correct.
4. Record failures: question id → what was wrong (wrong answer / missing step / bad explanation).
5. Fix `lib/tutor.ts` prompt, re-run only the failed questions, then re-run the full set before any release.

## Pass bar

- 100% correct `finalAnswer` on all 41 (math errors are not tolerable).
- ≥95% keyPoints coverage across steps.
- Zero non-maths drift.
