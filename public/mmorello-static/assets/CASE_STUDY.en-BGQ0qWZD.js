import{It as e}from"./index-CuNUgPqY.js";var t=e({default:()=>n}),n=`# Integrated Treasury — case study

## The problem

The treasury of an Argentine small business makes four interdependent decisions separately and by eye: where to invest surpluses, how to cover shortfalls, whether to hedge dollar payments and receipts, and how much liquidity that hedge requires if the market moves against it. The usual mistakes are always the same:

- a fixed-term deposit that matures a few days after a critical payment;
- e-cheques from drawers already in poor standing, counted as if they were cash;
- buying dollars today without comparing it with the synthetic alternative (pesos invested plus a futures contract);
- hedging with futures without planning for the daily margin calls that ask for pesos before collections arrive if the dollar moves against the position.

## What decision it supports

Decides what to do with the next 13 weeks of cash: where to invest, how to cover shortfalls, whether to hedge dollar exposure and how much liquidity that hedge requires. Horizon: weeks (13, with a daily engine on business days).

## How to try it in 45 seconds

1. Look at the conflict between the fixed-term deposit and the import payment, and how the plan solves it.
2. In “Dólar y cobertura”, compare buying MEP dollars today with pesos plus a futures contract.
3. Switch to the grain company (“Acopio”) and apply a +15% dollar jump: without a margin buffer, the plan breaks.

## Modelling decisions

- **Base position with no decisions.** Opening balances, cash flows (with the haircut on estimates, or in conservative mode), maturities in the portfolio, e-cheques (with their collection risk) and debt service, business day by business day with the \`@mesa/core\` calendar. A critical payment falling on a non-business day is brought forward; a receipt is pushed back. The surplus window from day d to T is min(balance_k − minimum) for k in [d, T].
- **Optimal plan by linear programming**, an adaptation of Orgler’s cash management model (Y. E. Orgler, “An Unequal-Period Model for Cash Management Decisions”, _Management Science_ 16(2), 1969, and _Cash Management: Methods and Models_, 1970). Daily variables: placements by instrument and start day (1, 7, 14 and 30-day repos, fixed-term deposits, LECAP bills), money market and T+1 fund holdings, overdraft, repo borrowing with its haircut, MEP purchases and sales, and binaries to discount each eligible e-cheque and to break a fixed-term deposit if policy allows it. Constraints: daily balance in pesos and in dollars, minimum balance (plus the buffer, if active), fixed critical payments, futures limits and margins. Objective: net wealth at the end of the horizon, with dollars valued at the MEP bid of the base path from \`macroPath\`. Solved with HiGHS in a Web Worker.
- **Infeasible is never a silent error.** Every day has a shortfall variable with a high penalty: if the plan does not close, it reports how much is missing each day and the extra source that would be needed.
- **Dollar exposure and hedging.** For each weekly dollar exposure (net of that week’s dollar receipts and payments) three options are compared in today’s pesos: MEP today (with fees and the opportunity cost of the pesos), unhedged (expected value on the base path and an adverse percentile over 2,000 \`sampleDailyFx\` paths) and pesos invested plus a future (present value plus the cost of the initial margin tied up). Each future shows its implied rate (\`impliedRate\`), the break-even devaluation and the comparison with the best peso investment. Dollar receipts follow the reverse logic: sell futures.
- **Margins.** Daily variation margin = Δprice × contracts × 1,000. The futures price converges to spot at expiry; a dollar jump shifts the curve in parallel (in percentage terms). The buffer is the 95th percentile of the peak cumulative margin across 2,000 paths with a visible seed; when active, it is added to the minimum balance.
- **Stress test.** Decisions before the jump stay fixed (they have already been taken); from that day the plan is re-optimised with the margins the jump calls for and the minimum balance without the buffer. This shows whether the starting plan holds up.
- **E-cheques.** Discountable if the drawer’s central bank classification is acceptable, it has no unpaid bounced cheques, its rating is not E, it pays in 360 days or less and it is not a duplicate. Rate by tier (A–B, C, D). A drawer classified 3 or worse moves to an estimated collection with the policy haircut.
- **Integration.** Drawer risk comes from the Credit File workspace, otherwise from an imported JSON, otherwise from the dataset’s manual data. The Structurer’s debt service is included if the tax ID matches; otherwise the dataset’s default schedule is used and labelled as such. Outstanding cheques and deposits in transit from the Bank Reconciliation are added to the position when the tax ID matches, the reconciliation closed and the user incorporates them.

What the brief left open is detailed in \`docs/decisiones/tesoreria.md\` (in Spanish).

## What is deterministic and where a language model would fit

| Task                                                 | Deterministic code                               | Where a language model would fit                             |
| ---------------------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------ |
| Reading bank notices, trade confirmations and emails | Zod validation; anything doubtful goes to review | Extracts each movement with a verbatim quote and confidence  |
| Building the daily position and dollar exposures     | Pure engine with tests                           | Never                                                        |
| Sizing the margin buffer                             | Simulation with a visible seed                   | Never                                                        |
| Deciding where to invest, borrow and hedge           | Linear programming with HiGHS and policy rules   | Never                                                        |
| Commenting on the daily report                       | Figures from the plan JSON                       | Drafts; a validator rejects figures that are not in the plan |

The contracts are in \`src/domain/llmContracts.ts\`, with tests against the examples. The demo calls no model, and the tool neither executes orders nor connects to banks or brokers.

## Known limitations

- A single base path for the plan: dollar uncertainty enters through the buffer and the stress test, not through a stochastic plan.
- Rates are fixed over the horizon (except in the rate scenario).
- The overdraft uses a simple daily nominal rate, without fixed charges or tiered agreements.
- The futures price follows a rule of geometric convergence to spot: changes in the implied rate are not modelled.
- Fixed-term deposits and LECAP bills have no secondary market in the model (the LECAP held is kept to maturity).
- The futures contract specifications that could not be confirmed in A3 Mercados’ documentation are flagged for verification.

## What would change with real data

- Rates and prices for the day from a market source, with date and time.
- Bank statements and broker reports read with the extraction contract and reconciled against the position.
- Initial margin and the futures rulebook taken from A3 Mercados and Argentina Clearing on each run.
- Daily dollar volatility calibrated on the history of MEP and futures prices.
- Holidays and non-working days confirmed against each year’s official calendar.
`;export{t as n,n as t};