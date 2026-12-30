---
name: "BriefReady"
description: "Crisp monochrome-and-emerald dual-portal SaaS design system unifying BriefReady's public analyzer, Client Workspace, and Freelancer Hub with full light and dark mode parity."
---

## Overview

BriefReady is a structured, high-trust workspace where vague client messages become verified project briefs, negotiated agreements, and tracked deliverables. The interface pairs precision editorial typography with an authoritative monochrome-and-emerald palette—clean paper-white surfaces in light mode and deep obsidian-neutral surfaces in dark mode—so both clients and freelancers can scan complex scopes, role locks, and Kanban execution without visual fatigue.

The aesthetic blends **Minimalism** and **Modern Technical SaaS**: generous whitespace, hairline low-contrast outlines instead of heavy drop shadows, tabular monospace figures for budgets and deadlines, and emerald reserved strictly for verified states, primary actions, and active progress.

## Colors

The palette is anchored by an emerald primary (`#006948` in light mode, `#68DBA9` in dark mode) paired with crisp monochrome neutrals (`#FCF8F9` / `#FFFFFF` in light mode, `#131314` / `#0E0E0F` in dark mode). Both the Client Workspace and Freelancer Hub share this unified token system.

- **Primary (Emerald):** Signals verified briefs, approved scopes, and primary calls to action.
- **Neutrals:** Deep obsidian and crisp off-white surfaces create clear tonal hierarchy without pure `#000000` halation in dark mode.
- **Semantic Status:** `confirmed` (emerald), `unclear` (amber), and `missing` (crimson) are paired with high-contrast container tints for Brief Verification rows, 3-strike Trust & Safety gauges, and role-lock indicators. Never use semantic colors decoratively.

```yaml
colors:
  emerald-brand: "#059669"
  emerald-bright: "#10B981"
  light:
    primary: "#006948"
    on-primary: "#FFFFFF"
    primary-container: "#00855D"
    on-primary-container: "#F5FFF7"
    secondary: "#3E6753"
    on-secondary: "#FFFFFF"
    secondary-container: "#C0EDD3"
    on-secondary-container: "#0C3726"
    tertiary: "#9B3E3B"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#FFDAD7"
    on-tertiary-container: "#410004"
    warning: "#92400E"
    on-warning: "#FFFFFF"
    warning-container: "#FEF3C7"
    on-warning-container: "#78350F"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#FCF8F9"
    on-background: "#1C1B1C"
    surface: "#FCF8F9"
    surface-dim: "#DCD9DA"
    surface-bright: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F6F3F4"
    surface-container: "#F0EDEE"
    surface-container-high: "#EBE7E8"
    surface-container-highest: "#E5E2E3"
    on-surface: "#1C1B1C"
    surface-variant: "#D8E6DC"
    on-surface-variant: "#3D4A42"
    outline: "#6D7A72"
    outline-variant: "#BCCAC0"
    inverse-surface: "#313031"
    inverse-on-surface: "#F3F0F1"
    inverse-primary: "#68DBA9"
  dark:
    primary: "#68DBA9"
    on-primary: "#003825"
    primary-container: "#25A475"
    on-primary-container: "#002114"
    secondary: "#A4D0B8"
    on-secondary: "#0C3726"
    secondary-container: "#28513E"
    on-secondary-container: "#C0EDD3"
    tertiary: "#FFB3AE"
    on-tertiary: "#601214"
    tertiary-container: "#7F2928"
    on-tertiary-container: "#FFDAD7"
    warning: "#FCD34D"
    on-warning: "#451A03"
    warning-container: "#78350F"
    on-warning-container: "#FEF3C7"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#131314"
    on-background: "#E5E2E3"
    surface: "#131314"
    surface-dim: "#0E0E0F"
    surface-bright: "#3A393A"
    surface-container-lowest: "#0E0E0F"
    surface-container-low: "#1C1B1C"
    surface-container: "#201F20"
    surface-container-high: "#2A2A2B"
    surface-container-highest: "#353436"
    on-surface: "#E5E2E3"
    surface-variant: "#3D4A42"
    on-surface-variant: "#BCCAC0"
    outline: "#87948B"
    outline-variant: "#3D4A42"
    inverse-surface: "#E5E2E3"
    inverse-on-surface: "#313031"
    inverse-primary: "#006C4A"
```

