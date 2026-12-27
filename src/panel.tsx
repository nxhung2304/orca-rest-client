import {
  Badge,
  Box,
  Button,
  Callout,
  CodeView,
  EmptyState,
  Input,
  KeyValue,
  Select,
  Separator,
  Spinner,
  Tab,
  Tabs,
  Text,
  atom,
  files,
  plugin,
  read,
  set
} from 'orca'
import { buildHeaderRows } from './header-rows'
import {
  BODY_GONE_CODE,
  BODY_PART_BYTES,
  HTTP_METHODS,
  MAX_KEPT_BODY_BYTES,
  MAX_VIEW_LENGTH,
  REQUEST_TIMEOUT_MS
} from './protocol'
import type { HttpMethod, ResponseHeader, SendFailureKind, SendResult } from './protocol'
import { buildResponseView, suggestedFileName } from './response-body'
import { statusTone } from './status-tone'

type ResponseState = { phase: 'idle' } | { phase: 'loading' } | { phase: 'done'; result: SendResult }

type SuccessResult = Extract<SendResult, { ok: true }>

type BodyFilePhase = 'preparing' | 'ready' | 'failed'

const HOST_WAIT_GRACE_MS = 5_000
const HOST_WAIT_MS = REQUEST_TIMEOUT_MS + HOST_WAIT_GRACE_MS
const HOST_TIMEOUT_CODE = 'timeout'
const MAX_PART_RETRIES = 2
const BYTES_PER_MEGABYTE = 1024 * 1024
const KEPT_BODY_SIZE_LABEL = `${MAX_KEPT_BODY_BYTES / BYTES_PER_MEGABYTE} MB`
const CUT_BODY_TITLE = `Body cut at ${KEPT_BODY_SIZE_LABEL}`
const CUT_BODY_TEXT =
  `The server sent more than ${KEPT_BODY_SIZE_LABEL}. Only the first ${KEPT_BODY_SIZE_LABEL} was kept; ` +
  `the view shows the first ${MAX_VIEW_LENGTH} characters.`
const SAVE_REFUSED_TEXT = 'Orca did not open the save dialog. Press Save to file again.'

const FAILURE_TEXT: Record<SendFailureKind, { title: string; advice: string }> = {
  network: { title: 'Request failed', advice: 'Check your connection and the URL, then send again.' },
  unknownHost: { title: 'Host not found', advice: 'Check the host name in the URL, then send again.' },
  timeout: { title: 'Request timed out', advice: 'The server did not answer in time. Try again later.' },
  cancelled: { title: 'Request cancelled', advice: 'Press Send to run it again.' }
}

const methodAtom = atom<HttpMethod>('GET')
const urlAtom = atom('')
const responseAtom = atom<ResponseState>({ phase: 'idle' })
const bodyFileAtom = atom<BodyFilePhase>('preparing')
const isSaveRefusedAtom = atom(false)

let inFlightRequest: AbortController | undefined
let fullBody: ArrayBuffer | undefined

function errorCodeOf(error: unknown): string | undefined {
  return (error as { code?: string }).code
}

function failureFromRejection(error: unknown): SendResult {
  const message = error instanceof Error ? error.message : String(error)

  return { ok: false, kind: errorCodeOf(error) === HOST_TIMEOUT_CODE ? 'timeout' : 'network', message }
}

async function fetchBodyPart(bodyId: string, partIndex: number, signal: AbortSignal): Promise<string> {
  for (let retryCount = 0; ; retryCount += 1) {
    try {
      const part = await plugin.request('bodyPart', { bodyId, partIndex }, { signal })

      return part.base64
    } catch (error) {
      if (signal.aborted) {
        throw error
      }

      console.warn('body part request failed', errorCodeOf(error))

      const isBodyGone = errorCodeOf(error) === BODY_GONE_CODE
      const isOutOfRetries = retryCount === MAX_PART_RETRIES

      if (isBodyGone || isOutOfRetries) {
        throw error
      }
    }
  }
}

function writeBase64(target: Uint8Array, offset: number, base64: string): void {
  const binaryText = atob(base64)

  for (let index = 0; index < binaryText.length; index += 1) {
    target[offset + index] = binaryText.charCodeAt(index)
  }
}

