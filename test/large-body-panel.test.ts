import { assert, hostError, mockHost, mount, test } from 'orca/testing'
import type { MockHostOptions, TestPanel } from 'orca/testing'
import * as panelModule from '../src/panel'
import { BODY_GONE_CODE, BODY_PART_BYTES, MAX_KEPT_BODY_BYTES, MAX_VIEW_LENGTH } from '../src/protocol'
import type { BodyPartInput, SendResult } from '../src/protocol'

const LONG_BODY = 'abc'.repeat(BODY_PART_BYTES / 2)
const WIDE_JSON_ITEM_COUNT = 7_000
const WIDE_JSON_BODY = `[${'[0],'.repeat(WIDE_JSON_ITEM_COUNT)}0]`
const SAVE_BUTTON = { type: 'Button', text: 'Save to file' }
const FAILED_CALLOUT = { type: 'Callout', label: 'Could not prepare the file' }
const PART_ATTEMPTS = 3

type SuccessResult = Extract<SendResult, { ok: true }>

function response(body: string, overrides: Partial<SuccessResult> = {}, contentType = 'text/plain'): SuccessResult {
  return {
    ok: true,
    status: 200,
    timeMs: 5,
    sizeBytes: Buffer.byteLength(body),
    bodyText: body.slice(0, MAX_VIEW_LENGTH),
    headers: [{ name: 'content-type', value: contentType }],
    bodyId: 'body-1',
    isBodyCut: false,
    isViewCut: body.length > MAX_VIEW_LENGTH,
    ...overrides
  }
}

function partOf(body: string) {
  return ({ partIndex }: BodyPartInput) => {
    const start = partIndex * BODY_PART_BYTES

    return { base64: Buffer.from(body).subarray(start, start + BODY_PART_BYTES).toString('base64') }
  }
}

async function sendInPanel(options: MockHostOptions): Promise<TestPanel> {
  const panel = await mount(panelModule, { host: mockHost(options) })
  await panel.type({ label: 'URL' }, 'http://example.test')
  await panel.press({ text: 'Send' })

  return panel
}

function partRequestCount(panel: TestPanel): number {
  const requests = panel.host.callsOf('plugin.request')

  return requests.filter((params) => (params as { name: string }).name === 'bodyPart').length
}

function savedFile(panel: TestPanel): { suggestedName: string; data: ArrayBuffer } {
  return panel.host.callsOf('files.saveAs')[0] as { suggestedName: string; data: ArrayBuffer }
}

function savedText(panel: TestPanel): string {
  return Buffer.from(savedFile(panel).data).toString()
}

test('a body that fits the view has no notice, no save button and fetches nothing', async () => {
  const panel = await sendInPanel({ requests: { send: response('short') } })

  assert.equal(panel.find({ type: 'Callout' }), null)
  assert.equal(panel.find(SAVE_BUTTON), null)
  assert.equal(partRequestCount(panel), 0)
})

test('a long body shows a notice and Save to file writes every byte', async () => {
  const panel = await sendInPanel({ requests: { send: response(LONG_BODY), bodyPart: partOf(LONG_BODY) } })

  assert.ok(panel.find({ type: 'Callout', label: 'Showing the start of the body' }))
  assert.equal(panel.host.callsOf('files.saveAs').length, 0)

  await panel.press(SAVE_BUTTON)

  assert.equal(savedFile(panel).suggestedName, 'response.txt')
  assert.equal(savedText(panel), LONG_BODY)
  assert.deepEqual(panel.refusals, [])
  assert.deepEqual(panel.warnings, [])
})

test('a short JSON body whose pretty text is too long is cut and can be saved whole', async () => {
  assert.ok(WIDE_JSON_BODY.length < MAX_VIEW_LENGTH)
  const panel = await sendInPanel({
    requests: { send: response(WIDE_JSON_BODY, {}, 'application/json'), bodyPart: partOf(WIDE_JSON_BODY) }
  })
  const codeView = panel.find({ type: 'CodeView' })

  await panel.press(SAVE_BUTTON)

  assert.equal((codeView?.props.code as string).length, MAX_VIEW_LENGTH)
  assert.equal(codeView?.props.language, undefined)
  assert.equal(savedFile(panel).suggestedName, 'response.json')
  assert.equal(savedText(panel), WIDE_JSON_BODY)
})

