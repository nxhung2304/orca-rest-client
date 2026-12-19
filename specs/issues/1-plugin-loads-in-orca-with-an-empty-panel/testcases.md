## Related
- [Original issue](../1-plugin-loads-in-orca-with-an-empty-panel.md)
- [Risks to test](./risks.md)

# Testcases: #1 Plugin loads in Orca with an empty panel

Status: case 3 passed. Case 2 passed, the PNG is not attached to the PR yet. Case 1 is partial, the owner has not clicked the other three tabs yet.

## Already passing (automated, 1.4.314 typings)

Run in the project folder:

```bash
orca plugin check . && orca plugin validate . && orca plugin types . && npx -y -p typescript@5 tsc --noEmit -p .
```

Expected: exit code 0.

## Why these cases are manual

- They need a real Orca window and the owner's approval of the trusted plugin.
- No debug trigger fits: a forced state would not prove that Orca itself loads the plugin.

## Setup (once)

1. Open a terminal in the project folder.
2. Load the plugin.
   ```bash
   orca plugin dev load . --json
   ```
   Expected: exit code 3 with `approval_required` and a fingerprint.
3. Owner only: re-run with the approval.
   ```bash
   orca plugin dev load . --approve <fingerprint>
   ```
   Expected: the plugin `nxhung2304.rest-client` is loaded.
4. After a code edit, Orca reloads by itself. After a manifest or access change, repeat steps 2 and 3.

## Cases

### 1. Loads in the current Orca (1.4.314) with four empty tabs

1. Run [Open the panel](#open-the-panel).
   Expected: "Rest Client" shows in the right sidebar.
2. Click each tab.
   - Request shows "No request yet".
   - Collections shows "No collections yet".
   - History shows "No history yet".
   - Env shows "No environments yet".
3. Run [Read the logs](#read-the-logs).
   Expected: no error lines.

Result 2026-12-19 on commit 66dacec: partial. `dev load` reported already approved, `open` showed the panel, `logs` printed no lines, and the shot showed the four tabs and "No request yet". Not yet checked: clicking Collections, History and Env.

### 2. 360 px screenshot

1. Run [Take the 360 px screenshot](#take-the-360-px-screenshot).
   Expected: the PNG is saved.
2. Open the PNG.
   Expected: four tabs and the empty state are fully visible, nothing clipped.
3. Attach the PNG to the PR before it leaves draft.

Result 2026-12-19 on commit 66dacec: passed. The 360x823 PNG shows the four tabs and "No request yet" with nothing clipped. Not attached to the PR yet.

### 3. Loads on the Orca 1.4.248 floor

1. Owner only: quit every Orca window (Cmd+Q). The script refuses to run while one is open.
2. Run the legacy app.
   ```bash
   scripts/orca-legacy.sh backup && scripts/orca-legacy.sh open
   ```
   Expected: Orca 1.4.248 starts.
3. Repeat the Setup steps 2 and 3, then case 1 steps 1 to 3.
   Expected: same four tabs and empty states, no warnings in the logs.
4. Quit Orca 1.4.248, then restore the data.
   ```bash
   scripts/orca-legacy.sh restore
   ```
   Expected: `restored ... from ...`.

Result 2026-12-19 on commit 66dacec: passed. The 1.4.248 CLI loaded the plugin (already approved), `open` showed the panel, `logs` printed no lines, and the 360 px shot showed the four tabs and "No request yet". The owner clicked the other three tabs and saw their empty states. The shot is not usable as PR evidence because an Orca dialog covered the panel, so the clean shot comes from case 2. Use the 1.4.248 CLI at `.orca-legacy/Orca-1.4.248/Orca.app/Contents/Resources/bin/orca`, since `orca` on PATH is 1.4.314.

## Shared commands

### Open the panel

```bash
orca plugin open nxhung2304.rest-client
```

### Read the logs

```bash
orca plugin logs nxhung2304.rest-client
```

### Take the 360 px screenshot

```bash
orca plugin shot nxhung2304.rest-client --width 360 --out /tmp/rest-client-360.png
```
