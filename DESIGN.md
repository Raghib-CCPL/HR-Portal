---
name: CrescentCare HR portal (CCPL ERP design system)
description: Calm, clinical and exact. One blue, charcoal text, colour kept for state. Built to CCPL_ERP_Design_System.pdf and the Third Party Administration System.
colors:
  bg: "#f3f6fb"
  hero: "#e7eff9"
  surface: "#ffffff"
  surface-2: "#f5f8fc"
  line: "#dde6f2"
  hair: "#edf2f8"
  ink: "#121a26"
  body: "#434c58"
  mute: "#5b6573"
  accent: "#2d6fc8"
  soft: "#cfe4fb"
  soft-line: "#93b4dc"
  on-soft: "#121a26"
  bar-dim: "#c9dff7"
  track: "#eaf1f9"
  teal: "#0e6e7a"
  success: "#1e7b52"
  success-soft: "#e6f3ec"
  success-ink: "#15603f"
  warn: "#b45f1a"
  warn-soft: "#fdf1e4"
  warn-ink: "#8a4a12"
  danger: "#b0322b"
  danger-soft: "#f9e8e7"
  danger-ink: "#8a2620"
  series-a: "#2d6fc8"
  series-b: "#0f8d99"
typography:
  page-title:
    fontFamily: "Instrument Sans Variable, Instrument Sans, system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.03em"
  kpi:
    fontFamily: "Instrument Sans Variable, Instrument Sans, system-ui, sans-serif"
    fontSize: "25px"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  section:
    fontFamily: "Instrument Sans Variable, Instrument Sans, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 600
    lineHeight: "28px"
  card-title:
    fontFamily: "Instrument Sans Variable, Instrument Sans, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: "22px"
  body:
    fontFamily: "Instrument Sans Variable, Instrument Sans, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: "21px"
  sub:
    fontFamily: "Instrument Sans Variable, Instrument Sans, system-ui, sans-serif"
    fontSize: "12.5px"
    fontWeight: 400
    lineHeight: "18px"
  eyebrow:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "11px"
    fontWeight: 600
    lineHeight: "14px"
    letterSpacing: "0.1em"
  figure:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: "18px"
rounded:
  card: "18px"
  tile: "14px"
  stat: "12px"
  control: "10px"
  swatch: "3px"
  pill: "999px"
spacing:
  gutter: "28px"
  section: "28px"
  row: "24px"
  card: "22px"
  tile: "14px"
  inline: "8px"
components:
  button-primary:
    backgroundColor: "{colors.soft}"
    textColor: "{colors.on-soft}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "36px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "36px"
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "#ffffff"
    rounded: "{rounded.control}"
    height: "36px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.body}"
    rounded: "{rounded.card}"
    padding: "22px"
  tag-ok:
    backgroundColor: "{colors.success-soft}"
    textColor: "{colors.success-ink}"
    rounded: "{rounded.pill}"
  tag-warn:
    backgroundColor: "{colors.warn-soft}"
    textColor: "{colors.warn-ink}"
    rounded: "{rounded.pill}"
  tag-err:
    backgroundColor: "{colors.danger-soft}"
    textColor: "{colors.danger-ink}"
    rounded: "{rounded.pill}"
  field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "36px"
---

# Design System: CrescentCare HR portal

**Source of truth: the company's Third Party Administration System (TPA app)**, whose screens the user gave as the example on 2026-12-14, and `CCPL_ERP_Design_System.pdf` behind it. The HR portal looks like the TPA app and keeps its own content, data and words. Tokens live in `src/styles/tokens.css` (light and `[data-theme="dark"]`), the page frame in `src/styles/shell.css`, the shared pieces, dashboard and form pages in `src/styles/erp.css`, and older page styles in `components.css`, `portal.css` and `plan/`. Never use a literal colour in a screen: add a token.

## Overview

The interface is **calm, clinical and exact**: white and very light blue surfaces, charcoal text, one mid blue, and colour reserved for state. HR staff scan more than they read, so every screen opens with what needs doing (counts, then the list). This is a technical tool: no art and no illustration. The one decorative motion is on charts: they draw in once, quickly, and then stay still. A page fades in only when a different page opens; a filter, a new view or a page of a table changes in place. All of it is off under reduced motion. Efficiency of information delivery and load time outrank expression.

