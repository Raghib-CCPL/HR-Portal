# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React 19 with Vite, plain CSS and JavaScript; no router, chart or UI libraries. `npm run dev` to work on it, `npm run build` for `dist/`, `npm test` for the data and validation rules. `src/data/` holds the demo data and business rules, `src/pages/` one file per screen, `src/forms/` the two request forms, `src/components/` the shell, UI pieces and SVG charts, `src/styles/` the tokens and CSS.

## Users

HR staff at client companies that buy health cover from CrescentCare (the prototype uses "Acme Textiles Ltd" as the demo client). They are not clinical people. Their job is claims follow-up: tracking claim status, utilization and reimbursements, handling employee endorsements and claim revisions, and getting the forms employees need. They also track member diagnoses and use them to spot likely workplace health problems.

## Product Purpose

An HR portal on CrescentCare health insurance. It lets a client company's HR team see who the policy has looked after, follow every claim (cashless/pre-auth and reimbursement), watch policy utilization, and act on requests, without calling the insurer. It also turns claim diagnoses into workplace-health insight. Success is HR answering "where is this claim?", "how is our policy being used?" and "is something at work making people ill?" on their own.

## Positioning

Three things a generic insurer dashboard does not offer together: a plain-language view of claims, real-time utilization and cashless/reimbursement tracking in one place, and diagnosis-driven alerts that point HR to likely workplace causes. Bank details are never shown to HR (see Capabilities and Constraints for diagnoses).

## Operating Context

Corporate HR departments managing a group policy year (the prototype shows 1 Apr 2026 to 31 Mar 2027). Workflows seen in the prototype: sign in with company code, email and password; overview with KPIs and attention items; claims; insured members; policy; reports and analysis; requests (endorsements, benefit/claim revisions). Dark mode and a theme toggle are supported.

## Capabilities and Constraints

- **Diagnoses are visible to HR.** HR can track member diagnoses. Diagnoses are classified with ICD codes (the prototype uses ICD-10 grouped into plain-language causes, e.g. "Chest and breathing").
- **Workplace-cause alerts.** The app uses diagnosis data to alert HR to likely workplace causes. Example: if most employees have respiratory diagnoses while their families are unaffected, that suggests a workplace problem. The employee-versus-family comparison is a core signal.
- **Part of a larger system.** This is the client/HR portal; a separate provider (hospital) portal exists. The provider creates the diagnosis and attaches it to the claim. The claim then moves through the whole system, and HR receives the diagnosis only through claims, never entered by HR.
- Bank details are still never shown to HR.

- Prototype only; data is static demo data.
- **The HR portal is built strictly to `CCPL_ERP_Design_System.pdf`** (the CCPL ERP design system). Where an existing component contradicts it, the component goes.
- **This is a technical tool: no art and no illustrations; the only decorative motion is on charts** (they draw in, then carry a slow highlight; off under reduced motion). Efficiency of information delivery and load time come first. Only the system's own static brand parts are allowed (the dotted hero band and the faint logo watermark).
- Charts are SVG components in `src/components/charts.jsx`, drawn at the card's real pixel width.
- Must keep working in dark mode and with `prefers-reduced-motion`.
- Amounts are in PKR. Terminology: policy, insured/lives, pre-auth (cashless), reimbursement, endorsement.
- Claim vocabulary, sentence case everywhere: **Paid**, **Being processed** (not paid or rejected yet), **Documents pending** (waiting on the employee), **Rejected**, **Pre-auth (cashless)** (the hospital is paid directly), **Reimbursement** (the employee paid first). Do not reintroduce "Requirement claims", "Outstanding", or a bare "Cashless" for these.
- Undecided: login captures no person's name, so the overview greets the company HR team; the real claims/diagnosis feed from the system is not defined; how alert thresholds are set; whether any diagnosis categories need extra protection (e.g. sensitive conditions) or consent rules.
- Prototype diagnosis data is dummy: ICD-10 codes are assigned from claim numbers; real codes will come from the provider portal's claim diagnoses.
- The sign-in copy states the privacy rule: HR sees the diagnosis on each claim, including who it is for; bank details are never shown. Workplace comparisons use grouped counts, and causes with fewer than 5 claims are not compared.

## Brand Commitments

The CrescentCare name and logo (`assets/crescentcare-mark.png`, 38px in the header, 8% watermark on the hero band) and the CCPL ERP design system are binding: Instrument Sans and IBM Plex Mono, one mid blue (`accent`) with charcoal text, colour reserved for state, teal for claims. There is no illustration or other art.

## Evidence on Hand

The prototype in this folder and `CCPL_ERP_Design_System.pdf`. The ERP's own `tokens.json`, `bundle.css` and logo files are not in this repo: tokens were transcribed from the PDF, so swap the originals in if they differ. No real customer data exists; do not fabricate any.

## Product Principles

- Plain language over insurance jargon; HR is not a clinical audience.
- Diagnoses reach HR only through claims and ICD classification, and are visible on individual claims. Use them to find workplace patterns, not to single people out. Bank details are never surfaced.
- Every number links to the claims behind it. Alerts say what the data shows and what to check, without overclaiming a cause.
- Information first and fast: summary before detail, numbers in tabular mono, nothing decorative, nothing that delays the work.
- Follow the CCPL ERP design system exactly; add a token rather than a literal value.

## Accessibility & Inclusion

Dark mode and reduced-motion support are required. State is shown by a word plus a tint or mark, never colour alone. Every control has a name and a visible 2px focus outline; modals trap focus and return it to the trigger.
