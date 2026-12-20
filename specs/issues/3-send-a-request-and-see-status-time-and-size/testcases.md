## Related
- [Original issue](../3-send-a-request-and-see-status-time-and-size.md)
- [Risks to test](./risks.md)

# Testcases: #3 Send a request and see status, time and size

## Automated

Run in the project folder:

```bash
scripts/release-check.sh
```

Expected: exit code 0. It covers 200, 404, 500, timeout, unknown host and the status colours.

## Why these cases are manual

- Cancel, the host timeout, Wi-Fi off and the 360 px view need the real Orca panel and worker. The worker tests cannot abort the host request.
- Debug triggers are in the working tree only, tagged `[DEBUG-send]`, never committed:
  - Worker logs `[DEBUG-send] aborted` when its abort signal fires.
  - Worker logs `[DEBUG-send] AbortSignal.any` with its type at start.

## Setup (once)

1. Open a terminal in the project folder.
2. [Load the plugin](#load-the-plugin).
   Expected: the plugin `nxhung2304.rest-client` is loaded.
3. [Open the panel](#open-the-panel).
   Expected: "Rest Client" shows in the right sidebar on the Request tab.
4. After any code edit, run [Reload the plugin](#reload-the-plugin) so the worker and panel code is loaded again.

### Load the plugin

```bash
cd ~/Dev/personal/orca-http-client.feature-hung--3-send-a-request-and-see-status-time-and-size && orca plugin dev load . --json
```

### Reload the plugin

```bash
cd ~/Dev/personal/orca-http-client.feature-hung--3-send-a-request-and-see-status-time-and-size && orca plugin dev reload . --json
```

### Open the panel

```bash
orca plugin open nxhung2304.rest-client
```

### Read the logs

```bash
orca plugin logs nxhung2304.rest-client
```

### Start a slow server

Answers after 35 s, prints when a request arrives and when its connection closes. Stop it with Ctrl-C.

```bash
node -e "require('http').createServer((q,s)=>{console.log(new Date().toISOString(),'request');q.on('close',()=>console.log(new Date().toISOString(),'closed'));setTimeout(()=>s.end('late'),35000)}).listen(8787,'127.0.0.1')"
```

### Start a fast server

Answers after 300 ms. Stop it with Ctrl-C.

```bash
node -e "require('http').createServer((q,s)=>setTimeout(()=>s.end('ok'),300)).listen(8788,'127.0.0.1')"
```

## Cases

### 1. Cancel reaches the worker and the server

Trigger: debug log `[DEBUG-send] aborted`, plus the slow server's own log.

1. Run [Start a slow server](#start-a-slow-server) in a second terminal.
2. In the panel, set the URL to `http://127.0.0.1:8787` and click Send.
   Expected: "Sending ..." and a Cancel button show.
   Expected: the server prints `request`.
3. After 1 s, click Cancel.
   Expected: the panel shows "Request cancelled".
4. Run [Read the logs](#read-the-logs).
   Expected for pass: a `[DEBUG-send] aborted` line, and the server printed `closed` right after Cancel.
   Expected for fail: no such line, and `closed` only after about 30 s. Record "Cancel only stops waiting in the panel".

### 2. Late answer does not overwrite "Request cancelled"

Trigger: fast server with a 300 ms delay.

1. Run [Start a fast server](#start-a-fast-server) in a second terminal.
2. Set the URL to `http://127.0.0.1:8788`, click Send, then click Cancel at about 290 ms. Repeat 10 times.
   Expected: the panel always ends on "Request cancelled", never on a status badge.

### 3. Host timeout against the 30 s timeout

Trigger: slow server (answers after 35 s).

1. Run [Start a slow server](#start-a-slow-server).
2. Set the URL to `http://127.0.0.1:8787` and click Send. Wait 35 s.
   Expected: the panel shows "Request timed out", not "Request failed".

### 4. Node version and `AbortSignal.any` on the older Orca

Trigger: debug log `[DEBUG-send] AbortSignal.any`.

1. Quit every Orca window, then run `scripts/orca-legacy.sh` as the README describes, and load the plugin.
2. Run [Read the logs](#read-the-logs).
   Expected for pass: `worker Node version: v20.3.0` or later and `[DEBUG-send] AbortSignal.any function`.
3. Click Send on `http://127.0.0.1:8788` with the fast server running.
   Expected: a status badge shows.
4. Record the Node version in `specs/techstack.md`.

## Cases that stay fully manual

- Wi-Fi off: needs the real network. Turn Wi-Fi off, send to `https://example.com` and `https://nonexistent.invalid`, run [Read the logs](#read-the-logs). Expected: "Host not found" for the second; write down the logged error codes for both. Add `EAI_AGAIN` to the mapping only if the logs show it.
- 360 px screenshot: needs the real panel rendering. Run `orca plugin shot nxhung2304.rest-client --width 360 --out /tmp/rest-client-360.png`, then open the PNG. Expected: URL row fits, Send is the same height as the inputs.
