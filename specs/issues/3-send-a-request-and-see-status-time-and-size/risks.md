# Risks to test: #3 Send a request and see status, time and size

- Cancel may only stop the panel from waiting, while the worker keeps the request running. Test: send to a slow local server, press Cancel after 1 s, and check whether the server sees the connection close.
  - Result: passed in real Orca (case 2), 2026-12-20.
- The worker's own abort signal may not fire when the panel cancels, so a PUT or DELETE could still reach the server. Test: log the signal state in the worker when Cancel is pressed, in real Orca.
  - Result: passed in real Orca (case 2), 2026-12-20.
- With the network down, the error code may differ from the unknown-host one, so the panel shows "Request failed" instead of "Host not found". Test: turn Wi-Fi off, send to `https://example.com` and to `https://nonexistent.invalid`, and read the logged error code.
  - Result: passed in real Orca (case 6), 2026-12-20.
- The older Orca (1.4.248) may run the worker on a Node version without `AbortSignal.any`, so every Send would fail. Test: load the plugin with `scripts/orca-legacy.sh`, read the worker log for the Node version and `typeof AbortSignal.any`.
  - Result: passed in real Orca (case 7), 2026-12-20.
- The host's 30 s wait and the worker's 30 s timeout can end at the same moment, so the panel may show a timeout from either side. Test: send to a local server that answers after 35 s and check the panel shows "Request timed out".
  - Result: passed in real Orca (case 4), 2026-12-20.
- A late answer could overwrite "Request cancelled" if Cancel is pressed just before the answer arrives. Test: server delay 300 ms, press Cancel at about 290 ms several times, and check the panel never leaves "Request cancelled".
  - Result: passed in real Orca (case 3), 2026-12-20.
- The panel was not checked at 360 px, and the Send button height is unconfirmed. Test: `orca plugin shot` at 360 px and check the URL row.
  - Result: passed in real Orca (case 1 and 360 px shot; Method stays about 4 px shorter by design), 2026-12-20.
- Failures outside the four kinds (bad URL, `ftp://`, certificate error) show the network advice. Test: send `example.com`, `ftp://x` and an https URL to a plain-http server and read the callout.
- A 3xx result is rarely shown, since redirects are followed. Test: a route that returns 304 and check the status badge tone.
