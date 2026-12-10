# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React (Vite) + Node.js (`server.js` Express static server for Hostinger Node.js Web App hosting, plus standalone static `dist/` build for Hostinger Shared Hosting)

## Users

Formulators, workshop technicians, and production operators preparing car wash chemical blends (shampooing auto, prélavage, nettoyant jantes, cire) in a lab, office, or mixing area.

## Product Purpose

Provide a mobile-first, single-page French web calculator: the user sets up one product formula once (components and their percentages, total 100 %), then simply types the quantity to produce and immediately reads how much of each component to mix.

## Positioning

A deliberately minimal, French-language mixing calculator for car-wash chemical blends: one formula, one input, one answer per component. No spreadsheet, no charts, no library to manage.

## Operating Context

Used mainly on a phone during production and batch mixing, sometimes on a desktop. Deployed on Hostinger (either as a Node.js web app or static site). Needs large tap targets, a numeric keyboard for quantities, and clear tabular numbers.

## Capabilities and Constraints

- **Language:** Entire interface in French (`lang="fr"`).
- **Mobile-first:** Designed for phone use first; single centered column on larger screens.
- **Setup (first visit):** Optional product name, then add components one by one, each with a name and a percentage. The formula can only be validated when the total is exactly 100 % (live status shows missing or excess %).
- **Calculate:** After setup, the app opens straight on the calculator: type the quantity to produce, pick the unit (`L`, `kL`, `kg`, `g`), and each component's amount appears (quantity × % / 100), with a helpful conversion (e.g. `10 kL` → `soit 10 000 L`).
- **Edit:** "Modifier la formule" reopens the setup with the current values; "Annuler" returns without changes.
- **Persistence:** The single formula, last quantity and unit are saved in browser `localStorage`.
- **Out of scope (by user decision):** multiple formulas / formula library, charts or visual proportion bars, reference quantity, print sheet, JSON import/export.
- **Hosting:** Ready for Hostinger Node.js hosting (`npm run build && npm start`) and Hostinger Shared Hosting (upload `dist/`).

## Evidence on Hand

- User reference example: components at `10%`, `40%`, `50%` -> entering `100 kL` returns `10 kL`, `40 kL`, `50 kL`.
- The app ships with no pre-filled formula; the user enters their own.

## Product Principles

1. **Simplicity first:** One formula, one input, one answer per component. Anything not needed at the mixing tank stays out.
2. **Calculation precision:** Tabular numerals, exact decimal handling (comma or dot), and an unmistakable 100 % check before calculating.
3. **Thumb-friendly:** Large tap targets, numeric keyboard, sticky primary action on mobile.

## Accessibility & Inclusion

Clear contrast for bright workshop/office screens, keyboard-accessible inputs and buttons, visible focus rings, semantic French labels (`aria-label`, table headers), and responsive layout for desktop, tablet, and mobile.
