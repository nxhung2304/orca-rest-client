# Risks to test: #4 Read response body and headers

- Answers over about 1 MiB fail, because Orca limits what the worker may return in one answer, and #4 sends the whole body (the cap comes with #5). The panel may then show "Request failed" with the network advice. Test: send to a 2 MB route and read the panel and the logs.
  - Result: confirmed in real Orca (case 11): the panel shows "Request failed", 2026-12-20.
- Bodies longer than about 64 K characters show an Orca placeholder instead of the body. Pretty-printing makes JSON about 3 times longer, so a JSON body of about 22 KB or more can hit this too. Test: send a 70 KB body and check what the panel draws.
  - Result: confirmed in real Orca (case 10): a 70 KB body shows an Orca placeholder, 2026-12-20.
- One header value over 1,024 characters, or more than 200 headers, may hide the whole Headers tab behind a placeholder. Test: send to a route with a 1,500-character header and open the Headers tab.
  - Result: confirmed in real Orca (case 9): the Headers tab shows "KeyValue is not available in this version of Orca", 2026-12-20.
  - Fixed in code commit b0a29b3 (names and values cut to 1,024 characters, at most 200 rows). Panel test confirms Orca reports no warning. Case 9 passed in real Orca, 2026-12-20.
- The chosen tab may go back to Response after each Send, because the panel redraws the response area while sending. Test: open Headers, press Send again, and see which tab is selected.
  - Result: confirmed in real Orca (case 8): the tab goes back to Response, 2026-12-20.
- The oldest supported Orca (1.4.248) may behave differently for headers and limits. Test: load the plugin with `scripts/orca-legacy.sh`, send to the cookies route and check that both cookies are listed once.
- Binary bodies (for example an image) are shown as replacement characters. Test: send to a route that returns binary bytes and check the panel does not break.
- When Orca refuses a large answer, nothing is written to the log, so the reason is invisible. Test: send to the 2 MB route, then read the plugin log and check whether any line explains the failure.
  - Result: confirmed in real Orca (case 9 and case 11): the log has only "worker Node version" lines and nothing about the refused 2 MB answer, 2026-12-20.