async function fetchFullBody(result: SuccessResult, signal: AbortSignal): Promise<ArrayBuffer> {
  const body = new ArrayBuffer(result.sizeBytes)
  const bytes = new Uint8Array(body)

  for (let partIndex = 0; partIndex * BODY_PART_BYTES < result.sizeBytes; partIndex += 1) {
    signal.throwIfAborted()

    const base64 = await fetchBodyPart(result.bodyId, partIndex, signal)
    writeBase64(bytes, partIndex * BODY_PART_BYTES, base64)
  }

  return body
}

async function prepareBodyFile(result: SuccessResult, signal: AbortSignal): Promise<void> {
  try {
    const body = await fetchFullBody(result, signal)

    if (signal.aborted) {
      return
    }

    fullBody = body
    set(bodyFileAtom, 'ready')
  } catch (error) {
    if (signal.aborted) {
      return
    }

    console.warn('could not prepare the file', errorCodeOf(error))
    set(bodyFileAtom, 'failed')
  }
}

function needsFullBody(result: SuccessResult): boolean {
  return result.isBodyCut || buildResponseView(result.bodyText, result.headers, result.isViewCut).isCut
}

async function saveBody(headers: ResponseHeader[]): Promise<void> {
  const body = fullBody

  if (!body) {
    return
  }

  set(isSaveRefusedAtom, false)

  try {
    await files.saveAs({ suggestedName: suggestedFileName(headers), data: body })
  } catch (error) {
    console.warn('save to file refused', errorCodeOf(error))
    set(isSaveRefusedAtom, true)
  }
}

async function sendRequest(): Promise<void> {
  inFlightRequest?.abort()
  const controller = new AbortController()
  inFlightRequest = controller
  fullBody = undefined
  set(bodyFileAtom, 'preparing')
  set(isSaveRefusedAtom, false)
  set(responseAtom, { phase: 'loading' })

  let result: SendResult
  try {
    result = await plugin.request(
      'send',
      { method: read(methodAtom), url: read(urlAtom) },
      { signal: controller.signal, timeoutMs: HOST_WAIT_MS }
    )
  } catch (error) {
    result = failureFromRejection(error)
  }

  if (controller.signal.aborted) {
    return
  }

  set(responseAtom, { phase: 'done', result })

  if (result.ok && needsFullBody(result)) {
    await prepareBodyFile(result, controller.signal)
  }
}

function cancelRequest(): void {
  inFlightRequest?.abort()
  set(responseAtom, { phase: 'done', result: { ok: false, kind: 'cancelled', message: '' } })
}

function FailedBodyNotice(props: { isBodyCut: boolean }) {
  return (
    <Box gap="sm">
      {props.isBodyCut && (
        <Callout tone="warning" title={CUT_BODY_TITLE}>
          {CUT_BODY_TEXT}
        </Callout>
      )}
      <Callout tone="danger" title="Could not prepare the file">
        Could not fetch the full body. Press Send again, then save.
      </Callout>
    </Box>
  )
}

function CutBodyNotice(props: { result: SuccessResult }) {
  const { sizeBytes, isBodyCut, headers } = props.result
  const bodyFilePhase = read(bodyFileAtom)

  if (bodyFilePhase === 'failed') {
    return <FailedBodyNotice isBodyCut={isBodyCut} />
  }

  const title = isBodyCut ? CUT_BODY_TITLE : 'Showing the start of the body'
  const explanation = isBodyCut
    ? CUT_BODY_TEXT
    : `The view shows the first ${MAX_VIEW_LENGTH} characters of ${sizeBytes} bytes. ` +
      'Save it to a file to see all of it.'

  return (
    <Callout tone={isBodyCut ? 'warning' : 'neutral'} title={title}>
      <Box gap="xs">
        <Text size="sm">{explanation}</Text>
        <Box direction="row">
          <Button
            variant="outline"
            icon="download"
            disabled={bodyFilePhase === 'preparing'}
            onPress={() => saveBody(headers)}
          >
            {bodyFilePhase === 'preparing' ? 'Preparing file ...' : 'Save to file'}
          </Button>
        </Box>
        {read(isSaveRefusedAtom) && (
          <Text tone="warning" size="sm">
            {SAVE_REFUSED_TEXT}
          </Text>
        )}
      </Box>
    </Callout>
  )
}

