## **Status:**
- Review: Approved
- PR: Todo

## Metadata
- **Title:** Create environments and pick the active one
- **Phase:** Phase 4: Environments and secrets
- **Depends on:** #6
- **GitHub Issue:** #11

---

## Description
Add the worker storage layer and the Env tab, where environments and their variables are managed.
The active environment is picked under the method select and survives an Orca restart.

---

## Design
- `specs/rules/design.md` — Panel layout (Environment row), Environment and variables, Components per job (Key/value lists)

---

## Acceptance Criteria
- [ ] In the Env tab the user can create, rename and delete an environment
- [ ] Variables of an environment are edited with the shared key/value editor
- [ ] The environment select offers "No env" plus every environment name; picking one makes it active
- [ ] Environments, variables and the active environment are still there after restarting Orca
- [ ] Only the worker writes storage; the panel redraws when storage changes
- [ ] Stored data carries a `schemaVersion`
- [ ] Worker tests cover the storage round trip; `storage.onDidChange` reaching the panel is checked by hand and recorded in `specs/techstack.md`

---

## Implementation Checklist
- [ ] Worker storage module: keys `environments`, `activeEnvironmentId`, `schemaVersion`
- [ ] Environment requests (list, save, delete, set active) in `src/protocol.ts`
- [ ] Env tab with environment list and the shared variable editor
- [ ] Environment select under the method select in the Request section
- [ ] Panel subscribes to `storage.onDidChange` and redraws
- [ ] Worker tests with `mockHost`/`mountWorker`
- [ ] Manual check of `storage.onDidChange` in Orca; record the result

---

## User Flow
```
Request section
    ├── Environment select → pick environment → Request (preview uses it in #12)
    └── Env tab
            ├── [Add] → name → Env tab
            ├── select environment → edit variables → Env tab
            └── [Delete] → Env tab
```

---

## Out of Scope
- `{{var}}` substitution (#12)
- Secret variables (#13)

---

## Key Decisions
- **Single writer** — only the worker writes storage, so panel and worker never overwrite each other
- **One key for all environments** — no multi-key writes without a transaction
