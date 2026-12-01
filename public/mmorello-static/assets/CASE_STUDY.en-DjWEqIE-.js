import{It as e}from"./index-CuNUgPqY.js";var t=e({default:()=>n}),n=`# Bank Reconciliation — case study

## The problem

Every month, every Argentine small business reconciles its current accounts: it matches the bank statement against the ERP cash book and explains every difference. It is almost always done by hand in a spreadsheet, and the problems repeat:

- a deposit of several e-cheques arrives at the bank as a single movement and in the books as three receipts;
- a tax payment (VEP) is recorded once and debited by the bank in two parts;
- dozens of fees, VAT on fees, bank debit and credit tax and gross income withholdings that nobody recorded;
- the Law 25,413 tax charged on a transfer between the company's own accounts, which is exempt, and never claimed back;
- unidentified receipts, duplicate bank debits, receipts entered twice and payments entered with two digits swapped;
- own cheques and e-cheques still "outstanding" months after their presentation period expired.

The result is a reconciliation that does not close, or closes with a "sundry differences" line nobody can explain.

## What decision it supports

Decides what to do with each difference of the month: what gets recorded (and with which journal entry), what is claimed from the bank, what is asked of the customer or supplier and what stays in transit. Items in transit with an expected date (outstanding cheques, deposits in transit) are passed on to the Integrated Treasury. Horizon: days (month-end and the following business days).

## How to try it in 45 seconds

1. Look at the reconciliation statement: the adjusted bank balance and the adjusted book balance match.
2. In Pendientes, open Cuatro Vientos' unidentified receipt: it adds up exactly to two open invoices.
3. Switch to bank 2 and find the payment entered with two digits swapped.

## Modelling decisions

- **Rule-based classification.** Bank-only movements matched by a regular expression (fees, VAT on fees, Law 25,413 tax, SIRCREB withholdings, interest) are expenses or income to be recorded, each with its ledger account. The first matching rule wins; VAT comes before fees.
- **Bank debit and credit tax check.** Recomputed day by day at 0.6% on the day's debits and credits, excluding the charges themselves and transfers between own accounts (exempt). A difference from what was charged, with an exempt transfer that day, is a claim to the bank.
- **Match candidates.** Exact one-to-one (same amount, within the date window), grouped (one against two or three on the other side adding up exactly) and approximate (same tax ID, difference up to ARS 2,000). For cheques and e-cheques the window runs from the payment date to the end of the presentation period. Each candidate has a score: exact beats grouped, grouped beats approximate; distant dates subtract and a reference naming the voucher adds.
- **Optimal matching with integer programming.** Choosing which candidates to accept is a set-packing problem: one binary per candidate, each movement in at most one match, maximise total score. Solved with HiGHS in a Web Worker. A greedy rule is not enough: a deposit of three e-cheques can compete with a one-to-one match of one of them.
- **Explained items.** Whatever did not match is explained item by item using the reconciliation identity (bank + Σ unmatched book items = books + Σ unmatched bank items + Σ differences). Errors are moved to the side that must correct them: a duplicate bank debit adjusts the bank; a duplicate entry and a transposition adjust the books. A transposition is recognised by a difference that is a multiple of 9 with the same digits.
- **Reconciliation statement and entries.** The statement is the classic two-column one (adjusted bank against adjusted books). Suggested entries bring the books to the reconciled balance: one per expense account with the month's total, and one for each other book-side item.
- **Integration.** The tool publishes \`conciliacion.partidas\` to the workspace (\`PartidasConciliacion\` from \`@mesa/core\`), with the balances and the \`CashFlowItem\`s for outstanding cheques (firm outflow) and deposits in transit (estimated inflow). The Treasury can incorporate them when the tax ID matches.

Anything the brief did not specify is in \`docs/decisiones/conciliacion.md\`.

## What is deterministic and what an LLM would do

| Task                                | Deterministic code                                                    | Where an LLM would fit                                      |
| ----------------------------------- | --------------------------------------------------------------------- | ----------------------------------------------------------- |
| Read a PDF bank statement           | Zod and the running balance line by line; doubtful lines go to review | Extracts each line with a verbatim quote and confidence     |
| Classify fees and taxes             | Versioned regular-expression rules                                    | Proposes a rule for a new description; a person approves it |
| Choose the matches                  | Integer programming with HiGHS                                        | Never                                                       |
| Build the statement and the entries | Pure engine with tests                                                | Never                                                       |
| Draft the claim to the bank         | Figures from the item                                                 | Drafts; a validator rejects figures not in the item         |

The contracts live in \`src/domain/llmContracts.ts\`, tested against the examples. The running balance is a check a model cannot fake: if a line does not follow from the previous one, the whole page goes back to review. The demo calls no model, and the tool does not connect to banks or post entries.

## Known limitations

- The rules recognise descriptions from two fictitious banks; each real bank needs its own rule set.
- The SIRCREB withholding is taken as debited by the bank: its rate depends on each taxpayer's registry entry and is not recomputed.
- Groups are capped at three movements per side and approximate matches require the same tax ID, to bound the combinations.
- The 30-day presentation period is the general one from the cheque law; it is flagged for verification for e-cheques.
- An unpaid payment or uncredited receipt outside the transit window asks for review: the tool does not guess whether the books or the bank are wrong.

## What would change with real data

- The statement read from the bank's PDF or file through the extraction contract, and the cash book exported from the ERP.
- One rule set per bank, with new proposals approved by a person and versioned.
- Open invoices taken from the customer ledger, to apply unidentified receipts.
- Approved entries sent to the ERP through its interface, always after review.
`;export{t as n,n as t};