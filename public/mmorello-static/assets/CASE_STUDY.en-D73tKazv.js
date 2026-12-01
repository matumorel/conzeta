import{It as e}from"./index-CuNUgPqY.js";var t=e({default:()=>n}),n=`# Project Finance Structurer — case study

## The problem

In Argentina, investment projects rarely fail because of a low NPV: they fail because of how they are financed. Dollar debt against peso sales that adjust late, instalments that start before the plant produces anything, a “38% rate” that costs 63% once fees, stamp duty and VAT are added, and the VAT on the investment that nobody financed. The manager compares offers in one spreadsheet per instrument, each with its own macro assumption, and mixes constant-currency cash flows with nominal rates.

## What decision it supports

Builds the cheapest mix of debt and equity that can still be repaid if the peso devalues, with DSCR, cash and currency mismatch as constraints. Horizon: years (up to 120 months).

It does not answer “does the project have a positive NPV?”. It answers “how do I finance it as cheaply as possible without being unable to pay if the dollar jumps?”.

## How to try it in 45 seconds

1. Compare the cheapest structure with the robust one: cost against probability of default.
2. Open the macro scenario, apply “Estrés cambiario” (currency stress) and see which constraint binds.
3. Switch to the grain company (“Acopio”): with dollar revenue, dollar debt is the best option again.

## Modelling decisions

- **One macro path for everything.** The project and the instruments are computed with \`macroPath\` from \`@mesa/core\`: revenue with pass-through and lag, costs by driver (inflation or the dollar), BADLAR, UVA and the exchange rate all come from the same path. NPV is measured in real dollars (each month’s cash flow at that month’s exchange rate, deflated by US inflation).
- **Debt service linear in principal.** Interest, amortisation, VAT, guarantee fees on the balance, UVA or dollar indexation and floating BADLAR are proportional to the amount borrowed. So servicing x pesos costs x times servicing one, and the structure can be set up as a linear programme. The only things that do not scale (fixed fees, the bond’s minimum ticket) use a binary variable.
- **Mixed-integer linear programming with HiGHS in a Web Worker.** Variables: amount per instrument, a binary for using it and equity per construction month. Constraints with business names: minimum cash every month, quarterly (or rolling 12-month) DSCR from the end of the ramp-up, currency mismatch, caps and tickets, an equity ceiling and no over-financing. Objective: present value at BADLAR of (debt service − net disbursement) plus the opportunity cost of equity.
- **No solution is never silent.** One family of constraints is relaxed at a time and, for DSCR, a bisection finds the best achievable value: “There is no structure with DSCR 1.25: the maximum achievable is 1.08”.
- **Robust(α).** Cash and DSCR must hold in the base case and with an additional currency jump α in the stress month; cost is measured in the base case. The frontier covers α ∈ {0, 20, 40, 60}%.
- **Monte Carlo.** 5,000 paths from \`sampleMacroPaths\` (configurable between 1,000 and 20,000), with a visible seed, in a worker that reports real progress in batches of 250. Default: DSCR < 1 in some window, or negative cash once in operation.
- **Consistency checker before the optimiser**, with the bias of each error quantified.

What the brief left open is detailed in \`docs/decisiones/financiamiento.md\` (in Spanish).

### Results with the datasets (base scenario, 5,000 paths, seed 20261201)

| Dataset       | Structure | USD debt | PV cost  | PD    |
| ------------- | --------- | -------- | -------- | ----- |
| A, Envasadora | Cheapest  | 42%      | $876 M   | 63.1% |
| A, Envasadora | Robust 40 | 10%      | $1,416 M | 16.7% |
| A, Envasadora | Bank      | 0%       | $2,263 M | 41.4% |
| B, Campo Alto | Robust 40 | 53%      | $2,051 M | 33.5% |

## What is deterministic and where a language model would fit

| Task                                           | Deterministic code                       | Where a language model would fit                               |
| ---------------------------------------------- | ---------------------------------------- | -------------------------------------------------------------- |
| Reading the bank’s offer or a bond prospectus  | Zod validation and human review          | Extract each term with a verbatim quote, page and confidence   |
| Projecting the project and the debt service    | Pure engine with tests                   | Never                                                          |
| Choosing how much to take from each instrument | Mixed-integer linear programming (HiGHS) | Never: it guarantees neither feasibility nor optimality        |
| Measuring risk                                 | Seeded Monte Carlo                       | Never                                                          |
| Explaining the decision to the board           | Figures from the results JSON            | Drafts; a validator rejects any figure that is not in the JSON |

The contracts are in \`src/domain/llmContracts.ts\` and have tests. The demo calls no model.

## Known limitations

- Income tax is computed monthly for the unlevered project: the tax shield on interest is not part of the cost.
- VAT on the investment is recovered in equal parts from start-up, without modelling actual output VAT.
- Leasing is treated as an instalment loan with a purchase option: its specific tax treatment is not modelled.
- E-cheque discounting is modelled as a revolving line with monthly interest and repayment at the end.
- Cash earns no interest; the bullet bond is covered with accumulated cash and its final payment does not enter the quarterly DSCR (it does enter cash and default).
- Menu terms are illustrative as of 01/12/2026, not offers. Companies and tax IDs are fictitious.

## What would change with real data

- A menu loaded from real offers (with the extraction contract and human review), with per-company caps and validity dates.
- Monte Carlo volatility, correlation and jumps calibrated on exchange-rate, inflation and BADLAR history.
- Price pass-through and lag estimated from the company’s sales history.
- Each contract’s actual covenants (DSCR, debt/EBITDA, debt service reserves) as their own constraints.
- Income tax with the debt tax shield and the current accelerated depreciation regime.
`;export{t as n,n as t};