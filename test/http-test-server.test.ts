import { afterEach, assert, mockHost, mountWorker, test } from 'orca/testing'
import * as fetchWorker from './fixtures/fetch-worker'
import { startTestServer } from './http-test-server'
import type { TestServer } from './http-test-server'

const LARGE_BODY_SIZE_BYTES = 5 * 1024 * 1024
const PENDING_DELAY_MS = 20_000
const SHORT_DELAY_MS = 100
const CLIENT_ABORT_MS = 200
const ABORT_TOLERANCE_MS = 5_000
const TIMER_TOLERANCE_MS = 10

let server: TestServer | undefined

afterEach(async () => {
  await server?.stop()
  server = undefined
})

async function mountFetchWorker() {
  return mountWorker(fetchWorker, { host: mockHost() })
}

test('worker reads the chosen status, headers and body', async () => {
  server = await startTestServer({
    status: 418,
    headers: { 'content-type': 'text/plain' },
    body: 'teapot'
  })
  const worker = await mountFetchWorker()

  const result = await worker.request('fetchForTest', { url: server.url })

  assert.deepEqual(result, { status: 418, contentType: 'text/plain', body: 'teapot' })
})

test('worker reads a body of the requested size', async () => {
  server = await startTestServer({ bodySizeBytes: LARGE_BODY_SIZE_BYTES })
  const worker = await mountFetchWorker()

  const result = (await worker.request('fetchForTest', { url: server.url })) as { body: string }

  assert.equal(result.body.length, LARGE_BODY_SIZE_BYTES)
})

test('client timeout ends the request without waiting for the full delay', async () => {
  server = await startTestServer({ delayMs: PENDING_DELAY_MS })
  const worker = await mountFetchWorker()
  const startedAt = Date.now()

  const result = await worker.request('fetchForTest', {
    url: server.url,
    abortAfterMs: CLIENT_ABORT_MS
  })

  assert.equal((result as { error: string }).error, 'TimeoutError')
  assert.ok(Date.now() - startedAt < ABORT_TOLERANCE_MS)
})

test('delayed response arrives after the chosen delay', async () => {
  server = await startTestServer({ delayMs: SHORT_DELAY_MS, body: 'late' })
  const worker = await mountFetchWorker()
  const startedAt = Date.now()

  const result = (await worker.request('fetchForTest', { url: server.url })) as { body: string }

  assert.equal(result.body, 'late')
  assert.ok(Date.now() - startedAt >= SHORT_DELAY_MS - TIMER_TOLERANCE_MS)
})
