# Risks to test: #1 Plugin loads in Orca with an empty panel

Conclusion: the plan works with the real plugin API. The gaps are in verification.

## Confirmed gaps

1. **The 1.4.248 floor is not covered by the type check.**
   - Cause: typings come from the installed CLI (1.4.314). Code using a newer prop still type-checks, and 1.4.248 only drops it with a warning.
   - Test: with the 1.4.248 release CLI, run `orca plugin validate .` and `orca plugin check .`. Then load the plugin in the legacy app (needs the owner).

2. **`orca plugin check .` exits 0 even when the panel is a placeholder.**
   - Cause: check fails only on runtime errors, not on warnings.
   - Test: run `orca plugin check . --json` and treat any non-empty `panels[].warnings` as a failure.

3. **`tsc --noEmit` fails in a fresh clone or worktree.**
   - Cause: `.orca/` is git-ignored, so typings are missing until `orca plugin types .` runs. No TypeScript version is pinned.
   - Test: in a clean clone, run `orca plugin types .`, then `npx -y -p typescript@5 tsc -p .`. It must pass. Without the first command it must fail.

4. **Loading and screenshots need the owner's approval.**
   - Cause: the plugin runs in a trusted worker, so `orca plugin dev load` returns `approval_required` until the owner approves.
   - Test: run `orca plugin dev load . --json`. Expect exit code 3. The owner then re-runs it with the fingerprint.
   - The 1.4.248 app cannot run while any Orca window is open.

## Guesses (not confirmed)

- **Two worktrees may register the same plugin key** (`nxhung2304.rest-client`).
  - Test: dev-load two copies and check `orca plugin list --json`.
- **The real 1.4.248 app may differ from the check stand-in.**
  - Test: load it in the legacy app and read `orca plugin logs`.
- **The TypeScript version is not pinned.**
  - Test: none needed until it breaks.
