## **Status:**
- Review: Approved
- PR: Draft ([#22](https://github.com/nxhung2304/orca-rest-client/pull/22))

## Metadata
- **Title:** Local checks run with one command
- **Phase:** Phase 1: Foundation
- **Depends on:** #1
- **GitHub Issue:** #2

---

## Description
One script runs every check needed before a merge or release, so nothing is skipped by hand.
A local `node:http` test server helper lets later worker tests run against real HTTP without internet.

---

## Acceptance Criteria
- [ ] `scripts/release-check.sh` runs `tsc --noEmit`, `orca plugin test .` and `orca plugin check .` in that order
- [ ] The script exits non-zero and names the failing step when any check fails
- [ ] The test server helper starts on a free port and is stopped after each test, leaving no open handles
- [ ] The helper can answer with a chosen status, headers, body and delay
- [ ] A sample worker test using the helper passes under `orca plugin test .`
- [ ] All tests run with the network cable unplugged (no internet needed)

---

## Implementation Checklist
- [ ] `package.json` with `typescript` as the only devDependency (no runtime dependencies) and `node_modules` ignored by Git
- [ ] `scripts/release-check.sh` (executable, stops at the first failure): runs `npm ci` when the local `tsc` is missing, runs `orca plugin types .`, then the local `tsc --noEmit`, `orca plugin test .`, `orca plugin check .`
- [ ] Test server helper under the test folder, built on `node:http`
- [ ] Route options: status, headers, body, delay, and a body of a given size (needed by #3 and #5)
- [ ] Helper stop works when a test fails (closed in teardown, not at the end of the test body), force-closes open connections, and cancels a pending delay when the client aborts
- [ ] One sample test that mounts a small test-only worker fixture (calls `fetch` to the helper) with `mockHost`/`mountWorker`
- [ ] Add how to run the script to the README

---

## Out of Scope
- CI (GitHub Actions)
- Real request sending in the panel (#3)

---

## Key Decisions
- **No CI** — the `orca` CLI ships with the app and is likely not available on CI, so CI could only run `tsc` (guess, medium confidence, from techstack)
- **`orca plugin test` over vitest** — no extra dependency
- **`tsc` from a local devDependency** — there is no global `tsc`, and `npx -p typescript tsc` needs the network when not cached; the script installs it by itself on first run, so it works offline afterwards (decided by the owner after the risk check)
- **Sample test uses a test-only worker fixture** — the real send handler belongs to #3; #3 replaces the sample with a test of the real handler (decided by the owner after the risk check)
- **Test files are not type-checked for now** — `tsc` checks `src` only, no `@types/node` (decided by the owner after review)
- **`npm ci` instead of `npm install`** — the script installs from the committed lockfile without rewriting it (decided by the owner after review)
- **First run needs internet** — accepted; offline afterwards (decided by the owner after review)

---

## Notes
- The delay and large-body options exist only so #3 (timeout) and #5 (5 MB body) can be tested offline
