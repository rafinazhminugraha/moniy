# Moniy

A savings calculator: how much you need to save each month to reach a target amount, given an annual return and an investment period.

Live: https://moniy.vercel.app

## Features

- **Chart** view (contributions vs. balance; hover or tap for any year) and **Table** view (year-by-year breakdown).
- Every value has a slider and a box to type the exact number. Units stay next to the box, so you type only the number: target in billions (`24`, `1.5`, `0.5`; 0.001 to 1,000), annual return in percent (`6.25`; 0 to 20), period in whole years (1 to 50). A decimal comma (`24,5`) works too, so phone keypads in any locale are fine.
- Links shared earlier still open with their values (`/?t=4B&r=16.1&y=20` or `?target=…&rate=…&years=…`); the address bar then stays clean.
- Responsive layout capped at 880px wide, and it follows the device's light or dark theme.
- iOS-style type: Apple's SF Pro on Safari and iOS, and Inter (its closest open look-alike, bundled with the app) everywhere else.

## The math

Fixed deposit `P` at the end of each month, monthly rate `r = annual return / 12`, `n = years × 12`:

```
P = Target × r / ((1 + r)^n − 1)      (when r = 0: P = Target / n)
```

- `(1 + r)^n − 1` is computed as `expm1(n · log1p(r))` so it stays precise for very small rates.
- `P` is rounded **up** to a whole rupiah, so the amount shown is what you actually deposit and the final balance never ends below the target.
- In every table row, `Total Contributions + Accumulated Returns = Total Balance` holds exactly.

Taxes, fees and inflation are not included. For illustration only, not financial advice.

## Research

- [Calculator inputs research (Nov 30, 2026)](docs/research/2026-11-30-calculator-inputs.md): which factors change the monthly amount (tax per instrument in Indonesia, fees, inflation, starting balance, rising deposits), the recommended inputs, the full math and worked test cases. Written in Indonesian; sources and dates are listed in the document.

## Development

Requires Node 22.12+ (Node 24 recommended). Use npm 11 or later for `npm install`: npm 10 has a resolver bug with Vitest's peer dependencies (`npm ci` works on either).

```bash
npm install
```

```bash
npm run dev
```

```bash
npm test
```

```bash
npm run build
```

`npm run build` type-checks (`tsc --noEmit`) and then builds to `dist/`.

## Project structure

```
src/
  lib/                    Pure logic, unit-tested with Vitest
    finance.ts            Savings plan math
    format.ts             Number formatting and amount parsing
    savingsInputs.ts      Input limits, normalization, share links
    scales.ts             Log-scale target slider and chart axes
  components/             Reusable UI (chart, table, slider, toggle, share button)
  hooks/                  React hooks
  pages/                  One component per tool (SavingsCalculator)
  styles/global.css       Theme tokens and base layout
```

To add a new tool, put its logic in `src/lib` with tests and its page in `src/pages`, then render it from `App.tsx` (add a router once there is more than one page).

## Deployment

Hosted on Vercel. Every push to `main` deploys automatically (see `vercel.json`).
