export const REQUEST_TIMEOUT_MS = 30_000

export const HTTP_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'] as const

export type HttpMethod = (typeof HTTP_METHODS)[number]

export type SendInput = { method: HttpMethod; url: string }

export type SendFailureKind = 'network' | 'unknownHost' | 'timeout' | 'cancelled'

export type ResponseHeader = { name: string; value: string }

export type SendResult =
  | {
      ok: true
      status: number
      timeMs: number
      sizeBytes: number
      bodyText: string
      headers: ResponseHeader[]
    }
  | { ok: false; kind: SendFailureKind; message: string }

declare module 'orca' {
  interface PluginRequests {
    send: { input: SendInput; output: SendResult }
  }
}
