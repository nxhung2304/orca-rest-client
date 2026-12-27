import { afterEach, assert, mockHost, mountWorker, test } from 'orca/testing'
import type { SendResult } from '../src/protocol'
import * as sendWorker from '../src/worker'
import * as shortTimeoutWorker from './fixtures/short-timeout-worker'
import { startTestServer } from './http-test-server'
import type { TestServer } from './http-test-server'

const SLOW_RESPONSE_DELAY_MS = 20_000
const TIMEOUT_TOLERANCE_MS = 5_000
const UNRESOLVABLE_URL = 'http://nonexistent.invalid'
const MULTIBYTE_BODY = 'héllo'
const MULTIBYTE_BODY_SIZE_BYTES = 6

type SuccessResult = Extract<SendResult, { ok: true }>
type FailureResult = Extract<SendResult, { ok: false }>

let server: TestServer | undefined

afterEach(async () => {
  await server?.stop()
  server = undefined
})

async function send(
  workerModule: typeof sendWorker,
  method: string,
  url: string
): Promise<SendResult> {
  const worker = await mountWorker(workerModule, { host: mockHost() })

  return (await worker.request('send', { method, url })) as SendResult
}

function assertSuccess(result: SendResult): SuccessResult {
  assert.equal(result.ok, true)
  if (!result.ok) {
    throw new Error('expected a response')
  }

  return result
}

function assertFailure(result: SendResult): FailureResult {
  assert.equal(result.ok, false)
  if (result.ok) {
    throw new Error('expected a failure')
  }

  return result
}

test('send reports status, time and decoded size for a 200', async () => {
  server = await startTestServer({ status: 200, body: MULTIBYTE_BODY })

  const result = assertSuccess(await send(sendWorker, 'GET', server.url))

  assert.equal(result.status, 200)
  assert.equal(result.sizeBytes, MULTIBYTE_BODY_SIZE_BYTES)
  assert.ok(result.timeMs >= 0)
})

test('send reports a 404 as a response, not a failure', async () => {
  server = await startTestServer({ status: 404 })

  const result = assertSuccess(await send(sendWorker, 'GET', server.url))

  assert.equal(result.status, 404)
})

test('send reports a 500 as a response, not a failure', async () => {
  server = await startTestServer({ status: 500 })

  const result = assertSuccess(await send(sendWorker, 'GET', server.url))

  assert.equal(result.status, 500)
})

test('send reports size 0 for HEAD', async () => {
  server = await startTestServer({ body: MULTIBYTE_BODY })

  const result = assertSuccess(await send(sendWorker, 'HEAD', server.url))

  assert.equal(result.sizeBytes, 0)
})

test('send reports a timeout when the server is too slow', async () => {
  server = await startTestServer({ delayMs: SLOW_RESPONSE_DELAY_MS })
  const startedAt = Date.now()

  const result = assertFailure(await send(shortTimeoutWorker, 'GET', server.url))

  assert.equal(result.kind, 'timeout')
  assert.ok(Date.now() - startedAt < TIMEOUT_TOLERANCE_MS)
})

test('send reports an unknown host', async () => {
  const result = assertFailure(await send(sendWorker, 'GET', UNRESOLVABLE_URL))

  assert.equal(result.kind, 'unknownHost')
})

test('send reports a network failure when nothing listens on the port', async () => {
  const stoppedServer = await startTestServer()
  await stoppedServer.stop()

  const result = assertFailure(await send(sendWorker, 'GET', stoppedServer.url))

  assert.equal(result.kind, 'network')
})

test('send returns a JSON body and its headers', async () => {
  const jsonBody = '{"name":"orca"}'
  server = await startTestServer({ headers: { 'Content-Type': 'application/json' }, body: jsonBody })

  const result = assertSuccess(await send(sendWorker, 'GET', server.url))

  assert.equal(result.bodyText, jsonBody)
  assert.ok(result.headers.some((header) => header.name === 'content-type' && header.value === 'application/json'))
})

test('send strips a leading byte-order mark from the body', async () => {
  const bodyWithByteOrderMark = Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from('{}')])
  server = await startTestServer({ headers: { 'Content-Type': 'application/json' }, body: bodyWithByteOrderMark })

  const result = assertSuccess(await send(sendWorker, 'GET', server.url))

  assert.equal(result.bodyText, '{}')
})

test('send returns a text body as received', async () => {
  const textBody = 'plain héllo'
  server = await startTestServer({ headers: { 'Content-Type': 'text/plain; charset=utf-8' }, body: textBody })

  const result = assertSuccess(await send(sendWorker, 'GET', server.url))

  assert.equal(result.bodyText, textBody)
})

test('send decodes the body with the charset from Content-Type', async () => {
  const latin1Bytes = Buffer.from('café', 'latin1')
  server = await startTestServer({ headers: { 'Content-Type': 'text/plain; charset=iso-8859-1' }, body: latin1Bytes })

  const result = assertSuccess(await send(sendWorker, 'GET', server.url))

  assert.equal(result.bodyText, 'café')
  assert.equal(result.sizeBytes, latin1Bytes.byteLength)
})

test('send decodes the body as UTF-8 when the charset is unknown', async () => {
  const textBody = 'plain héllo'
  server = await startTestServer({ headers: { 'Content-Type': 'text/plain; charset=not-a-charset' }, body: textBody })

  const result = assertSuccess(await send(sendWorker, 'GET', server.url))

  assert.equal(result.bodyText, textBody)
})

test('send returns an empty body for a 204', async () => {
  server = await startTestServer({ status: 204 })

  const result = assertSuccess(await send(sendWorker, 'GET', server.url))

  assert.equal(result.bodyText, '')
  assert.equal(result.sizeBytes, 0)
})

test('send lists each Set-Cookie header as its own entry', async () => {
  server = await startTestServer({ headers: { 'Set-Cookie': ['first=1', 'second=2'] } })

  const result = assertSuccess(await send(sendWorker, 'GET', server.url))

  const cookieValues = result.headers
    .filter((header) => header.name === 'set-cookie')
    .map((header) => header.value)

  assert.deepEqual(cookieValues, ['first=1', 'second=2'])
})
