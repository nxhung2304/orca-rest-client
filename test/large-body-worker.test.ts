import { afterEach, assert, mockHost, mountWorker, test } from 'orca/testing'
import type { PanelRequestContext } from 'orca/worker'
import {
  BODY_GONE_CODE,
  BODY_PART_BYTES,
  MAX_KEPT_BODY_BYTES,
  MAX_VIEW_LENGTH,
  REQUEST_TIMEOUT_MS
} from '../src/protocol'
import type { SendResult } from '../src/protocol'
import * as sendWorker from '../src/worker'
import { startTestServer } from './http-test-server'
import type { TestServer } from './http-test-server'

const SIX_MEGABYTES = 6 * 1024 * 1024
const MULTIPART_BODY_SIZE_BYTES = 2 * BODY_PART_BYTES + 123
const BYTE_VALUES = 256
const SLOW_RESPONSE_DELAY_MS = 20_000
const SHORT_TIMEOUT_MS = 50
const SLOW_CANCEL_MS = 200
const FIRST_PANEL_ID = 'first-panel'

type SuccessResult = Extract<SendResult, { ok: true }>
type Worker = Awaited<ReturnType<typeof mountWorker>>

let server: TestServer | undefined

afterEach(async () => {
  await server?.stop()
  server = undefined
})

async function startWorker(): Promise<Worker> {
  return mountWorker(sendWorker, { host: mockHost() })
}

async function send(worker: Worker, url: string): Promise<SuccessResult> {
  const result = (await worker.request('send', { method: 'GET', url })) as SendResult

  if (!result.ok) {
    throw new Error('expected a response')
  }

  return result
}

async function keptBytes(worker: Worker, result: SuccessResult): Promise<Buffer> {
  const parts: Buffer[] = []

  for (let partIndex = 0; partIndex * BODY_PART_BYTES < result.sizeBytes; partIndex += 1) {
    const part = (await worker.request('bodyPart', { bodyId: result.bodyId, partIndex })) as { base64: string }
    parts.push(Buffer.from(part.base64, 'base64'))
  }

  return Buffer.concat(parts)
}

function patternedBody(sizeBytes: number): Buffer {
  return Buffer.from(Array.from({ length: sizeBytes }, (_, index) => index % BYTE_VALUES))
}

function panelContext(id: string, signal = new AbortController().signal): PanelRequestContext {
  return { panel: { id, surface: 'panel', contributionId: 'rest-client' }, signal }
}

function isBodyGone(error: unknown): boolean {
  return (error as { code?: string }).code === BODY_GONE_CODE
}

test('a 6 MB response comes back cut at 5 MB with the cut flag set', async () => {
  server = await startTestServer({ bodySizeBytes: SIX_MEGABYTES })
  const worker = await startWorker()

  const result = await send(worker, server.url)

  assert.equal(result.isBodyCut, true)
  assert.equal(result.isViewCut, true)
  assert.equal(result.sizeBytes, MAX_KEPT_BODY_BYTES)
  assert.equal(result.bodyText.length, MAX_VIEW_LENGTH)
  assert.equal((await keptBytes(worker, result)).byteLength, MAX_KEPT_BODY_BYTES)
})

test('a body of exactly 5 MB is not cut', async () => {
  server = await startTestServer({ bodySizeBytes: MAX_KEPT_BODY_BYTES })

  const result = await send(await startWorker(), server.url)

  assert.equal(result.isBodyCut, false)
  assert.equal(result.sizeBytes, MAX_KEPT_BODY_BYTES)
})

test('the parts join back to every byte the server sent', async () => {
  const body = patternedBody(MULTIPART_BODY_SIZE_BYTES)
  server = await startTestServer({ body })
  const worker = await startWorker()

  const result = await send(worker, server.url)

  assert.ok((await keptBytes(worker, result)).equals(body))
})

test('a body of exactly the view length is not cut for the view', async () => {
  server = await startTestServer({ bodySizeBytes: MAX_VIEW_LENGTH })

  const result = await send(await startWorker(), server.url)

  assert.equal(result.isViewCut, false)
  assert.equal(result.bodyText.length, MAX_VIEW_LENGTH)
})

test('the view cut does not split a surrogate pair', async () => {
  server = await startTestServer({ body: `${'x'.repeat(MAX_VIEW_LENGTH - 1)}😀` })

  const result = await send(await startWorker(), server.url)

  assert.equal(result.isViewCut, true)
  assert.equal(result.bodyText, 'x'.repeat(MAX_VIEW_LENGTH - 1))
})

test('an empty body is kept as no bytes', async () => {
  server = await startTestServer({ status: 204 })

  const result = await send(await startWorker(), server.url)

  assert.equal(result.sizeBytes, 0)
  assert.equal(result.isBodyCut, false)
  assert.equal(result.isViewCut, false)
})

test('a new send replaces the body of the panel', async () => {
  server = await startTestServer({ body: 'first' })
  const worker = await startWorker()
  const first = await send(worker, server.url)

  await send(worker, server.url)

  await assert.rejects(worker.request('bodyPart', { bodyId: first.bodyId, partIndex: 0 }), isBodyGone)
})

test('two panels keep their own bodies', async () => {
  server = await startTestServer({ body: 'shared' })
  const bodyStore: sendWorker.BodyStore = new Map()
  const sendHandler = sendWorker.createSendHandler(REQUEST_TIMEOUT_MS, bodyStore)
  const bodyPartHandler = sendWorker.createBodyPartHandler(bodyStore)
  const input = { method: 'GET' as const, url: server.url }
  const first = await sendHandler(input, panelContext(FIRST_PANEL_ID))

  if (!first.ok) {
    throw new Error('expected a response')
  }

  await sendHandler(input, panelContext('second-panel'))
  const part = bodyPartHandler({ bodyId: first.bodyId, partIndex: 0 }, panelContext(FIRST_PANEL_ID))

  assert.equal(String(Buffer.from(part.base64, 'base64')), 'shared')
})

test('a cancelled send keeps no body', async () => {
  server = await startTestServer({ delayMs: SLOW_RESPONSE_DELAY_MS })
  const bodyStore: sendWorker.BodyStore = new Map()
  const sendHandler = sendWorker.createSendHandler(REQUEST_TIMEOUT_MS, bodyStore)
  const controller = new AbortController()

  const pending = sendHandler({ method: 'GET', url: server.url }, panelContext(FIRST_PANEL_ID, controller.signal))
  controller.abort()

  assert.equal((await pending).ok, false)
  assert.equal(bodyStore.size, 0)
})

function responseWithSlowCancel(): Response {
  const body = new ReadableStream<Uint8Array>({
    start: (controller) => controller.enqueue(new Uint8Array(MAX_KEPT_BODY_BYTES + 1)),
    cancel: () => new Promise<void>((resolve) => setTimeout(resolve, SLOW_CANCEL_MS))
  })

  return new Response(body)
}

test('a timeout while the cut body is cancelled fails the send', async () => {
  const realFetch = globalThis.fetch
  globalThis.fetch = async () => responseWithSlowCancel()
  const bodyStore: sendWorker.BodyStore = new Map()
  const sendHandler = sendWorker.createSendHandler(SHORT_TIMEOUT_MS, bodyStore)

  try {
    const result = await sendHandler({ method: 'GET', url: 'http://example.test' }, panelContext(FIRST_PANEL_ID))

    assert.equal(result.ok, false)
    assert.equal(!result.ok && result.kind, 'timeout')
    assert.equal(bodyStore.size, 0)
  } finally {
    globalThis.fetch = realFetch
  }
})
