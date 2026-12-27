## Related
- [Original issue](../5-handle-large-response-bodies.md)
- [Plan](./implement.md)
- [Risks to test](./risks.md)
- [Testcases (Vietnamese)](./testcases-vi.md)
- [Review log](./comment.log)

# Testcases: #5 Handle large response bodies

## Auto-generatable tests

Already covered and passing. Run from the project folder.

```bash
scripts/release-check.sh
```

## Tests required in real Orca

### Setup

Needs the temporary debug code in the worktree (test server, `?debugFail=` and `?debugDelay=` in the URL, `[DEBUG-large]` log lines). It is not committed and is not in the PR. README does not describe plugin loading; the commands below are the ones used for #4.

1. Load the plugin from this worktree, reload it (also after any code change), then open the panel.

```bash
orca plugin dev load ~/Dev/personal/orca-http-client.feature-hung--5-handle-large-response-bodies --json
orca plugin dev reload ~/Dev/personal/orca-http-client.feature-hung--5-handle-large-response-bodies --json
orca plugin open nxhung2304.rest-client
```

   - "Rest Client" opens in the right sidebar.
2. In a second terminal, start the test server (restart it if it was already running).

```bash
node ~/Dev/personal/orca-http-client.feature-hung--5-handle-large-response-bodies/scripts/debug-large-server.mjs
```

   - One line per route with the expected saved size and sha256.

Read the logs (worker lines and, if Orca shows them there, panel lines):

```bash
orca plugin logs nxhung2304.rest-client | tail -20
```

Check a saved file against the server line for that route:

```bash
shasum -a 256 <saved file>
```

All URLs start with `http://127.0.0.1:8787`. The method is GET. The URL switches are read again on every Send, so nothing needs resetting between cases.

### Cases

- [ ] **1. 5 MB save: `/5mb`**
  - Send, wait for "Save to file", save.
  - Pass: size and sha256 match the server line; no "cut" in the status line.
- [ ] **2. 3 MB save: `/3mb`**
  - Send, save.
  - Pass: size and sha256 match.
- [ ] **3. Over 5 MB: `/6mb`**
  - Send, save.
  - Pass: status shows "5242880 bytes (cut)", a warning says it was cut, the file is 5242880 bytes and matches.
- [ ] **4. View limit: `/view-exact`, then `/view-over`**
  - Pass: `/view-exact` (65536 characters) shows no notice and no button.
  - Pass: `/view-over` (65537) shows the notice and button; the saved file is 65537 bytes.
- [ ] **5. JSON that grows past the view: `/json30k`**
  - Send, save.
  - Pass: indented text is cut with a notice; the saved file is the original 28003 bytes and matches.
- [ ] **6. Latin-1: `/latin1`**
  - Send, save.
  - Pass: the view shows `café` correctly; sha256 matches (original bytes, not converted).
- [ ] **7. Binary: `/binary`**
  - Send, save.
  - Pass: the panel does not break; size and sha256 match.
- [ ] **8. Press right as the button turns on: `/3mb?debugDelay=3000`**
  - Hold the pointer over "Preparing file ..." and click the moment it becomes "Save to file".
  - Pass: either the dialog opens, or the line "Orca did not open the save dialog" appears and a second press opens it.
  - Note which happened and the `save to file refused` log code.
- [ ] **9. One failed part: `/3mb?debugFail=1`**
  - Pass: the button still turns on and the saved file matches; the log shows one forced failure.
- [ ] **10. Three failed parts: `/6mb?debugFail=3`**
  - Pass: the cut warning stays, "Could not prepare the file" shows under it, no Save button.
  - Send `/3mb` next: it works.
- [ ] **11. Cancel, then send large: `/slow`, then `/3mb`**
  - Send `/slow`, press Cancel at once, send `/3mb`, wait 15 seconds, read the logs.
  - Pass: no `stored 4 bytes` line (that is the cancelled send).
  - If the line is there, Cancel does not stop the worker (risk confirmed).
- [ ] **12. Panel stays responsive: `/6mb`**
  - While "Preparing file ..." shows, switch tabs; then press Send again.
  - Pass: no freeze. Note the `parts ... ms` log line.
- [ ] **13. Saving twice: `/3mb`**
  - Save, then press Save to file again with another name; also cancel the dialog once.
  - Pass: both files match; cancelling changes nothing.
- [ ] **14. Two windows**
  - Open the panel in two Orca windows. Send `/3mb` in the first and `/latin1` in the second, then save in both.
  - Pass: each file matches its own route; the two `stored` log lines show different panel IDs.