**Key characteristics**
- Summary before detail: a screen opens with the ribbon or attention list, then the table or form.
- State is shown in form and in words (a tag, a dot, a coloured count) and never by colour alone.
- Numbers are the content: tabular, right-aligned in tables, with their unit (`PKR 2.6M`, `PKR 3,050.00`).
- Plain operational English, sentence case, buttons are verbs, no exclamation marks, no emoji.
- The only decoration is the system's own: the brand strip, the dotted hero band and the 12% logo watermark.

## Colors

Light and dark values for every token are in `src/styles/tokens.css`; the light values are the PDF's; the dark ones were sampled from the TPA app.

- **Ground:** `bg` for pages, `hero` for the header band, `surface` for cards, tables and menus, `surface-2` for sunken areas inside a card, `line` for card borders, `hair` for table rows.
- **Text:** `ink` for headings, figures and names; `body` for running text; `mute` for labels, notes and axes. All three meet 4.5:1 on `bg`, `surface`, `surface-2` and `hero`.
- **`accent`** is the only mid blue: primary data series, progress fills, focus, link text (`accent-ink`).
- **The primary button and the selected segment use `soft` with `on-soft` text.** There is no saturated blue button.
- **State comes in threes** (mark, tint, text on the tint): `success`, `warn`, `danger`. Use the tint and ink pair for tags and banners, the mark for dots and bars. `teal` is the Claims section colour.
- **Data:** two-series charts use `series-a` and `series-b`; bars use `accent` for the peak and `bar-dim` for the rest; shares use the `r1`...`r6` ramp; claims breakdowns use `tm1`...`tm6`. On the Overview dashboard one colour means one thing on every card, in both themes: claim status uses `st-paid`, `st-appr`, `st-proc`, `st-docs`, `st-rej`; policies use `pol-fam`, `pol-par`, `pol-opd`; gender uses `g-men`, `g-women`, `g-other` (prefer not to say); premium against claims paid uses `series-a` and `st-paid`. The two premium charts plot policy years from a dummy history (`HIST` in `src/data/seed.js`) plus the live current year; the Period filter does not apply to them. Endorsement statuses reuse the claim status colours for the same meaning (endorsed = paid, being reviewed = being processed, information needed = documents pending, rejected = rejected). Most are aliases of the series and state tokens; only `st-proc` has its own light and dark values.

**The Never A Literal Rule.** If a colour is missing, add a token to `tokens.css`. Additions so far: `--scrim` (the modal dim), `--on-tip`, and the dashboard series tokens above (`--st-*`, `--pol-*`, `--g-*`).

**The Words Beside Colour Rule.** Every tag, dot and bar says what it means. Colour supports the word.

## Typography

Two families: **Instrument Sans** (`sans`) for everything people read, and **IBM Plex Mono** (`mono`) for eyebrows, table headers, figures in tables, IDs, deltas and counts. Both load from Google Fonts.

- `page-title` 32px (fluid down to 24px), 600, -0.03em: the greeting and the title of every screen's hero band.
- `kpi` 25px for the ribbon; `stat` 24px for stat tiles and the billed/approved figures; `section` 22px with a mono blue number (01, 02) and a hairline; `card-title` 15px/22px with a `sub` line (12.5px, `mute`) under it.
- `body` 14/21, lists and fields 13/18, notes 12/16. Nothing under 11px.
- `eyebrow`: mono 11px, uppercase, 0.1em tracking, `mute`. Write them in sentence case in code; CSS uppercases them.
- All figures use tabular numerals.

## Layout

- Page gutter 28px (16px under 640px); 28px between sections, 24px between cards, 22px inside a card, 14px between tiles inside a card.
- **Screens fill the full width.** No `max-width` on the content column: widening the window widens cards, never margins.
- Card rows use container queries (`cc-view` is the container, `cc-row3` the row): three across, then two with the odd card spanning the row, then one. A row never leaves a card alone beside empty space.
- **Tables run edge to edge across their card (`cc-table-wrap`) and scroll sideways inside it; the page never scrolls sideways.** The Status column comes second on the claim tables so it stays visible on a phone.
- The dashboard's key figures are 6 by 2 with hairlines, then 3 across, then 2 on a phone. They overlap the hero band's bottom edge.

