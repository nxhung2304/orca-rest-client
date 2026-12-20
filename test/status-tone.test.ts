import { assert, test } from 'orca/testing'
import { statusTone } from '../src/status-tone'

test('status tone follows the status class', () => {
  assert.equal(statusTone(200), 'success')
  assert.equal(statusTone(304), 'accent')
  assert.equal(statusTone(404), 'warning')
  assert.equal(statusTone(500), 'danger')
})
