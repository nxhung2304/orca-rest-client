import type { OrcaWorkerApi } from 'orca/worker'

type FetchInput = { url: string; abortAfterMs?: number }

export default function activate(orca: OrcaWorkerApi): void {
  orca.panels.handle('fetchForTest', async (input) => {
    const { url, abortAfterMs } = input as FetchInput
    const signal = abortAfterMs === undefined ? undefined : AbortSignal.timeout(abortAfterMs)

    try {
      const response = await fetch(url, { signal })
      const body = await response.text()

      return { status: response.status, contentType: response.headers.get('content-type'), body }
    } catch (error) {
      const { name, message } = error as Error

      return { error: name, message }
    }
  })
}