**The Page Frame.** A 3px red, green and navy strip, then a white header (logo, "CrescentCare HR Portal", search, light or dark, notifications, user chip), then the section **tabs** (the open one in bold with a blue line under it). A section with saved views has a white **side menu**, 240px, with mono group labels; the open view is a `soft` block. The views and their addresses are in `src/components/sections.ts`. The menu folds to a 64px icon strip (remembered); under 1024px it is a drawer opened from the header. On a phone only the tabs stay in view while scrolling and the search has its own row.

**The Order of a List Page.** Hero band (trail, title, one line, actions on the right) → filter card (labels above bordered selects) → one card of key figures → table card with the count and page arrows at its top right and an Open button on each row. Detail pages put the status beside the title and "Back to list" on the right.

**The Dashboard.** The hero band holds the live time, the filters, the greeting, four small cards and the money chart; then the twelve key figures, Needs your attention in three groups, section 01 Claims and section 02 Cover and requests.

**Request forms are pages** (`/new-endorsement`, `/new-revision`), not dialogs: numbered steps, a titled card for each part, and a send bar at the bottom. Leaving a half-filled form asks first.

**Sign-in.** Two columns: the dotted hero ground with the brand, the headline and what the portal does, and the form on white. On narrow screens the left side becomes a short header.

## Elevation & Depth

Cards are `surface` with a 1px `line` border and `shadow-card`. There is no hover lift in this portal. The KPI ribbon uses `shadow-ribbon`. Floating layers (menus, modals, toasts) use `shadow-card` / `shadow-hover`. Dark mode swaps the shadows for the PDF's inset-highlight versions.

## Shapes

Cards and the ribbon 18px; sunken groups inside a card 14px; stat tiles and banners 12px; buttons, inputs, selects and header icon buttons 10px; tags, deltas, the segmented control, progress bars and badges are full pills; legend swatches 3px. Chart bars have a rounded top (8px 8px 2px 2px) and a maximum width of 40px.

## Components

All 21 components in the PDF are available as `cc-` classes. In use here:

- **AppHeader, Tabs, Search, SideNav, HeroBand, FilterCard, Stepper, KpiRibbon, AttentionList, Card and CardRow, DataTable, Tag, Banner, Button (primary, secondary, icon, danger, ghost, sm), Field, SegmentedControl, StatTile, ProgressBar, BarChart, Modal, EmptyState.**
- **Button.** Primary is `soft` with `on-soft` text, one per area. Labels are verbs that say what happens ("Export", "Send back to maker"). Disabled buttons stay visible on `surface-2` with `grey` text; say why nearby.
- **DataTable.** Mono uppercase headers on `surface-2`; figures mono, tabular and right-aligned; names left in sans 600 `ink`; status as a Tag. Money is `PKR` short in cards (`PKR 2.6M`) and full with two decimals in tables (`3,050.00`, with the unit in the header). Empty state is one sentence in the table body.
- **Tag.** A word on a tone: success, warn, danger, neutral, info. Never colour alone.
- **Modal.** For confirmations and short looks (a family's limits); a request form is a page. Primary on the right, Cancel beside it; Esc and the close button dismiss; **focus is trapped and returns to the trigger.**
- **Charts.** Draw to scale at the card's real width with one axis, 11px mono `mute` labels, labelled values only where reached. Two series over time are lines (2.5px) with a soft area and the last point ringed; ranked shares are ProgressBar rows. On a narrow card, drop every other label.
- **EmptyState / loading.** A sentence in the card, or `cc-skel` bars; never a blank card.

## Do's and Don'ts

### Do:
- **Do** build every screen from the tokens and `cc-` components; add a token if a colour is missing.
- **Do** open each screen with what needs doing, then the list.
- **Do** set numbers in tabular mono, right-aligned in tables, with their unit.
- **Do** say what is wrong and what to do ("PKR 18.8M is past due on 31 invoices. The oldest is 104 days.").
- **Do** keep a visible 2px focus outline on every interactive element, name every control, and respect `prefers-reduced-motion`.

### Don't:
- **Don't** add art, illustrations, emoji or decorative animation beyond the chart draw-in, and never a looping one. This is a technical tool.
- **Don't** use a saturated blue button, a second brand colour, or colour without a word.
- **Don't** nest cards: group inside a card with sunken tiles.
- **Don't** put a `max-width` on the content column, and don't let the page scroll sideways.
- **Don't** use a literal hex in a screen or in JavaScript.
