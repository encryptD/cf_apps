# Checkpoint — Last Known Working Version

**Tag:** `checkpoint/last-known-working-2026-12-10`  
**Branch:** `ft_inward`  
**Date:** 2026-12-10  
**Status:** Verified working on Z1 (main + QA) and dev

## What works in this checkpoint

- Gate Pass open entry picker via CAP function `getOpenGateEntries()` (full open list; not truncated OData `$top`)
- Gate Entry value-help (`SelectDialog`) with search; no ComboBox page-size limit
- UI app version **1.0.3** with matching approuter welcome paths:
  - Main: `/commdasadgatepass-1.0.3/index.html`
  - QA: `/commdasadgatepasstest-1.0.3/index.html`
- GR HeaderText from GatePass `passRemarks` only (`MaterialDocumentHeaderText`)
- WE02 storage locations extended (1007–1016, FGL2, FL01, HU00, IT01, ML01/ML02, MSPR, SHCL, SHRR, SMFG, UT01, etc.)
- 3-tier `materialItemsJson` CBO overflow handling
- Z1 destinations: main `MY410651_P`, QA `MY410651_Q`

## Known operational notes

- Prefer matching host + HTML5 app id (main vs QA). Do not open main app path on QA router.
- After UI changes, bump `webapp/manifest.json` `applicationVersion` and approuter `welcomeFile` so clients do not stick on old HTML5 paths.
- Dev UAA AppId mismatch warning (`gatepass-websol-dev` vs `z1`) may appear on deploy; apps still start.

## Restore

```bash
git fetch --tags
git checkout checkpoint/last-known-working-2026-12-10
```

Or create a branch from the tag:

```bash
git checkout -b restore/lkw-2026-12-10 checkpoint/last-known-working-2026-12-10
```
