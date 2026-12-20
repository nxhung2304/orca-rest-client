# Design rules: orca-rest-client

## Source of truth
- The panel is a `components` panel: Orca draws every control with its own theme. The plugin sets no colors, fonts or CSS; light and dark come from Orca.
- No tokens.css / components.css: there is nothing for them to style.
- Only components available in Orca 1.4.248 (`engines.orca >=1.4.248`), `Box` included.

## Panel layout (top to bottom)
- Section tabs: Request | Collections | History | Env.
- Request section:
  1. Title row: request name (`Text` semibold, truncate, in `Box grow`) and a "Save to collection" `IconButton` on the right.
  2. URL row (`Box direction="row" align="center"`): method `Select` inside `Box shrink={false}` so it never truncates; URL `Input` inside `Box grow`; Send `Button variant="solid" tone="accent" size="md" icon="play"` at the right edge, same height as the URL input. The method `Select` is about 4 px shorter, because Orca's `Select` has no `size`.
  3. Environment row: active environment `Select` (options "No env" and environment names) inside `Box shrink={false}`, in the same column as the method; next to it the resolved URL preview (`Text` xs, muted, truncate, in `Box grow`).
  4. Request tabs: Query | Headers | Auth | Body.
  5. `Separator`, then the response area.
- Response area: status `Badge` (status tone), time and size as muted `Text`; tabs Response | Headers.

## Environment and variables
- One active environment for the whole plugin; it is picked in the Request environment row and managed in the Env tab.
- The resolved URL preview shows the URL after `{{variable}}` substitution.
- Secret variables show as `••••` in the preview, never as their value.
- A missing variable turns the preview into a warning (`Text tone="warning"`: "Missing variable: <names>. Pick an environment or define it in Env.") and disables Send.

## Components per job
- Key/value lists (Query, Headers, environment variables): `Table` (columns On, Key, Value) plus an edit form below: Key and Value `Input`s in a 2-column `Grid`, an Enabled `Checkbox`, buttons Add (no row selected) or Save + Remove (row selected).
- Auth and Body type: horizontal `RadioGroup`; token and password fields use `Input type="password"`.
- Body editor: `Textarea` (8 rows).
- Response body: `CodeView` with `language="json"` for JSON, line numbers, wrap; at most the first 64 KiB, with a `Callout` notice and a "Save to file" button when cut.
- Response headers: `KeyValue` with `code` values.
- Collections: `Tree` (collection > folder > request) with Add collection / Add folder buttons above; labels stay plain text.
- History: `Table` (Method `width: 'sm'`, URL `minWidth: 'md'`, Status `hideBelow: 'sm'`, When as relative time `hideBelow: 'md'`), no colors. "Clear history" danger ghost button above.

## Color rules
- Method `Badge` tones: GET success, POST warning, PUT and PATCH accent, DELETE danger, HEAD and OPTIONS neutral. Used only where a request is drawn with Badge/Text; the method `Select` and `Table` cells stay plain (Orca supports no tone there).
- Status tone: 2xx success, 3xx accent, 4xx warning, 5xx and network errors danger; used on the response status `Badge`.
- Tone only for meaning: danger also marks destructive actions.

## Narrow sidebar
- Design for 360 px first; check 360 and 480 px with `orca plugin shot --width`.
- Tables: main column gets `minWidth`; secondary columns use `hideBelow`.
- Never put a labelled `Checkbox` in the same `Row` as inputs: label lengths differ and push inputs out of line. Use a `Grid` for equal widths.

## States
- Idle: `EmptyState` "No response yet".
- Loading: `Spinner` with "Sending ..." and a Cancel button; Send disabled.
- Error: `Callout tone="danger"` with what failed and what to do (e.g. raise the timeout in Settings).
- Secrets unavailable (`secrets.protection` = `unavailable`): `Callout tone="warning"`; secret values are not saved.

## Always / Never
- Always: check each changed screen with `orca plugin check` and `orca plugin shot` at 360 px.
- Never: emoji as icons, custom HTML/CSS, hex colors, a second panel for the same job.

## Decision log
- 2026-12-19: components sidebar panel, no visual tokens (Orca owns the theme).
- 2026-12-19: key/value editing as Table + form, chosen over inline input rows because inline rows misaligned at 360 px.
- 2026-12-19: response body view capped at 64 KiB (CodeView limit); full body via Save to file.
- 2026-12-19: minimum Orca raised to 1.4.248 to use `Box` (URL fills the row, Send at the right edge with equal height).
- 2026-12-19: method `Select` stays plain (Orca Select cannot be colored); method colors via `Badge` tones (owner's choice over `Text` tones).
- 2026-12-19: History stays a `Table` without colors (owner's choice); Method column widened to `sm` so the header is not cut.
- 2026-12-20: URL row changed from `align="stretch"` to `align="center"`, with Send `size="md"`. Checked at 360 px: `stretch` does not stretch the controls, so URL was taller than Method and Send. Method is still about 4 px shorter (Select has no `size`).
- 2026-12-19: environment selector under the method, next to the resolved URL preview (option C), chosen over a full-width top bar, a compact right-aligned bar, the title row, and the Thunder Client style Env tab only.
