---
name: MIXAGE %
description: Mobile-first monochrome mixing calculator in French—configure one formula to 100 %, then enter any target quantity to read component amounts.
colors:
  ink-black: "#0a0a0a"
  paper-white: "#ffffff"
  surface-subtle: "#f5f5f5"
  ink-muted: "#525252"
  border-hairline: "#d4d4d4"
  topbar-border: "#5a5a5a"
  placeholder-gray: "#8a8a8a"
  empty-dash: "#a3a3a3"
  status-ok: "#15803d"
  status-ok-bg: "#f0fdf4"
  status-warn: "#b45309"
  status-warn-bg: "#fffbeb"
  status-err: "#b91c1c"
  status-err-bg: "#fef2f2"
typography:
  display:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "2.25rem"
    fontWeight: 700
    lineHeight: 1.45
    letterSpacing: "-0.02em"
  result-amount:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "1.375rem"
    fontWeight: 700
    lineHeight: 1.45
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.45
    letterSpacing: "-0.01em"
  pct-input:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.45
    letterSpacing: "0em"
  title:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "1.0625rem"
    fontWeight: 700
    lineHeight: 1.45
    letterSpacing: "0em"
  body-lg:
    fontFamily: "Barlow, system-ui, -apple-system, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 600
    lineHeight: 1.45
    letterSpacing: "0em"
  body:
    fontFamily: "Barlow, system-ui, -apple-system, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.45
    letterSpacing: "0em"
  body-sm:
    fontFamily: "Barlow, system-ui, -apple-system, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 500
    lineHeight: 1.45
    letterSpacing: "0em"
  button:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.9375rem"
    fontWeight: 700
    lineHeight: 1.45
    letterSpacing: "0.02em"
  status:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.875rem"
    fontWeight: 700
    lineHeight: 1.45
    letterSpacing: "0em"
  label:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.8125rem"
    fontWeight: 600
    lineHeight: 1.45
    letterSpacing: "0em"
  caption:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 700
    lineHeight: 1.45
    letterSpacing: "0.04em"
rounded:
  none: "0px"
spacing:
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  xxl: "32px"
components:
  primary-btn:
    backgroundColor: "{colors.ink-black}"
    textColor: "{colors.paper-white}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    height: "52px"
  add-btn:
    backgroundColor: "{colors.paper-white}"
    textColor: "{colors.ink-black}"
    typography: "{typography.status}"
    rounded: "{rounded.none}"
    height: "48px"
  qty-row:
    backgroundColor: "{colors.ink-black}"
    textColor: "{colors.paper-white}"
    typography: "{typography.display}"
    rounded: "{rounded.none}"
    height: "72px"
  chip-active:
    backgroundColor: "{colors.ink-black}"
    textColor: "{colors.paper-white}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    height: "44px"
---

# Design System: MIXAGE %

## Overview

MIXAGE % is a mobile-first, single-column monochrome calculator designed for mixing car-wash products on a phone or desktop. It uses a stark `#ffffff` paper canvas partitioned by `1px` and `2px` `#0a0a0a` ink rules, `0px` square geometry, and zero drop shadows.

Two screens handle the entire workflow:
1. **Setup (`Configurer la formule`)**: Optional product name, component rows (name, `%`, delete), a full-width dashed **Ajouter un composant** button, and a sticky bottom action bar with live 100 % validation and **Valider la formule**.
2. **Calculator**: Product title, a `72px`-tall inverted black quantity input (`#0a0a0a` ground, `#ffffff` `36px` numerals), four unit chips (`L`, `kL`, `kg`, `g`), and the **À mélanger** component list with secondary unit conversions (`soit 10 000 L`) and total row.

## Colors

- **Primary**: `#0a0a0a` (`--ink`) for ink, sticky top bar, inverted quantity field, active unit chip, and primary submit button; `#ffffff` (`--bg`) for canvas and inverted foreground.
- **Neutral**: `#f5f5f5` (`--subtle`) for hover fills; `#525252` (`--muted`) for labels and secondary conversions; `#d4d4d4` (`--line`) for input borders and row dividers.
- **Semantic Status**: `#15803d` / `#f0fdf4` (`--ok`) when total equals 100 %; `#b45309` / `#fffbeb` (`--warn`) when under 100 %; `#b91c1c` / `#fef2f2` (`--err`) when over 100 % or on destructive delete hover.

## Typography

- **JetBrains Mono** (`tabular-nums`): All numbers, percentages, quantities, headers, buttons, and uppercase section labels (`36px` target input down to `12px` field labels).
- **Barlow**: Editable product/component names (`16px`–`17px`) and short instructional copy (`15px`).

## Layout & Spacing

- Mobile-first centered container (`max-width: 560px`, `--pad: 16px` on phones, `24px` at `>= 720px`).
- Touch-friendly `48px` (`--tap`) minimum height on inputs, row buttons, and add-component controls; `52px` sticky primary CTA; `44px` unit chips in a 4-column grid.
- Strict `0px` corners and zero box shadows across all controls.
