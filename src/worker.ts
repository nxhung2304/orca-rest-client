import type { OrcaWorkerApi, PanelRequestContext } from 'orca/worker'
import { REQUEST_TIMEOUT_MS } from './protocol'
import type { SendFailureKind, SendInput, SendResult } from './protocol'

const UNKNOWN_HOST_ERROR_CODE = 'ENOTFOUND'
const TIMEOUT_ERROR_NAME = 'TimeoutError'

function errorCauseCode(error: unknown): string | undefined {
  const cause = (error as { cause?: { code?: string } } | undefined)?.cause

  return cause?.code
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
        sizeBytes: body.byteLength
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
