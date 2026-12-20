## Related
- [Original issue](../3-send-a-request-and-see-status-time-and-size.md)
- [Risks to test](./risks.md)
- [Review log](./comment.log)
- [Testcases (Vietnamese)](./testcases-vi.md)

# Testcases: #3 Send a request and see status, time and size

## Automated (already passing)

The worker side is covered by the automated tests:
- 200 / 404 / 500 come back as responses.
- Size counts decoded bytes, and HEAD has size 0.
- Timeout, unknown host and connection refused are covered.
- Status colours are covered.

Run from the project folder. Expected: the last line is `release-check: all checks passed`.

```bash
scripts/release-check.sh
```

The cases below only check what needs the real Orca panel and worker.

## Before you start

You need:
- Orca open. These steps were checked on Orca 1.4.314.
- A terminal where `orca` and `node` both work.
- Terminal 1 for commands.
- Terminal 2 for the test server.

The two `[DEBUG-send]` log lines exist only in the worktree's working tree, and they are not in the PR. That is why the plugin must be loaded from the worktree folder.

## Setup (once)

1. In terminal 1, run [Reload the plugin](#reload-the-plugin).
   - Expected: the output contains `"ok": true` and `"approval": "already-approved"`.
   - If it says the folder is not loaded, run [Load the plugin](#load-the-plugin), then reload again.
2. Run [Open the panel](#open-the-panel).
   - Expected: "Rest Client" opens in the right sidebar on the Request tab.
3. In terminal 2, run [Start the test server](#start-the-test-server).
   - Expected: `test server ready on http://127.0.0.1:8787`.
   - If it fails with `EADDRINUSE`, run [Free port 8787](#free-port-8787) in terminal 1, then start the server again.
4. In terminal 1, run [Read the logs](#read-the-logs).
   - Expected: the line `[DEBUG-send] AbortSignal.any function` and the line `worker Node version: v...`.
   - If both are missing, click Send once in the panel and read the logs again. The worker only starts on the first request.

Between cases, leave the test server running. Every case starts from a fresh Send.

## Shared commands

### Load the plugin

```bash
orca plugin dev load ~/Dev/personal/orca-http-client.feature-hung--3-send-a-request-and-see-status-time-and-size --json
```

### Reload the plugin

```bash
orca plugin dev reload ~/Dev/personal/orca-http-client.feature-hung--3-send-a-request-and-see-status-time-and-size --json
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

Paths:
- `/status/<code>` answers with that code right away.
- `/delay/<ms>` answers with 200 after that many milliseconds.
- Every other path answers with 200 right away.

The server prints `request` when a request arrives and `closed` when its connection ends. Stop it with Ctrl-C.

```bash
node -e "require('http').createServer((q,s)=>{const p=q.url.split('/');console.log(new Date().toISOString(),'request',q.method,q.url);q.on('close',()=>console.log(new Date().toISOString(),'closed',q.url));const ms=p[1]==='delay'?Number(p[2]):0;const code=p[1]==='status'?Number(p[2]):200;setTimeout(()=>{s.writeHead(code);s.end('hello')},ms)}).listen(8787,'127.0.0.1',()=>console.log('test server ready on http://127.0.0.1:8787'))"
```

### Free port 8787

```bash
lsof -nP -iTCP:8787 -sTCP:LISTEN -t | xargs kill
```

## Cases

### 1. Panel states and status colours

- [x] Result: passed (owner ran it on 2026-12-20 against commit 1ccb2c4 plus uncommitted panel row fix and [DEBUG-send] lines).

1. Look at the panel before sending anything.
   - The response area shows "No response yet".
   - Send is disabled, because the URL is empty.
2. Type `http://127.0.0.1:8787/` in the URL field.
   - Send becomes enabled.
3. Leave the method on GET and click Send.
   - A green `200` badge appears.
   - The time shows as `<number> ms` and the size as `5 bytes`.
4. Set the URL to `http://127.0.0.1:8787/status/404` and click Send.
   - A yellow (warning) `404` badge appears.
5. Set the URL to `http://127.0.0.1:8787/status/500` and click Send.
   - A red (danger) `500` badge appears.
6. Set the URL to `http://127.0.0.1:8787/status/301` and click Send.
   - A blue (accent) `301` badge appears.
7. Set the URL to `http://127.0.0.1:8787/delay/5000` and click Send. Look at the panel within 5 s.
   - The panel shows the spinner "Sending ..." and a Cancel button.
   - Send is disabled.
   - After about 5 s, a green `200` badge appears.

### 2. Cancel stops the request in the worker

- [x] Result: passed (owner ran it on 2026-12-20 against commit 1ccb2c4 plus uncommitted panel row fix and [DEBUG-send] lines).

1. Set the URL to `http://127.0.0.1:8787/delay/35000` and click Send.
   - Terminal 2 prints `request GET /delay/35000`.
2. Wait about 2 s, then click Cancel.
   - The panel shows "Request cancelled".
3. Look at terminal 2.
   - Pass: `closed /delay/35000` is printed within 1 s of the Cancel click.
   - Fail: `closed` is printed only about 30 s later. This means Cancel only stops the panel from waiting. Write that down as the result.
4. Run [Read the logs](#read-the-logs).
   - Pass: a `[DEBUG-send] aborted` line with the time of the Cancel click.
   - Fail: no `[DEBUG-send] aborted` line. The panel's Cancel does not reach the worker.

### 3. A late answer does not replace "Request cancelled"

- [x] Result: passed (owner ran it on 2026-12-20 against commit 1ccb2c4 plus uncommitted panel row fix and [DEBUG-send] lines).

1. Set the URL to `http://127.0.0.1:8787/delay/3000` and click Send.
2. Click Cancel within 1 s.
   - The panel shows "Request cancelled".
3. Wait 5 s without touching the panel.
   - Pass: the panel still shows "Request cancelled", with no `200` badge.

### 4. Timeout

- [x] Result: passed (owner ran it on 2026-12-20 against commit 1ccb2c4 plus uncommitted panel row fix and [DEBUG-send] lines).

1. Set the URL to `http://127.0.0.1:8787/delay/35000` and click Send. Wait 35 s.
   - Pass: a red callout "Request timed out".
   - Fail: "Request failed" or "Request cancelled". Write down which one appeared.
2. Run [Read the logs](#read-the-logs).
   - Expected: a `send failed GET TimeoutError` line, or no worker line at all if the host timed out first. Write down which one appeared.

### 5. Error messages and the next Send

- [x] Result: passed (owner ran it on 2026-12-20 against commit 1ccb2c4 plus uncommitted panel row fix and [DEBUG-send] lines).

1. Set the URL to `http://nonexistent.invalid` and click Send.
   - A red callout "Host not found".
2. Set the URL to `http://127.0.0.1:9` and click Send.
   - A red callout "Request failed".
3. Set the URL to `http://127.0.0.1:8787/` and click Send.
   - A green `200` badge. The panel still works after the errors.
4. Run [Read the logs](#read-the-logs).
   - Expected: `send failed GET TypeError ENOTFOUND` and `send failed GET TypeError ECONNREFUSED`.
   - Expected: no line contains the URL.

### 6. Wi-Fi off

- [x] Result: passed (owner ran it on 2026-12-20 against commit 1ccb2c4 plus uncommitted panel row fix and [DEBUG-send] lines).

This case needs the real network, so it cannot be simulated.
1. Turn Wi-Fi off, and unplug the cable if there is one.
2. Set the URL to `https://example.com` and click Send.
   - Write down the callout title.
3. Set the URL to `https://nonexistent.invalid` and click Send.
   - Expected: "Host not found".
4. Run [Read the logs](#read-the-logs).
   - Write down the error code on the last two `send failed` lines, such as `ENOTFOUND` or `EAI_AGAIN`.
5. Turn Wi-Fi back on.

If step 2 shows "Host not found" or a code other than `ENOTFOUND`, report it. The unknown-host mapping then needs another look.

### 7. Old Orca 1.4.248

- [x] Result: passed (owner ran it on 2026-12-20 against commit 1ccb2c4 plus uncommitted panel row fix and [DEBUG-send] lines).

Do this case last. It quits Orca, which also ends any Claude chat running inside Orca. The script backs up the Orca data first and restores it at the end. The first run downloads Orca 1.4.248 from GitHub with `gh`.
1. Quit Orca with Cmd+Q, then run this in a normal terminal (not inside Orca):

   ```bash
   ~/Dev/personal/orca-http-client.feature-hung--3-send-a-request-and-see-status-time-and-size/scripts/orca-legacy.sh backup
   ```

   - Expected: `backup saved: ...`.
2. Start the old Orca:

   ```bash
   ~/Dev/personal/orca-http-client.feature-hung--3-send-a-request-and-see-status-time-and-size/scripts/orca-legacy.sh open
   ```

   - Expected: `Orca 1.4.248 started`, and the old Orca window opens.
3. Run [Load the plugin](#load-the-plugin), then [Open the panel](#open-the-panel).
   - Not yet checked: whether the `orca` command talks to the old app. If it fails, write down the error and go to step 6.
4. Set the URL to `https://example.com`, click Send, then run [Read the logs](#read-the-logs).
   - Pass: a `200` badge in the panel.
   - Pass: `worker Node version: v20.3.0` or later in the logs.
   - Pass: `[DEBUG-send] AbortSignal.any function` in the logs.
5. Write down the Node version.
6. Quit the old Orca with Cmd+Q, then restore the data:

   ```bash
   ~/Dev/personal/orca-http-client.feature-hung--3-send-a-request-and-see-status-time-and-size/scripts/orca-legacy.sh restore
   ```

   - Expected: `restored ... from ...`.
7. Open the normal Orca again.

## After testing

1. Stop the test server with Ctrl-C in terminal 2.
2. Send the results of each case (pass or fail, plus what you wrote down) back to the chat. The two `[DEBUG-send]` lines will be removed before the next commit.
