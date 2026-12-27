## **Status:**
- Review: Approved
- PR: Merged ([#26](https://github.com/nxhung2304/orca-rest-client/pull/26))
- Plan: Done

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
- [x] Worker test: a 6 MB response comes back cut at 5 MB with the cut flag set
- [ ] A 5 MB body passed from worker to panel is checked by hand in Orca and the result recorded in `specs/techstack.md`

---

## Implementation Checklist
- [x] Worker reads the body as a stream and stops at 5 MB, setting a cut flag
- [x] Add the cut flag and the number of bytes kept to the send result in `src/protocol.ts` (plan Q1 A: also a body ID and a request that returns one part of the kept bytes, base64 of at most 512 KiB raw bytes)
- [x] Panel shows the first 64 KiB in the code view and a `Callout` when longer
- [x] Panel fetches all parts right after the send result arrives (plan Q1 A); pretty-prints only a body that fits the view and decides fetching from the final cut (plan Q2 A)
- [x] "Save to file" button using `files.saveAs` from the panel
- [x] Worker test with the #2 helper serving a 6 MB body
- [ ] Manual 5 MB check in Orca (the saved file matches the server byte for byte); record the outcome in techstack

---

## Key Decisions
- **Cut view is raw text** — pretty-printing the first 64 KiB of JSON would fail on the cut, so a cut body is shown as-is; proposal
- **Save from the panel** — `files.saveAs` is panel-only and needs a user click
- **Full body in parts** — the worker keeps the body per panel and the panel fetches it in base64 parts of at most 512 KiB raw bytes right after the send result, so Save runs within the click window; plan Q1 A, approved
- **Pretty-print only what fits** — only a body of at most 65,536 chars is pretty-printed; if the pretty text is longer it is cut like a long body, and the panel decides fetching from the final cut; plan Q2 A, approved

---

## Notes
- If 5 MB cannot pass through `plugin.request`, stop and decide a fallback before continuing (lower limit or chunked transfer)
  - Confirmed it cannot: one worker answer is at most 1 MiB (Orca plugin docs: "JSON answers can be up to 1 MiB"; #4 manual case 11, a 2 MB body showed "Request failed"). Fallback is plan Q1 A (chunked transfer, approved); the checklist items for the send result and the manual check follow that answer.
- Plan: [implement.md](./5-handle-large-response-bodies/implement.md), wireframe: [wireframe.html](./5-handle-large-response-bodies/wireframe.html)
- 5 MB and 64 KiB are first guesses (PRD open question)
