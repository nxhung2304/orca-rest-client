import type { OrcaWorkerApi } from 'orca/worker'
import { createSendHandler } from '../../src/worker'

const SHORT_TIMEOUT_MS = 300

export default function activate(orca: OrcaWorkerApi): void {
  orca.panels.handle('send', createSendHandler(SHORT_TIMEOUT_MS))
}
