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
  plugin,
  read,
  set
} from 'orca'
import { HTTP_METHODS, REQUEST_TIMEOUT_MS } from './protocol'
import type { HttpMethod, ResponseHeader, SendFailureKind, SendResult } from './protocol'
import { formatResponseBody } from './response-body'
import { statusTone } from './status-tone'

type ResponseState = { phase: 'idle' } | { phase: 'loading' } | { phase: 'done'; result: SendResult }

const HOST_WAIT_GRACE_MS = 5_000
const HOST_WAIT_MS = REQUEST_TIMEOUT_MS + HOST_WAIT_GRACE_MS
const HOST_TIMEOUT_CODE = 'timeout'

const FAILURE_TEXT: Record<SendFailureKind, { title: string; advice: string }> = {
  network: { title: 'Request failed', advice: 'Check your connection and the URL, then send again.' },
  unknownHost: { title: 'Host not found', advice: 'Check the host name in the URL, then send again.' },
  timeout: { title: 'Request timed out', advice: 'The server did not answer in time. Try again later.' },
  cancelled: { title: 'Request cancelled', advice: 'Press Send to run it again.' }
}

const methodAtom = atom<HttpMethod>('GET')
const urlAtom = atom('')
const responseAtom = atom<ResponseState>({ phase: 'idle' })

let inFlightRequest: AbortController | undefined

function failureFromRejection(error: unknown): SendResult {
  const errorCode = (error as { code?: string }).code
  const message = error instanceof Error ? error.message : String(error)

  return { ok: false, kind: errorCode === HOST_TIMEOUT_CODE ? 'timeout' : 'network', message }
}

async function sendRequest(): Promise<void> {
  const controller = new AbortController()
  inFlightRequest = controller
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
}

function cancelRequest(): void {
  inFlightRequest?.abort()
  set(responseAtom, { phase: 'done', result: { ok: false, kind: 'cancelled', message: '' } })
}

function ResponseBody(props: { bodyText: string; headers: ResponseHeader[] }) {
  if (props.bodyText === '') {
    return <EmptyState title="No body" />
  }

  const { text, isJson } = formatResponseBody(props.bodyText, props.headers)

  return <CodeView label="Response body" code={text} language={isJson ? 'json' : undefined} lineNumbers wrap />
}

function ResponseHeaders(props: { headers: ResponseHeader[] }) {
  return (
    <KeyValue
      label="Response headers"
      items={props.headers.map((header) => ({ label: header.name, value: header.value, code: true }))}
    />
  )
}

function ResponseSummary(props: { result: Extract<SendResult, { ok: true }> }) {
  const { status, timeMs, sizeBytes } = props.result

  return (
    <Box direction="row" align="center" gap="sm">
      <Badge tone={statusTone(status)}>{status}</Badge>
      <Text muted size="sm">
        {timeMs} ms
      </Text>
      <Text muted size="sm">
        {sizeBytes} bytes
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
          <ResponseBody bodyText={result.bodyText} headers={result.headers} />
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
