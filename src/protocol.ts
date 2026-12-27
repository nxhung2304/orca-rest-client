export const REQUEST_TIMEOUT_MS = 30_000
export const MAX_KEPT_BODY_BYTES = 5 * 1024 * 1024
export const MAX_VIEW_LENGTH = 64 * 1024
export const BODY_PART_BYTES = 512 * 1024
export const BODY_GONE_CODE = 'conflict'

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
      bodyId: string
      isBodyCut: boolean
      isViewCut: boolean
    }
  | { ok: false; kind: SendFailureKind; message: string }

export type BodyPartInput = { bodyId: string; partIndex: number }

export type BodyPartOutput = { base64: string }

declare module 'orca' {
  interface PluginRequests {
    send: { input: SendInput; output: SendResult }
    bodyPart: { input: BodyPartInput; output: BodyPartOutput }
  }
}
