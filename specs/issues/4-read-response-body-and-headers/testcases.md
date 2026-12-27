## Related
- [Original issue](../4-read-response-body-and-headers.md)
- [Risks to test](./risks.md)
- [Review log](./comment.log)
- [Testcases (Vietnamese)](./testcases-vi.md)

# Testcases: #4 Read response body and headers

## Automated (already passing)

The worker and the body formatter are covered by automated tests (30 tests). Run from the project folder. Expected: the last line is `release-check: all checks passed`.

```bash
scripts/release-check.sh
```

The cases below only check what needs the real Orca panel.

## Before you start

You need:
- Orca 1.4.314 open.
- A terminal where `orca` and `node` both work.
- Terminal 1 for commands.
- Terminal 2 for the test server.

The test server `scripts/debug-response-server.mjs` is temporary debug code. It lives only in the worktree and is not in the PR. The plugin code itself is committed, so the plugin only has to be reloaded from the worktree folder to take effect. The server needs no restart between cases. It was removed after testing (2026-12-27); to re-run these cases, the server must be written again.

## Setup (once)

1. In terminal 1, run [Reload the plugin](#reload-the-plugin).
   - Expected: the output contains `"ok": true` and `"approval": "already-approved"`.
   - If it says the folder is not loaded, run [Load the plugin](#load-the-plugin), then reload again.
2. Run [Open the panel](#open-the-panel).
   - Expected: "Rest Client" opens in the right sidebar on the Request tab.
3. In terminal 2, run [Start the test server](#start-the-test-server).
   - Expected: `[DEBUG-response] ready on http://127.0.0.1:8787`.
   - If it fails with `EADDRINUSE`, run [Free port 8787](#free-port-8787) in terminal 1, then start the server again.

## Shared commands

### Load the plugin

```bash
orca plugin dev load ~/Dev/personal/orca-http-client.feature-hung--4-read-response-body-and-headers --json
```

### Reload the plugin

```bash
orca plugin dev reload ~/Dev/personal/orca-http-client.feature-hung--4-read-response-body-and-headers --json
```

### Open the panel

```bash
orca plugin open nxhung2304.rest-client
```

### Read the logs

```bash
orca plugin logs nxhung2304.rest-client | tail -10
```

### Start the test server

```bash
node ~/Dev/personal/orca-http-client.feature-hung--4-read-response-body-and-headers/scripts/debug-response-server.mjs
```

### Free port 8787

```bash
lsof -nP -iTCP:8787 -sTCP:LISTEN -t | xargs kill
```

## Routes

Base URL: `http://127.0.0.1:8787`. Each case uses one route.

| Route | Serves |
|---|---|
| `/json` | JSON with nested objects, an empty object and `1.50` |
| `/text` | Plain text |
| `/bad-json` | Labelled JSON but not valid |
| `/empty` | 204 with no body |
| `/cookies` | Two `Set-Cookie` headers |
| `/latin1` | Latin-1 text `café` |
| `/big-id` | JSON with a 20-digit id, `1.0` and a repeated key |
| `/long-header` | A header value of 1,500 characters |
| `/big-70k` | 70 KB text body |
| `/big-2mb` | 2 MB text body |

## Cases

### 1. JSON body is pretty-printed

- [x] Result: passed (real Orca 1.4.314, 2026-12-20, code commit a505ddc).

1. Set the method to GET and the URL to `http://127.0.0.1:8787/json`, then click Send.
   - A green `200` badge appears, with the tabs Response and Headers. Response is selected.
2. Look at the Response tab.
   - The JSON is spread over many lines, indented by 2 spaces.
   - Keys, strings and numbers have different colours.
   - Line numbers show on the left.
   - `1.50` is still shown as `1.50`.
   - `{}` and `[]` stay on one line.
3. Make the panel narrow by dragging the sidebar edge.
   - Long lines wrap and no horizontal scrollbar is needed.

### 2. Text body is shown as-is

- [x] Result: passed (real Orca 1.4.314, 2026-12-20, code commit a505ddc).

1. Set the URL to `http://127.0.0.1:8787/text` and click Send.
   - The Response tab shows `hello`, a new line, then `  plain   text, not changed` with its spaces kept.
   - There is no JSON colouring.

### 3. JSON label but invalid body

- [x] Result: passed (real Orca 1.4.314, 2026-12-20, code commit a505ddc).

1. Set the URL to `http://127.0.0.1:8787/bad-json` and click Send.
   - The Response tab shows `{"broken": [1, 2,` exactly as sent.
   - There is no error message.

### 4. Empty body

- [x] Result: passed, 204 and HEAD (real Orca 1.4.314, 2026-12-20, code commit a505ddc).

1. Set the URL to `http://127.0.0.1:8787/empty` and click Send.
   - A `204` badge appears and the Response tab shows "No body".
2. Set the method to HEAD, the URL to `http://127.0.0.1:8787/json`, and click Send.
   - A `200` badge appears and the Response tab shows "No body".
   - The Headers tab still lists the headers.

### 5. Headers tab and two cookies

- [x] Result: passed (real Orca 1.4.314, 2026-12-20, code commit a505ddc).

1. Set the method to GET, the URL to `http://127.0.0.1:8787/cookies`, and click Send.
2. Click the Headers tab.
   - `content-type` is listed, and the values show in code style.
   - Two rows named `set-cookie`: `a=1; Path=/` and `b=2; Path=/`, each once.

### 6. Latin-1 body

- [x] Result: passed (real Orca 1.4.314, 2026-12-20, code commit a505ddc).

1. Set the URL to `http://127.0.0.1:8787/latin1` and click Send.
   - The Response tab shows `café` with a proper `é`, not a replacement character.
   - The size shows `4 bytes`.

### 7. Big JSON id is kept

- [x] Result: passed (real Orca 1.4.314, 2026-12-20, code commit a505ddc).

1. Set the URL to `http://127.0.0.1:8787/big-id` and click Send.
   - The Response tab shows `"id": 12345678901234567890`, `"x": 1.0`, and both `"d": 1` and `"d": 2`.

### 8. Tab selection after a second Send

- [x] Result: recorded: the tab goes back to Response after the second Send, which confirms the risk (real Orca 1.4.314, 2026-12-20, code commit a505ddc).

1. Send to `http://127.0.0.1:8787/json` and click the Headers tab.
2. Click Send again and wait for the answer.
   - Write down which tab is selected: Response or Headers.
   - Either is acceptable; this only records the behaviour.

### 9. Header value over 1,024 characters

- [x] Result: passed after the fix (real Orca 1.4.314, 2026-12-20, code commit b0a29b3): the headers are listed and long values are cut to 1,024 characters ending in `…`.
- Previous result: failed, as the risk predicted: Orca shows the placeholder "KeyValue is not available in this version of Orca" instead of the header list. The log has no warning, only the worker Node version v24.23.0 (real Orca 1.4.314, 2026-12-20, code commit a505ddc).

1. Set the URL to `http://127.0.0.1:8787/long-header` and click Send, then open the Headers tab.
   - Pass: the headers are listed, including `x-long`, whose value ends with `…`.
   - Fail: an Orca placeholder replaces the list. Write that down.
2. Run [Read the logs](#read-the-logs).
   - Write down any warning about the headers list.

### 10. 70 KB body

- [x] Result: failed, as the risk predicted: Orca shows a placeholder instead of the body, and the size shows 71680 bytes. The noted text names KeyValue; for the body it should name CodeView, so the exact wording is to confirm (real Orca 1.4.314, 2026-12-20, code commit a505ddc).

1. Set the URL to `http://127.0.0.1:8787/big-70k` and click Send.
   - Write down what the Response tab shows: the text, or an Orca placeholder.
   - The size shows `71680 bytes`.

### 11. 2 MB body

- [x] Result: failed, as the risk predicted: the panel shows "Request failed". The log has no line explaining the failure, only "worker Node version: v24.23.0" lines (step 2). The next Send works after the failure (step 3, real Orca 1.4.314, 2026-12-27, code commit b0a29b3). The failure itself is expected until #5 adds the size caps (steps 1-2: real Orca 1.4.314, 2026-12-20, code commit a505ddc).

1. Set the URL to `http://127.0.0.1:8787/big-2mb` and click Send.
   - Write down what the panel shows: a result, "Request failed", or a spinner that never ends.
2. Run [Read the logs](#read-the-logs).
   - Write down whether any line explains the failure.
3. Send to `http://127.0.0.1:8787/json` again.
   - A green `200` badge appears: the panel still works after the failure.

## After testing

1. Stop the test server with Ctrl-C in terminal 2.
2. Send the result of each case (pass or fail, plus what you wrote down) back to the chat.
