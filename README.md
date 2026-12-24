# 1-Page CVR & Interim Valuation

A lightweight, local-first **Cost Value Reconciliation (CVR)**, **Variation Register**, and **Interim Valuation** web app built for UK Quantity Surveyors.

## Features

- **Local-First & Zero Signup**: All projects, trade packages, and variations persist automatically in browser `localStorage` via Zustand. Ships with realistic UK construction sample projects on first load.
- **Exact Integer-Pence GBP Math**: All monetary values are stored in integer pence and percentages in basis points (`bps`) to avoid IEEE-754 floating-point errors. Supports shorthand entry (`12.5k`, `1.2m`) and negative omissions.
- **High-Density Editable Ledger**: Spreadsheet-style inline editing with `Tab` / `Shift+Tab` and `Enter` / `Shift+Enter` keyboard navigation, arrow keys, type-to-edit, row duplicate/delete, and live auto-calculated totals (Revised Value, Gross Valuation, Forecast Final Cost, and colour-coded Variance £).
- **Slide-Out Variation Register**: Per-package drawer to add, filter, edit, and delete variations (`Pending`, `Approved`, `Rejected`). Only `Approved` variations roll into Revised Value; `Pending` items are tracked separately as Risk/Opportunity.
- **1-Page A4 Landscape Executive Snapshot & PDF Export**: Print-ready A4 landscape report combining the KPI strip, a Recharts horizontal bar chart (*Revised Value vs. Forecast Final Cost*), an Interim Valuation waterfall (*Gross Valuation → Retention → Net Valuation → Previously Certified → Net Payment Due*), and a trade summary table.
- **CSV Export**: Exports project metadata, the trade package ledger, totals, Interim Valuation waterfall, and the full Variation Register.

## Tech Stack

- **Next.js 16** (App Router) & **React 19**
- **TypeScript**
- **Tailwind CSS v4**
- **Zustand** (`persist` middleware to `localStorage`)
- **Recharts** & **Lucide React**

## Local Setup

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Verification & Production Build

```bash
npx tsc --noEmit && npm run lint && npm run build
```

## Deploying to Vercel

This project requires no environment variables or backend database. Push the repository to GitHub and import it into Vercel — Vercel auto-detects Next.js and deploys with zero extra configuration.
