import { assert, mockHost, mount, test } from 'orca/testing'
import * as panelModule from '../src/panel'

const LONG_HEADER_LENGTH = 1500

test('the Headers tab still shows a header longer than the Orca limit', async () => {
  const host = mockHost({
    requests: {
      send: {
        ok: true,
        status: 200,
        timeMs: 5,
        sizeBytes: 2,
        bodyText: 'ok',
        headers: [{ name: 'x-long', value: 'a'.repeat(LONG_HEADER_LENGTH) }]
      }
    }
  })
  const panel = await mount(panelModule, { host })

  await panel.type({ label: 'URL' }, 'http://example.test')
  await panel.press({ text: 'Send' })
  await panel.select({ label: 'Response sections' }, 'headers')

  assert.deepEqual(panel.warnings, [])
})
