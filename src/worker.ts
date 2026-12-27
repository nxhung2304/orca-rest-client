import type { OrcaWorkerApi, PanelRequestContext } from 'orca/worker'
import { BODY_GONE_CODE, BODY_PART_BYTES, MAX_KEPT_BODY_BYTES, REQUEST_TIMEOUT_MS } from './protocol'
import type {
  BodyPartInput,
  BodyPartOutput,
  ResponseHeader,
  SendFailureKind,
  SendInput,
  SendResult
} from './protocol'
import { cutToView } from './response-body'

const UNKNOWN_HOST_ERROR_CODE = 'ENOTFOUND'
const TIMEOUT_ERROR_NAME = 'TimeoutError'
const CONTENT_TYPE_HEADER = 'content-type'
const CHARSET_PATTERN = /;\s*charset\s*=\s*"?([^";\s]+)"?/i
const DEFAULT_CHARSET = 'utf-8'
const BASE64_CHUNK_BYTES = 32 * 1024
const BODY_GONE_MESSAGE = 'The body is no longer available'

type KeptBytes = { bytes: Uint8Array; isCut: boolean }

export type BodyStore = Map<string, { bodyId: string; bytes: Uint8Array }>

function errorCauseCode(error: unknown): string | undefined {
  const cause = (error as { cause?: { code?: string } } | undefined)?.cause

  return cause?.code
}

function collectHeaders(headers: Headers): ResponseHeader[] {
  const collected: ResponseHeader[] = []
  headers.forEach((value, name) => collected.push({ name, value }))

  return collected
}

function failureKind(error: unknown, context: PanelRequestContext): SendFailureKind {
  if (context.signal.aborted) {
    return 'cancelled'
  }

  if (error instanceof Error && error.name === TIMEOUT_ERROR_NAME) {
    return 'timeout'
  }

  if (errorCauseCode(error) === UNKNOWN_HOST_ERROR_CODE) {
    return 'unknownHost'
  }

  return 'network'
}

function charsetOf(contentType: string | null): string {
  const charsetMatch = contentType?.match(CHARSET_PATTERN)

  return charsetMatch ? charsetMatch[1] : DEFAULT_CHARSET
}

function decodeBody(body: Uint8Array, contentType: string | null): string {
  try {
    return new TextDecoder(charsetOf(contentType)).decode(body)
  } catch {
    return new TextDecoder(DEFAULT_CHARSET).decode(body)
  }
}

function joinChunks(chunks: Uint8Array[], totalBytes: number): Uint8Array {
  const joined = new Uint8Array(totalBytes)
  let offset = 0

  for (const chunk of chunks) {
    joined.set(chunk, offset)
    offset += chunk.byteLength
  }

  return joined
}

async function readKeptBytes(response: Response): Promise<KeptBytes> {
  const chunks: Uint8Array[] = []
  let keptByteLength = 0
  const reader = response.body?.getReader()

  while (reader) {
    const { done, value } = await reader.read()

    if (done) {
      break
    }

    const remainingBytes = MAX_KEPT_BODY_BYTES - keptByteLength

    if (value.byteLength > remainingBytes) {
      chunks.push(value.subarray(0, remainingBytes))
      await reader.cancel()

      return { bytes: joinChunks(chunks, MAX_KEPT_BODY_BYTES), isCut: true }
    }

    chunks.push(value)
    keptByteLength += value.byteLength
  }

  return { bytes: joinChunks(chunks, keptByteLength), isCut: false }
}

function toBase64(bytes: Uint8Array): string {
  let binaryText = ''

  for (let start = 0; start < bytes.length; start += BASE64_CHUNK_BYTES) {
    binaryText += String.fromCharCode(...bytes.subarray(start, start + BASE64_CHUNK_BYTES))
  }

  return btoa(binaryText)
}

export function createBodyPartHandler(bodyStore: BodyStore) {
  return (input: BodyPartInput, context: PanelRequestContext): BodyPartOutput => {
    const keptBody = bodyStore.get(context.panel.id)

    if (keptBody?.bodyId !== input.bodyId) {
      throw Object.assign(new Error(BODY_GONE_MESSAGE), { code: BODY_GONE_CODE })
    }

    const start = input.partIndex * BODY_PART_BYTES

    return { base64: toBase64(keptBody.bytes.subarray(start, start + BODY_PART_BYTES)) }
  }
}

export function createSendHandler(timeoutMs: number, bodyStore: BodyStore = new Map()) {
  return async (input: SendInput, context: PanelRequestContext): Promise<SendResult> => {
    const signal = AbortSignal.any([context.signal, AbortSignal.timeout(timeoutMs)])
    const startedAt = performance.now()

    try {
      const response = await fetch(input.url, { method: input.method, signal })
      const body = await readKeptBytes(response)
      signal.throwIfAborted()

      const view = cutToView(decodeBody(body.bytes, response.headers.get(CONTENT_TYPE_HEADER)))
      const bodyId = crypto.randomUUID()

      bodyStore.set(context.panel.id, { bodyId, bytes: body.bytes })

      return {
        ok: true,
        status: response.status,
        timeMs: Math.round(performance.now() - startedAt),
        sizeBytes: body.bytes.byteLength,
        bodyText: view.text,
        headers: collectHeaders(response.headers),
        bodyId,
        isBodyCut: body.isCut,
        isViewCut: view.isCut
      }
    } catch (error) {
      console.error(
        'send failed',
        input.method,
        error instanceof Error ? error.name : typeof error,
        errorCauseCode(error)
      )

      return {
        ok: false,
        kind: failureKind(error, context),
        message: error instanceof Error ? error.message : String(error)
      }
    }
  }
}

export default function activate(orca: OrcaWorkerApi): void {
  const { version } = (globalThis as unknown as { process: { version: string } }).process
  console.log(`worker Node version: ${version}`)
  const bodyStore: BodyStore = new Map()
  orca.panels.handle('send', createSendHandler(REQUEST_TIMEOUT_MS, bodyStore))
  orca.panels.handle('bodyPart', createBodyPartHandler(bodyStore))
}
