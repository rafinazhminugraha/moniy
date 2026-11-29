# Moniy

A savings calculator: how much you need to save each month to reach a target amount, given an annual return and an investment period.

Live: https://moniy.vercel.app

## Features

- Move the sliders or type the numbers; the answer is the monthly amount to save, already including everything you set.
- **Goal in today's prices** (on by default): the goal is raised by inflation (3% a year by default), so it still buys the same things when you reach it.
- **Already saved** and a **yearly increase in saving** (for example when your salary goes up).
- **Where you'll invest**: a preset per investment type (mutual fund, time deposit, government or corporate bonds, stocks, gold, P2P lending, crypto) fills the tax and exit cost Indonesian rules set for it. Presets live in `src/lib/instruments.ts` with their legal basis and date.
- **Advanced**: inflation, tax on returns, yearly fees (only those not already in the return), exit cost, and whether the return is compound growth (fund returns) or a simple rate (deposits, bonds). Changing tax or exit cost by hand switches the preset to Custom.
- **Chart** (deposits, balance and the goal; switch to today's money) and **Table** (year by year; extra columns appear only when they apply).
- Typed boxes take only the number; the unit stays beside the box. A decimal comma (`24,5`) works too, so phone keypads in any locale are fine. Invalid entries are undone with a message.
- Links shared earlier still open with their values and the model they were made with (`/?t=4B&r=16.1&y=20` or `?target=…&rate=…&years=…`).
- Responsive layout capped at 880px wide; follows the device's light or dark theme.
- iOS-style type: Apple's SF Pro on Safari and iOS, and Inter (its closest open look-alike, bundled with the app) everywhere else.

## The math

Month by month, with the deposit at the end of each month (`src/lib/finance.ts`):

```
balance = balance + return - tax on the return - fees + deposit
```

- Monthly return `r = (1 + R)^(1/12) - 1` for compound growth, or `R / 12` for a simple rate.
- The goal is raised by inflation when it is in today's prices; the balance needed is `goal / (1 - exit cost)`.
- The final balance is linear in the deposit, so two runs give the exact deposit, rounded **up** to the whole rupiah (the smallest whole amount that reaches the goal). Deposits that rise each year are rounded up too.
- In every table row, `deposited + returns - tax - fees = balance` holds to the rupiah.
- The test cases from the research (section 7) are unit tests in `src/lib/finance.test.ts`.

Assumes the same return every year. For illustration only, not financial advice.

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

```bash
npm run test:e2e
```

Runs the browser suite in `e2e/` (Playwright) against the production build on a desktop and a phone screen: the research scenarios typed through the form, typing rules, presets, the table and the chart. The first time, install a browser with `npx playwright install chromium`.

## Project structure

```
src/
  lib/                    Pure logic, unit-tested with Vitest
    finance.ts            Savings plan math (the research model)
    instruments.ts        Investment presets: tax and exit cost, with legal basis and date
    savingsInputs.ts      Inputs: defaults, limits, normalization, old links
    numberInput.ts        Parsing typed numbers (decimal comma, units)
    format.ts             Number formatting
    scales.ts             Log-scale goal slider and chart axes
  components/             Reusable UI (chart, table, slider and typed fields, switch, toggle)
  hooks/                  React hooks
  pages/                  One component per tool (SavingsCalculator)
  styles/global.css       Theme tokens and base layout
```

To add a new tool, put its logic in `src/lib` with tests and its page in `src/pages`, then render it from `App.tsx` (add a router once there is more than one page).

## Deployment

Hosted on Vercel. Every push to `main` deploys automatically (see `vercel.json`).
