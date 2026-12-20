# Risks to test: #4 Read response body and headers

- Answers over about 1 MiB fail, because Orca limits what the worker may return in one answer, and #4 sends the whole body (the cap comes with #5). The panel may then show "Request failed" with the network advice. Test: send to a 2 MB route and read the panel and the logs.
- Bodies longer than about 64 K characters show an Orca placeholder instead of the body. Pretty-printing makes JSON about 3 times longer, so a JSON body of about 22 KB or more can hit this too. Test: send a 70 KB body and check what the panel draws.
- One header value over 1,024 characters, or more than 200 headers, may hide the whole Headers tab behind a placeholder. Test: send to a route with a 1,500-character header and open the Headers tab.
- The chosen tab may go back to Response after each Send, because the panel redraws the response area while sending. Test: open Headers, press Send again, and see which tab is selected.
- The oldest supported Orca (1.4.248) may behave differently for headers and limits. Test: load the plugin with `scripts/orca-legacy.sh`, send to the cookies route and check that both cookies are listed once.
- Binary bodies (for example an image) are shown as replacement characters. Test: send to a route that returns binary bytes and check the panel does not break.
- When Orca refuses a large answer, nothing is written to the log, so the reason is invisible. Test: send to the 2 MB route, then read the plugin log and check whether any line explains the failure.
