import{It as e}from"./index-CuNUgPqY.js";var t=e({default:()=>n}),n=`# SME Credit File — case study

## The problem

A credit analyst receives three years of financial statements from a small business, its record in the central bank’s debtor registry and its monthly sales as declared to the tax authority, and has to propose a decision. In Argentina the job breaks in two places. First, inflation: comparing sales or margins across years in current pesos makes a company look like it is growing when it is shrinking in real terms, and mixing inflation-adjusted statements with unadjusted ones makes the ratios incomparable. Second, consistency: statements prepared for a bank can show sales far above what the company declares for tax. Today this is handled in loose spreadsheets, with no record of why the rating came out the way it did.

## What decision it supports

Decides whether to approve, condition or reject credit to a small business, with an explainable rating and a recommended limit. Horizon: months.

## How to try it in 45 seconds

1. Toggle nominal / inflation-adjusted figures for the metalworks company.
2. Switch to Distribuidora Cuatro Vientos and look at the consistency alert.
3. In “Sensibilidad”, add a bounced cheque and see how the decision changes.

## Modelling decisions

- **Constant currency.** A simplification of Argentine accounting standard RT 6: balance-sheet items are restated by CPI(latest year-end)/CPI(year-end of that year); income-statement items by CPI(latest year-end)/average CPI of the year’s 12 months. A year that was already adjusted is only brought to the latest year-end with the ratio of year-end indices: nothing is ever restated twice.
- **Consistency.** Sales in the statements (nominal, as presented) against the sum of the 12 months of sales declared for tax, extrapolated if one month is missing. More than 15% is a warning and more than 30% a red alert (strict and editable thresholds). With a red alert, the ratios that depend on reported sales score in their worst band and the file goes to committee.
- **Ratios.** EBITDA = sales + cost of sales + expenses + depreciation, adding depreciation back; net financial debt = financial debt − cash − short-term investments; days on a 365 basis. A zero denominator returns null with the reason, never Infinity.
- **Altman Z'' for emerging markets**, for information only: it does not enter the score. The 5.85 and 4.35 thresholds are flagged for verification.
- **Payment behaviour.** 6, 12 and 24-month windows counted from the latest reported period. An unpaid cheque bounced for insufficient funds is excluding; one that was later paid deducts points that are recovered over time; rejections for formal defects are informative.
- **Knock-out rules.** Classification 3 or worse in the last 6 months, unpaid bounced cheques, negative equity, an adverse audit opinion or a disclaimer.
- **Score.** 12 variables, 1,000 points, editable bands; the waterfall and the three main reasons come from the engine. Ratings A–E map to an illustrative PD.
- **Price and limit.** Minimum rate = funding cost (12-month average BADLAR from the macro scenario + spread) + PD × LGD + cost of capital × economic capital + operating cost. Limit = min(debt service capacity, N months of sales, amount requested); capacity turns the maximum instalment into principal with the \`@mesa/core\` amortisation schedule at the minimum rate.
- **Scenarios.** They combine through commutative operations (product of sales factors, sum of points, maximum classification) and are applied once, so the order does not matter.

The decisions the brief left open are in \`docs/decisiones/credito.md\` (in Spanish).

## What is deterministic and where a language model would fit

| Task                              | Deterministic code                               | Where a language model would fit                                                                                     |
| --------------------------------- | ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| Loading financial statements      | Checks on totals, signs and the balance equation | Extract each line item from a PDF with page and confidence (\`BalanceExtraction\`); anything doubtful goes to a person |
| Notes to the financial statements | Not part of the score                            | Flag contingencies with a verbatim quote (\`NotesFlag\`), for information only                                         |
| Ratios, score, limit, decision    | Pure engine with tests                           | Never                                                                                                                |
| Written credit recommendation     | Figures and decision from the engine             | Draft the text; a validator rejects any figure that is not in the JSON                                               |

The demo calls no model; the contracts are the real ones and are validated with tests.

## Known limitations

- The restatement approximates RT 6; it is not a full inflation adjustment (it does not restate item by item or compute the monetary gain or loss).
- Score, bands, PD, LGD and costs are illustrative.
- Debt service capacity uses the latest year’s EBITDA; it does not project cash flows or intra-year seasonality.
- Part of the CPI series is flagged for verification (see “Calidad de datos”).
- The query to the central bank API does not run in the browser: it goes through the site's \`/api/bcra/[cuit]\` function, which ships disabled and could not be tested against the live API from the development environment. The files use fictitious data and do not depend on it.

## What would change with real default data

- Calibrate PD by rating with the lender’s own default history (and validate discrimination with AUC / KS by cohort).
- Replace fixed bands with estimated weights (logistic regression) while keeping the explanation by variable.
- Estimate LGD by collateral type from actual recoveries.
- Connect the debtor registry and the official CPI series through APIs, with the query date recorded in each file.
`;export{t as n,n as t};