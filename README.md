# QA Task Credit Samadhan
# Loan EMI Calculator (React)
#Website: https://qa-task-credit-samadhan.vercel.app/

A lightweight, reusable React component that calculates Monthly EMI and Total Interest Payable in real time with input validation.

## Features
- **Real-Time Calculation:** Dynamically computes Monthly EMI, Total Interest, and Total Payable Amount as inputs change.
- **Input Validation & Boundary Handling:**
  - Prevents negative or zero values for loan amount and tenure.
  - Caps maximum bounds (₹10 Cr loan, 50% interest, 40-year tenure) to prevent overflow/unrealistic inputs.
  - Handles `0%` interest rate gracefully without division-by-zero (`NaN`) errors.
- **Indian Currency Formatting:** Formats outputs using `en-IN` locale (`₹`).
- **QA-Ready Selectors:** Includes `data-testid` attributes on inputs and output containers for automated E2E testing (Playwright/Cypress).

## Formula Used
`EMI = [P × r × (1 + r)^n] / [(1 + r)^n - 1]`
- `P` = Principal Loan Amount
- `r` = Monthly Interest Rate (`Annual Rate / 12 / 100`)
- `n` = Tenure in Months (`Years × 12`)

## How to Run Locally
1. Clone the repository: `git clone <https://github.com/Saggy2020/QA-Task-Credit-Samadhan>`
2. Install dependencies: `npm install`
3. Start the dev server: `npm run dev`
