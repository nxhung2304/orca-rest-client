## **Status:**
- Review: Approved
- PR: Todo

## Metadata
- **Title:** Keep secret variables in secret storage
- **Phase:** Phase 4: Environments and secrets
- **Depends on:** #11
- **GitHub Issue:** #13

---

## Description
Let a variable be marked secret so its value lives in Orca secret storage (`secrets:own`) and never in plain plugin storage, history or collections.
When the OS key store is unavailable the panel says so instead of saving the value in plain storage.

---

## Design
- `specs/rules/design.md` — Environment and variables, States (Secrets unavailable)

---

## Acceptance Criteria
- [ ] A variable can be marked secret in the Env tab
- [ ] A secret value is shown as `••••` in the Env tab and in the resolved URL preview
- [ ] The value is saved under `env/<environmentId>/<variableName>` in secret storage; plugin storage only lists the name with `secret: true`
- [ ] A test reads all plugin storage after saving and finds no secret value
- [ ] When `secrets.protection` is `unavailable`, a warning callout is shown and the secret value is not saved anywhere
- [ ] Deleting a secret variable or its environment removes the secret; renaming the variable moves it
- [ ] Secret values are still resolved when sending

---

## Implementation Checklist
- [ ] Add `secrets:own` to the manifest
- [ ] Secret flag on variables in the environment data
- [ ] Worker reads and writes secrets by `env/<environmentId>/<variableName>`
- [ ] Mask secret values in the Env tab and preview
- [ ] Warning callout when secret storage is unavailable
- [ ] Clean up secrets on delete and rename
- [ ] Worker tests, including the leak check

---

## Out of Scope
- History and collections leak checks for their own data (covered in #14 and #17)

---

## Notes
- Keying by environment id, not name, means renaming an environment needs no secret move
