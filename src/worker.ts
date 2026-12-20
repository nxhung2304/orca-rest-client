import type { OrcaWorkerApi, PanelRequestContext } from 'orca/worker'
import { REQUEST_TIMEOUT_MS } from './protocol'
import type { ResponseHeader, SendFailureKind, SendInput, SendResult } from './protocol'

const UNKNOWN_HOST_ERROR_CODE = 'ENOTFOUND'
const TIMEOUT_ERROR_NAME = 'TimeoutError'
const CONTENT_TYPE_HEADER = 'content-type'
const CHARSET_PATTERN = /;\s*charset\s*=\s*"?([^";\s]+)"?/i
const DEFAULT_CHARSET = 'utf-8'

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

function decodeBody(body: ArrayBuffer, contentType: string | null): string {
  try {
    return new TextDecoder(charsetOf(contentType)).decode(body)
  } catch {
    return new TextDecoder(DEFAULT_CHARSET).decode(body)
  }
}

export function createSendHandler(timeoutMs: number) {
  return async (input: SendInput, context: PanelRequestContext): Promise<SendResult> => {
    const signal = AbortSignal.any([context.signal, AbortSignal.timeout(timeoutMs)])
    const startedAt = performance.now()

    try {
      const response = await fetch(input.url, { method: input.method, signal })
      const body = await response.arrayBuffer()

      return {
        ok: true,
        status: response.status,
        timeMs: Math.round(performance.now() - startedAt),
        sizeBytes: body.byteLength,
        bodyText: decodeBody(body, response.headers.get(CONTENT_TYPE_HEADER)),
        headers: collectHeaders(response.headers)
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
  orca.panels.handle('send', createSendHandler(REQUEST_TIMEOUT_MS))
}
