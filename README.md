# Linecheck

Which recurring charges should the team challenge first?

[Open Linecheck](https://linecheck.calebunderdown.com/) · Private preview, access required

![Linecheck overview](screenshots/overview.jpg)

## Run locally

From the repository root, run `python -m http.server 8000 --bind 127.0.0.1 --directory dist` and open http://127.0.0.1:8000/. The interface uses HTML, CSS and JavaScript without a build step. Links back to the portfolio require permission.

## Method and findings

The audit engine in `dist/audit.js` groups recurring invoice lines by month, carrier and service ID. The interface in `dist/app.js` lets reviewers check inactive services, duplicates and rate differences. Unmatched charges have no estimated savings. Dismissed items leave the projection. Credits entered from a bill stay separate from recurring estimates.

In November 2026, 26 exceptions on $72,622 of spend represent $4,318 per month in potential reductions. Start with FBR-1123 and verify its disconnect date. A full year at unchanged rates gives $51,816 before fees. The opening sample has no realized credits.

Run `node --test` with Node 20 or later. Compare the November export with `dist/audit-sample.csv`. Reloading drops imported records and decisions. Use only mock data.

## Data guide

| Field | Meaning |
| --- | --- |
| Month, Service, Carrier | Billing period and service identifiers |
| Billed USD | Charge on the invoice |
| Issue, Status | Exception category and current review decision |
| Potential monthly USD | Estimated recurring reduction before credit verification |

## Limitations

Confirm disconnect dates and termination fees before booking savings. A twelve-month projection assumes stable prices.

## Scope

Caleb Underdown developed these portfolio examples with assistance from ChatGPT Sites and Codex for implementation, synthetic data, documentation and validation. The demonstration records contain no employer, church or client data.

[Executive brief](reports/executive-brief.pdf)

![Executive report preview](screenshots/brief.png)
