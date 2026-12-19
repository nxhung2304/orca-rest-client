## **Status:**
- Review: Approved
- PR: Todo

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
- [ ] `scripts/release-check.sh` (executable, stops at the first failure)
- [ ] Test server helper under the test folder, built on `node:http`
- [ ] Route options: status, headers, body, delay, and a body of a given size (needed by #3 and #5)
- [ ] One sample test that sends through the worker to the helper using `mockHost`/`mountWorker`
- [ ] Add how to run the script to the README

---

## Out of Scope
- CI (GitHub Actions)
- Real request sending in the panel (#3)

---

## Key Decisions
- **No CI** — the `orca` CLI ships with the app and is likely not available on CI, so CI could only run `tsc` (guess, medium confidence, from techstack)
- **`orca plugin test` over vitest** — no extra dependency

---

## Notes
- The delay and large-body options exist only so #3 (timeout) and #5 (5 MB body) can be tested offline
