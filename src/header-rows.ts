import type { ResponseHeader } from './protocol'

const MAX_TEXT_LENGTH = 1024
const MAX_ROWS = 200
const ELLIPSIS = '…'
const OVERFLOW_LABEL = 'More headers'

export type HeaderRow = { label: string; value: string; code: boolean }

function truncate(text: string): string {
  if (text.length <= MAX_TEXT_LENGTH) {
    return text
  }

  return text.slice(0, MAX_TEXT_LENGTH - ELLIPSIS.length) + ELLIPSIS
}

function toRow(header: ResponseHeader): HeaderRow {
  return { label: truncate(header.name), value: truncate(header.value), code: true }
}

export function buildHeaderRows(headers: readonly ResponseHeader[]): HeaderRow[] {
  if (headers.length <= MAX_ROWS) {
    return headers.map(toRow)
  }

  const shownCount = MAX_ROWS - 1
  const hiddenCount = headers.length - shownCount
  const overflowRow: HeaderRow = { label: OVERFLOW_LABEL, value: `${hiddenCount} not shown`, code: false }

  return [...headers.slice(0, shownCount).map(toRow), overflowRow]
}
