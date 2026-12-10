# Surface Brief: Calculateur de formulation (mobile-first)

- **Scope & Mode:** Single-page French car-wash formulation calculator (`Operate` mode), phone first.
- **Audience & Job:** Mixing technicians who set up one formula (components + %) once, then type a quantity to produce and read each component's amount.
- **Constraints:** French UI. One formula only. No charts, no library, no print/JSON, no reference quantity (user decision). Units `L`, `kL`, `kg`, `g`. Total must be 100 % before calculating. `localStorage` persistence. Hostinger hosting (static `dist/` or Node `server.js`).

## Direction contract

- **THESIS:** A two-screen mixing tool in pure ink-on-paper monochrome: set up once, then one big number in, one answer per component out. Refuses dashboards, charts and card stacks.
- **OWN-WORLD:** White paper ground, `#0a0a0a` ink top bar and inverted quantity field, 0px corners, 1px/2px hairline rules, JetBrains Mono tabular numerals for every number, Barlow for component names; green/amber/red only for the 100 % status.
- **STORY:** First visit: name the product (optional), add components with %, watch the total reach 100 %, validate. Every visit after: type the quantity, pick the unit, read the amounts. Edit the formula from the top bar.
- **FIRST VIEWPORT:** Setup: title, short instruction, product name field, component rows (name, %, delete), dashed add button, sticky bottom bar with total status and full-width "Valider la formule". Calculator: product name, large black quantity field with unit, four unit chips, results list with large right-aligned amounts and total row.
- **FORM:** Distilled from the chosen `challenger-ikeda` (`ikeda-datamatics`) world on the `code` build path, `seed:43c59b395ae2f03c`.
- **FINISH:** unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