## Typography

BriefReady uses **Space Grotesk** for display and page headlines, **Geist** for UI controls, body copy, and dense workspace tables, and **Geist Mono** for scope versions (`v1`, `v2`), currency amounts, timestamps, and redaction tokens. All numeric figures, budgets, and percentages use `tabular-nums`.

```yaml
typography:
  display-lg:
    fontFamily: "Space Grotesk"
    fontSize: 48px
    fontWeight: 700
    lineHeight: 54px
    letterSpacing: -1.2px
  display-lg-mobile:
    fontFamily: "Space Grotesk"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.6px
  headline-lg:
    fontFamily: "Space Grotesk"
    fontSize: 32px
    fontWeight: 600
    lineHeight: 38px
    letterSpacing: -0.5px
  headline-md:
    fontFamily: "Space Grotesk"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.3px
  title-lg:
    fontFamily: "Geist"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "Geist"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: -0.1px
  body-lg:
    fontFamily: "Geist"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Geist"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Geist"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Geist"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Geist"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Geist"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "Geist Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Geist Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

The application uses a **12-column responsive grid** on desktop (`max-w-7xl` for public pages, full-bleed fluid shell with a collapsible `240px` / `64px` sidebar rail for Client and Freelancer workspaces) and collapses to a single-column stack on mobile with a slide-over navigation drawer. All spacing follows a strict `4px` base step. Keep component internal padding (`12px`–`16px`) distinct from page section gaps (`24px`–`48px`).

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section-sm: 32px
  section-lg: 48px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy is communicated through **tonal surface layering** and **low-contrast hairline outlines** (`outline-variant`), rather than heavy drop shadows. Primary workspaces sit on `surface` (`#FCF8F9` / `#131314`), cards sit on `surface-container-lowest` (`#FFFFFF` / `#0E0E0F`) or `surface-container-low`, and nested wells or read-only zones step to `surface-container`. Sticky topbars use a clean opaque surface with a `1px` bottom border—avoid glassmorphism or heavy blur.

## Shapes

BriefReady uses crisp, architectural corners: `8px` (`DEFAULT`) for buttons and inputs, `12px` (`md`) for workspace cards and Kanban columns, `16px` (`lg`) for modals and hero preview frames, and `9999px` (`full`) for status pills, skill tags, and user avatars. Nested elements step their corner radius down by the container padding.

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 20px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, mechanical, and restrained. Interactive state changes (button presses, tab switches, theme toggles) complete in `120ms`. Drawers, modals, and the signature `BR -> BriefReady.` intro reveal use a smooth decelerating curve (`240ms`). Never animate layout geometry; animate `transform`, `opacity`, and color only, and respect `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Direct, structured, and reassuring. Never hype-heavy or vague—replace buzzwords ("Seamlessly", "Reimagine") with concrete project states ("Scope v2 approved", "Budget locked after assignment").
- **Capitalisation:** Sentence case for headings, buttons, and table headers (`Review request`, `Request deadline extension`); uppercase only for compact `11px` monospace metadata labels when appropriate.
- **Terminology:** Use `Brief` (not "Prompt"), `Scope v1+` (not "Contract draft"), `Confirmed / Unclear / Missing` for verification statuses, and `To be confirmed` for unknown values.
- **Action labels:** Verb-first outcomes (`Approve Scope v1`, `Submit Proposal`, `Request Extension`, `Cancel Request`).
- **Role clarity:** Explicitly mark read-only or locked states in copy and iconography (e.g., `Managed by freelancer`, `Budget locked — freelancer must initiate price request`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
