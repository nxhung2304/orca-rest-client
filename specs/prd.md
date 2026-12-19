# PRD: orca-rest-client

## Goals
- Test HTTP APIs inside Orca without opening another app (Postman, Thunder Client, curl).
- Publish the plugin to the Orca catalog for other Orca users.

## Non-goals
- Out of scope: scripting, request chaining, collection runner, WebSocket, gRPC, sync, team sharing, cloud accounts.
- Later: GUI tests, cURL import, code snippets, Postman import, GraphQL, OAuth2 and API key auth, multipart and file upload, cookies, proxy and self-signed certificate settings, a custom editor for request files.

## Users
- The owner: tests APIs daily while working in Orca on macOS.
- Other Orca users: install from the catalog and use it the same way.

## MVP scope
- In: F1–F12.
- Cut order if time runs short: F8 (folders), then F10 (history).

## Features

### F1 Send request (P0)
Pick a method, enter a URL, press Send.
- [ ] A GET to a URL that returns 200 shows status 200.
- [ ] Methods GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS can be chosen.
- [ ] Network down, unknown host or timeout shows a clear error, and the panel stays usable.
- [ ] The timeout comes from settings (F11).

### F2 Query params (P0)
Key/value query params synced both ways with the URL.
- [ ] Typing `?a=1&b=2` in the URL shows 2 rows in Query.
- [ ] Editing or deleting a row updates the URL.
- [ ] Special characters are URL-encoded correctly.

### F3 Headers (P0)
Key/value request headers, each with an on/off toggle.
- [ ] Enabled headers are sent; disabled ones are not.
- [ ] Default headers from settings are sent; a request header with the same name overrides one.

### F4 Body (P0)
Body type: JSON, raw, form-urlencoded.
- [ ] JSON sends `Content-Type: application/json` and reports invalid JSON before sending.
- [ ] form-urlencoded sends `a=1&b=2` with `Content-Type: application/x-www-form-urlencoded`.
- [ ] Raw sends the text exactly as typed.
- [ ] GET and HEAD send no body.

### F5 Auth (P0)
Auth type: None, Bearer, Basic.
- [ ] Bearer sends `Authorization: Bearer <token>`.
- [ ] Basic sends the correct base64 of `user:pass`.
- [ ] An Authorization header typed in Headers overrides the Auth tab.

### F6 Response view (P0)
Status, time, size, body and headers of the response.
- [ ] Shows status code, time in ms and size in bytes.
- [ ] A JSON body is pretty-printed; any other body is shown as-is.
- [ ] The Headers tab lists every response header.
- [ ] A body up to 5 MB is kept and can be saved to a file; a larger body is truncated at 5 MB with a notice.
- [ ] The body view shows at most the first 64 KiB, with a notice when the body is longer, and the panel stays usable.

### F7 Collections (P0)
Save, open, rename and delete requests in collections.
- [ ] A saved request is still there after restarting Orca.
- [ ] Opening a saved request fills every tab.
- [ ] Rename and delete work.

### F8 Folders (P1)
Folders inside a collection.
- [ ] Create, rename and delete folders.
- [ ] Move a request into a folder.
- [ ] Deleting a folder asks for confirmation.

### F9 Environments (P0)
Environments with `{{variable}}` substitution; secret values kept in secret storage.
- [ ] Switching the active environment changes what `{{baseUrl}}` resolves to.
- [ ] Substitution works in URL, query, headers, body and auth.
- [ ] An unknown variable is reported by name.
- [ ] Secret values never appear in plugin storage, history or collections.

### F10 History (P1)
List of sent requests.
- [ ] Each send adds a row with method, URL, status and time sent.
- [ ] Opening a row refills the request with `{{variables}}` unresolved.
- [ ] A clear-all action exists.
- [ ] Keeps the latest 200 entries.

### F11 Settings (P0)
Request timeout and default headers.
- [ ] Changing the timeout or default headers applies to the next request.

### F12 Publish readiness (P0)
Ready for the Orca catalog.
- [ ] `orca plugin check` passes.
- [ ] README covers install and usage for new users.
- [ ] Works on Orca 1.4.248 and 1.4.314.

## Open questions
- (assumption) Body truncation limit 5 MB and history size 200 are first guesses; adjust after real use.
- For plan-stack: panel kind is already decided (`components` sidebar panel); how storage is split between collections, environments and history is a stack decision.
