# Risks to test: #2 Local checks run with one command

- Fresh clone has no `.orca/types` or `node_modules`. Test: in a fresh worktree run `scripts/release-check.sh`; it must install and generate them by itself, then pass.
- First run needs internet to install TypeScript. Test: with network off after the first run, run the script; it must pass.
- A failing test must not hang the script. Test: make the sample test fail on purpose; the script must exit non-zero, name the step and not stay running.
- A delay longer than the client timeout must not keep the server open. Test: abort a request against a long delay and check the test finishes right after the abort.
- Test files are not type-checked. Test: add a type error in a test file; the script currently still passes (known, see PR decision).
- Test folder is counted as plugin content by Orca. Test: `orca plugin inspect . --json` and check the file count and catalog policy.
- Tests only run against the newest Orca. Test: run `orca plugin types` and the tests with the legacy app via `scripts/orca-legacy.sh`.
