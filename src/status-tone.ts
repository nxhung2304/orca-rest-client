import type { Tone } from 'orca'

const SERVER_ERROR_MIN_STATUS = 500
const CLIENT_ERROR_MIN_STATUS = 400
const REDIRECT_MIN_STATUS = 300

export function statusTone(status: number): Tone {
  if (status >= SERVER_ERROR_MIN_STATUS) {
    return 'danger'
  }

  if (status >= CLIENT_ERROR_MIN_STATUS) {
    return 'warning'
  }

  if (status >= REDIRECT_MIN_STATUS) {
    return 'accent'
  }

  return 'success'
}
