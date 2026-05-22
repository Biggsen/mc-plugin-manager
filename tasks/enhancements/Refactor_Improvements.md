# Refactor Improvements — Backlog

**Status:** Backlog (medium and lower priority; high-priority items completed 2026-05-22)  
**Purpose:** Improve maintainability, reduce duplication, and make the codebase easier to extend without changing product behavior.

Related: [Performance_Improvements.md](./Performance_Improvements.md) · Completed high-priority work: [Refactor_Improvements_High_Priority_Spec.md](../completed/Refactor_Improvements_High_Priority_Spec.md) · Earlier refactor: [Refactor_Spec.md](../completed/Refactor_Spec.md)

---

## Summary

High-priority refactors (build emitters, AA split, React screen splits, shared utilities, emit pipeline) are **done** — see [Refactor_Improvements_High_Priority_Spec.md](../completed/Refactor_Improvements_High_Priority_Spec.md).

Remaining pain is concentrated in **`tabGenerator`**, **inconsistent module style in `electron/`**, and a few build/generator edge cases below.

---

## Medium priority

### 6. Consistent module style in `electron/`

**Problem:** Many files mix `import type` with `require()` and `module.exports`, which obscures exports and blocks static analysis.

**Proposal:** Standardize on TypeScript `import`/`export` compiled to CommonJS (already `tsconfig.electron.json`), or document and enforce one pattern via lint rule.

**Files:** Widespread; start with `buildPluginConfig.ts`, generators, IPC handlers.

---

### 7. Extract shared CE / AA discover-once helpers

**Problem:** `ceGenerator.ts` and `aaGenerator.ts` both encode discover command ids, display names, and structure vs exploration branching.

**Proposal:** `electron/shared/discoverRegion.ts` with `getAACommandId(region)`, `formatDiscoverDisplayName(region)`, shared guards (`startRegion`, `discover.method`).

---

### 8. Modularize `tabGenerator.ts`

**Problem:** ~500+ lines covering header/footer, overworld/nether scoreboards, structures section, top explorers, owned conditions.

**Proposal:** `tabStructures.ts`, `tabScoreboards.ts`, `tabConditions.ts` with `generateOwnedTABSections` as composer.

---

### 9. Document or narrow LM customdrops merge ownership

**Problem:** `allLibraryTableNames()` removes every library table key from base `customdrops.yml`, including tables not assigned to the current server.

**Proposal:** Either document as intentional “library is source of truth” or scope deletes to server-assigned tables only.

**Files:** `electron/dropTableResolve.ts`, `electron/build/buildPluginConfig.ts` (`lmcd` case).

---

### 10. Build failure semantics

**Problem:** First plugin failure returns early; partial files may already exist on disk.

**Proposal:** Define policy: transactional build dir (write to temp, rename on success) vs continue-with-errors report vs rollback.

**Files:** `buildHandlers.ts`, `storage.ts` (`ensureBuildDirectory`).

---

## Lower priority

- **Plugin folder compare UI:** Split `PluginFolderCompareScreen.tsx` if it grows further.
- **IPC handler index:** `electron/ipc/index.ts` — keep registration table-driven.
- **Milestone / crate / drop-table library handlers:** Already separated; only refactor if adding cross-cutting validation.

---

## Testing gaps to close during refactors

| Area | Suggestion | Status |
|------|------------|--------|
| `buildHandlers` / emitters | Integration test with mocked FS for one full build | Open |
| `buildHandlers` / emitters | Validation, `dualWrite`, LuckPerms layout unit tests | Done (see [high-priority spec](../completed/Refactor_Improvements_High_Priority_Spec.md)) |
| `lmCustomDropsGenerator` | Unit tests for merge + empty table omission | Open |
| Emitter registry | Snapshot or golden-file tests per plugin type | Open |

---

## Suggested implementation order

1. Shared CE / AA discover helpers (item 7) — pairs with future generator work.  
2. `tabGenerator` modularization (item 8) — largest remaining generator file.  
3. Module style in `electron/` (item 6) — incremental, start at build/generator boundaries.  
4. LM customdrops ownership (item 9) — product decision first.  
5. Build failure semantics (item 10) — behavior change; needs explicit policy.

---

## References

- `electron/build/buildPluginConfig.ts`, `electron/build/emitPipeline.ts`
- `electron/ceGenerator.ts`, `electron/tabGenerator.ts`
- `electron/dropTableResolve.ts`
- `electron/ipc/handlers/buildHandlers.ts`
- [Refactor_Improvements_High_Priority_Spec.md](../completed/Refactor_Improvements_High_Priority_Spec.md) — completed items 1–5
- [Refactor_Spec.md](../completed/Refactor_Spec.md) — completed 2026-03-08
