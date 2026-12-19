## **Status:**
- Review: Approved
- PR: Todo

## Metadata
- **Title:** Handle large response bodies
- **Phase:** Phase 2: Send a request and read the response
- **Depends on:** #4
- **GitHub Issue:** #5

---

## Description
Large responses must not freeze the panel or lose data: keep up to 5 MB, show only the first 64 KiB, and let the user save the full body to a file.
This also tests the techstack risk that a 5 MB body may not pass through `plugin.request`.

---

## Design
- `specs/rules/design.md` — Components per job (Response body: 64 KiB cap, `Callout`, "Save to file")

---

## Acceptance Criteria
- [ ] A body up to 5 MB is kept in full; Save to file writes every byte
- [ ] A body over 5 MB is cut at 5 MB and a notice says it was cut
- [ ] The body view shows at most the first 64 KiB, with a notice and a "Save to file" button when the body is longer
- [ ] With a 5 MB body the panel stays responsive (tabs switch, Send works)
- [ ] Save to file opens the save dialog only after the user clicks
- [ ] Worker test: a 6 MB response comes back cut at 5 MB with the cut flag set
- [ ] A 5 MB body passed from worker to panel is checked by hand in Orca and the result recorded in `specs/techstack.md`

---

## Implementation Checklist
- [ ] Worker reads the body as a stream and stops at 5 MB, setting a cut flag
- [ ] Add the cut flag and full body length to the send result in `src/protocol.ts`
- [ ] Panel shows the first 64 KiB in the code view and a `Callout` when longer
- [ ] "Save to file" button using `files.saveAs` from the panel
- [ ] Worker test with the #2 helper serving a 6 MB body
- [ ] Manual 5 MB check in Orca; record the outcome in techstack

---

## Key Decisions
- **Cut view is raw text** — pretty-printing the first 64 KiB of JSON would fail on the cut, so a cut body is shown as-is; proposal
- **Save from the panel** — `files.saveAs` is panel-only and needs a user click

---

## Notes
- If 5 MB cannot pass through `plugin.request`, stop and decide a fallback before continuing (lower limit or chunked transfer)
- 5 MB and 64 KiB are first guesses (PRD open question)
