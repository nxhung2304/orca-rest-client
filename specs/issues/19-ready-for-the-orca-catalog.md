## **Status:**
- Review: Approved
- PR: Todo

## Metadata
- **Title:** Ready for the Orca catalog
- **Phase:** Phase 6: Settings and publish
- **Depends on:** #5, #12, #13, #15, #18
- **GitHub Issue:** #19

---

## Description
Make the plugin ready for other Orca users: a README a new user can follow, and a clean `orca plugin check`.
Every P0 feature must pass first. A listed version can never change, so nothing is tagged until this issue is done.

---

## Acceptance Criteria
- [ ] README explains what the plugin does, how to install it, and how to send a first request, use environments and save to a collection
- [ ] README has screenshots taken at 360 px and states "Requires Orca 1.4.248 or newer"
- [ ] README lists the known limits (5 MB body, 64 KiB view) and what is not supported yet
- [ ] `orca plugin check .` reports no errors or warnings
- [ ] `scripts/release-check.sh` passes
- [ ] Every P0 acceptance criterion in `specs/prd.md` is checked and the result recorded
- [ ] Tried by hand on Orca 1.4.248 (with `scripts/orca-legacy.sh`) and on 1.4.314

---

## Implementation Checklist
- [ ] Rewrite README for new users (replace the planning-status text)
- [ ] Take screenshots with `orca plugin shot --width 360`
- [ ] Fill any manifest metadata that `orca plugin check` asks for
- [ ] Run `scripts/release-check.sh` and fix what fails
- [ ] Walk through every P0 criterion and record pass or fail
- [ ] Run `scripts/orca-legacy.sh backup`, `open`, `restore` to try 1.4.248

---

## Out of Scope
- Tagging `v0.1.0` and adding the `orca-plugin` GitHub topic (done by the owner, story checklist)
- Folders (#16) and history (#17), which may be cut

---

## Notes
- If #16 or #17 is merged, the README covers it too
