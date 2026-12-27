## Related
- [Original issue](../5-handle-large-response-bodies.md)
- [Plan](./implement.md)
- [Testcases](./testcases.md)
- [Testcases (Vietnamese)](./testcases-vi.md)
- [Review log](./comment.log)

# Risks to test: #5 Handle large response bodies

Case numbers refer to [testcases.md](./testcases.md). None of these has been checked in real Orca yet.

- Cancel may not stop the worker, so a cancelled slow send can finish later and replace the newer body; the newer one then shows "Could not prepare the file". This only happens if the old send finishes while the new body is still being fetched. Assumption (review log, item 1). Test: case 11.
- Any save failure shows "Press Save to file again", including ones a second press cannot fix. Assumption (review log, item 2). Test: cases 8 and 1; note any message and log line that appears when the save fails for another reason.
- A failed part request is retried without checking whether retrying can help, and without waiting when Orca is rate limiting. Assumption (review log, item 3). Test: cases 9 and 10, and read the log after case 1 for refused part requests.
- Save pressed right as the button turns on may be refused by Orca. Test: case 8.
- A 5 MB body may freeze the panel while the parts are put together. Test: case 12.
- Saving 3 MB or more of binary data from the panel has never been run; the file may differ from what the server sent. Test: cases 1, 6 and 7.
- Two windows may share one stored body if Orca gives both panels the same ID. Test: case 13.
- JSON that only gets long after indenting may show Save without the full file. Test: case 5.
- The oldest supported Orca (1.4.248) may have other size and click limits. Test: load with `scripts/orca-legacy.sh` and run cases 1 and 4.