test('a body cut at 5 MB warns and marks the size', async () => {
  const panel = await sendInPanel({
    requests: {
      send: response(LONG_BODY, { isBodyCut: true, sizeBytes: MAX_KEPT_BODY_BYTES }),
      bodyPart: { base64: '' }
    }
  })

  assert.equal(panel.find({ type: 'Callout', label: 'Body cut at 5 MB' })?.props.tone, 'warning')
  assert.ok(panel.find({ text: `${MAX_KEPT_BODY_BYTES} bytes (cut)` }))
})

test('a part that fails once is fetched again', async () => {
  let failures = 1
  const panel = await sendInPanel({
    requests: {
      send: response(LONG_BODY),
      bodyPart: (input: BodyPartInput) => {
        if (failures > 0) {
          failures -= 1
          throw hostError('timeout')
        }

        return partOf(LONG_BODY)(input)
      }
    }
  })

  await panel.press(SAVE_BUTTON)

  assert.equal(savedText(panel), LONG_BODY)
})

test('a part that keeps failing asks for Send again after two retries', async () => {
  const panel = await sendInPanel({
    requests: {
      send: response(LONG_BODY),
      bodyPart: () => {
        throw hostError('timeout')
      }
    }
  })

  assert.ok(panel.find(FAILED_CALLOUT))
  assert.equal(panel.find(SAVE_BUTTON), null)
  assert.equal(partRequestCount(panel), PART_ATTEMPTS)
})

test('a body the worker no longer has asks for Send again at once', async () => {
  const panel = await sendInPanel({
    requests: {
      send: response(LONG_BODY),
      bodyPart: () => {
        throw hostError(BODY_GONE_CODE)
      }
    }
  })

  assert.ok(panel.find(FAILED_CALLOUT))
  assert.equal(partRequestCount(panel), 1)
})

test('a cut body that cannot be fetched keeps the cut warning above the failure', async () => {
  const panel = await sendInPanel({
    requests: {
      send: response(LONG_BODY, { isBodyCut: true, sizeBytes: MAX_KEPT_BODY_BYTES }),
      bodyPart: () => {
        throw hostError(BODY_GONE_CODE)
      }
    }
  })
  const callouts = panel.findAll({ type: 'Callout' })

  assert.deepEqual(
    callouts.map((callout) => callout.props.tone),
    ['warning', 'danger']
  )
  assert.equal(
    panel.find(FAILED_CALLOUT)?.text,
    'Could not prepare the file Could not fetch the full body. Press Send again, then save.'
  )
})

test('a refused save keeps the button and asks to press again', async () => {
  const panel = await sendInPanel({
    requests: { send: response(LONG_BODY), bodyPart: partOf(LONG_BODY) },
    results: {
      'files.saveAs': () => {
        throw hostError('not_permitted')
      }
    }
  })

  await panel.press(SAVE_BUTTON)

  assert.ok(panel.find({ text: 'Orca did not open the save dialog. Press Save to file again.' }))
  assert.ok(panel.find(SAVE_BUTTON))
})

test('a new send drops the parts of the previous body', async () => {
  let releasePart = () => {}
  let markPartRequested = () => {}
  const partRequested = new Promise<void>((resolve) => {
    markPartRequested = resolve
  })
  let sendCount = 0
  const host = mockHost({
    requests: {
      send: () => {
        sendCount += 1

        return sendCount === 1 ? response(LONG_BODY) : response('short')
      },
      bodyPart: (input: BodyPartInput) =>
        new Promise((resolve) => {
          releasePart = () => resolve(partOf(LONG_BODY)(input))
          markPartRequested()
        })
    }
  })
  const panel = await mount(panelModule, { host })
  await panel.type({ label: 'URL' }, 'http://example.test')

  const firstSend = panel.press({ text: 'Send' })
  await partRequested
  const secondSend = panel.press({ text: 'Send' })
  releasePart()
  await Promise.all([firstSend, secondSend])

  assert.equal(panel.find({ type: 'Callout' }), null)
  assert.equal(partRequestCount(panel), 1)
})
