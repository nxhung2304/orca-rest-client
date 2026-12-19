## **Status:**
- Review: Approved
- PR: Todo

## Metadata
- **Title:** Edit query params synced with the URL
- **Phase:** Phase 3: Build the request
- **Depends on:** #3
- **GitHub Issue:** #6

---

## Description
Add the Query tab and build the shared key/value editor (Table plus edit form) that Headers, the form body and environment variables reuse later.
Query rows and the URL stay in sync both ways.

---

## Design
- `specs/rules/design.md` — Components per job (Key/value lists), Narrow sidebar

---

## Acceptance Criteria
- [ ] Typing `?a=1&b=2` in the URL shows 2 rows in Query
- [ ] Editing or removing a row updates the URL
- [ ] A disabled row stays in the table but is left out of the URL
- [ ] Special characters (space, `&`, `=`, `#`, non-ASCII) are encoded in the URL and shown decoded in the table
- [ ] Repeated keys (`?a=1&a=2`) keep both rows in order
- [ ] Key/value editor: Add when no row is selected, Save and Remove when one is selected
- [ ] Layout holds at 360 px (checked with `orca plugin shot --width 360`)
- [ ] Unit tests cover parse, build and encoding round trips

---

## Implementation Checklist
- [ ] Pure functions to parse query rows from a URL and build a URL from rows
- [ ] Shared key/value editor component (Table with On, Key, Value + form in a 2-column Grid)
- [ ] Query tab under the request tabs (Query | Headers | Auth | Body)
- [ ] Two-way sync between the URL input and the Query rows
- [ ] Unit tests for the pure functions
- [ ] Screenshot check at 360 and 480 px

---

## Key Decisions
- **Table + form, not inline input rows** — inline rows misaligned at 360 px (design decision log)
- **URL edits rewrite only enabled rows; disabled rows are kept** — proposal, confirm during review

---

## Notes
- Encoding must leave `{{var}}` placeholders intact, or substitution in #12 breaks
