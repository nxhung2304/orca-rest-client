## **Status:**
- Review: Approved
- PR: Merged ([#21](https://github.com/nxhung2304/orca-rest-client/pull/21))
- Plan: Done

## Metadata
- **Title:** Plugin loads in Orca with an empty panel
- **Phase:** Phase 1: Foundation
- **Depends on:** —
- **GitHub Issue:** #1

---

## Description
Set up the plugin so Orca loads it from the local folder and shows one `components` panel in the right sidebar.
This lays down the manifest, the type check and the shared panel–worker contract that every later task builds on.

---

## Design
- `specs/rules/design.md` — Source of truth, Panel layout (section tabs only), States (Idle)

---

## Acceptance Criteria
- [ ] Orca 1.4.248 or newer loads the plugin from the repo folder without errors
- [ ] A panel appears in the right sidebar with section tabs Request | Collections | History | Env, each showing an empty state
- [ ] Manifest has id `rest-client`, publisher `nxhung2304`, `engines.orca >=1.4.248`, `execution: "trusted-worker"`, `pluginApi: 1`
- [ ] `orca plugin check .` passes
- [ ] `tsc --noEmit` against the `orca plugin types` output passes
- [ ] Repo has an MIT `LICENSE` and a placeholder README

---

## Implementation Checklist
- [ ] `orca-plugin.json` (manifest format 2) with the fields above and the `components` sidebar panel contribution
- [ ] `src/panel.tsx` with the four section tabs and an `EmptyState` in each
- [ ] Worker entry as a `.ts` file (no `.tsx` in the worker)
- [ ] `src/protocol.ts` declaring the `PluginRequests` type shared by panel and worker
- [ ] `tsconfig.json` for `tsc --noEmit` against `orca plugin types`
- [ ] `LICENSE` (MIT) and placeholder README
- [ ] Check the panel with `orca plugin check` and `orca plugin shot --width 360`

---

## Out of Scope
- Sending any request (#3)
- The one-command check script and test server helper (#2)

---

## Key Decisions
- **`components` panel, not `html`** — Orca draws and themes every control, so there is no CSS to maintain
- **TypeScript with no build step** — Orca transpiles `.ts`/`.tsx`; no npm runtime dependencies, nothing built to commit

---

## Notes
- Each transpiled file is at most 1 MiB