function ResponseBody(props: { result: SuccessResult }) {
  const { bodyText, headers, isViewCut, isBodyCut } = props.result

  if (bodyText === '') {
    return <EmptyState title="No body" />
  }

  const { text, isJson, isCut } = buildResponseView(bodyText, headers, isViewCut)

  const hasCutBody = isCut || isBodyCut

  return (
    <Box gap="sm">
      {hasCutBody && <CutBodyNotice result={props.result} />}
      <CodeView label="Response body" code={text} language={isJson ? 'json' : undefined} lineNumbers wrap />
    </Box>
  )
}

function ResponseHeaders(props: { headers: ResponseHeader[] }) {
  return (
    <KeyValue
      label="Response headers"
      items={buildHeaderRows(props.headers)}
    />
  )
}

function ResponseSummary(props: { result: SuccessResult }) {
  const { status, timeMs, sizeBytes, isBodyCut } = props.result
  const sizeText = isBodyCut ? `${sizeBytes} bytes (cut)` : `${sizeBytes} bytes`

  return (
    <Box direction="row" align="center" gap="sm">
      <Badge tone={statusTone(status)}>{status}</Badge>
      <Text muted size="sm">
        {timeMs} ms
      </Text>
      <Text muted size="sm">
        {sizeText}
      </Text>
    </Box>
  )
}

function ResponseArea() {
  const response = read(responseAtom)

  if (response.phase === 'idle') {
    return <EmptyState title="No response yet" />
  }

  if (response.phase === 'loading') {
    return (
      <Box direction="row" align="center" gap="sm">
        <Spinner label="Sending ..." />
        <Button variant="outline" onPress={cancelRequest}>
          Cancel
        </Button>
      </Box>
    )
  }

  const { result } = response

  if (!result.ok) {
    const { title, advice } = FAILURE_TEXT[result.kind]

    return (
      <Callout tone={result.kind === 'cancelled' ? 'neutral' : 'danger'} title={title}>
        {advice}
      </Callout>
    )
  }

  return (
    <Box gap="sm">
      <ResponseSummary result={result} />
      <Tabs label="Response sections" defaultValue="response">
        <Tab value="response" label="Response">
          <ResponseBody result={result} />
        </Tab>
        <Tab value="headers" label="Headers">
          <ResponseHeaders headers={result.headers} />
        </Tab>
      </Tabs>
    </Box>
  )
}

function RequestSection() {
  const isSending = read(responseAtom).phase === 'loading'
  const isUrlEmpty = read(urlAtom).trim() === ''

  return (
    <Box gap="sm">
      <Box direction="row" align="center" gap="xs">
        <Box shrink={false}>
          <Select
            label="Method"
            labelHidden
            value={read(methodAtom)}
            options={HTTP_METHODS.map((method) => ({ value: method, label: method }))}
            onChange={(value) => set(methodAtom, value as HttpMethod)}
          />
        </Box>
        <Box grow>
          <Input
            label="URL"
            labelHidden
            placeholder="https://example.com"
            value={read(urlAtom)}
            onChange={(value) => set(urlAtom, value)}
          />
        </Box>
        <Button
          variant="solid"
          tone="accent"
          size="md"
          icon="play"
          disabled={isSending || isUrlEmpty}
          onPress={sendRequest}
        >
          Send
        </Button>
      </Box>
      <Separator />
      <ResponseArea />
    </Box>
  )
}

export default function Panel() {
  return (
    <Tabs label="Sections" defaultValue="request">
      <Tab value="request" label="Request">
        <RequestSection />
      </Tab>
      <Tab value="collections" label="Collections">
        <EmptyState title="No collections yet" />
      </Tab>
      <Tab value="history" label="History">
        <EmptyState title="No history yet" />
      </Tab>
      <Tab value="env" label="Env">
        <EmptyState title="No environments yet" />
      </Tab>
    </Tabs>
  )
}
