import { assert, test } from 'orca/testing'
import { buildHeaderRows } from '../src/header-rows'

const MAX_LENGTH = 1024
const ELLIPSIS = '…'
const OVER_LIMIT_LENGTH = 1500

function makeHeaders(count: number) {
  return Array.from({ length: count }, (_, index) => ({ name: `x-header-${index}`, value: `value-${index}` }))
}

test('normal headers are passed through as code rows', () => {
  const rows = buildHeaderRows([{ name: 'content-type', value: 'text/plain' }])

  assert.deepEqual(rows, [{ label: 'content-type', value: 'text/plain', code: true }])
})

test('a value of exactly 1,024 characters is unchanged', () => {
  const value = 'a'.repeat(MAX_LENGTH)

  const rows = buildHeaderRows([{ name: 'x-long', value }])

  assert.equal(rows[0].value, value)
})

test('a 1,500-character value is cut to 1,024 characters ending in an ellipsis', () => {
  const rows = buildHeaderRows([{ name: 'x-long', value: 'a'.repeat(OVER_LIMIT_LENGTH) }])

  assert.equal(rows[0].value, 'a'.repeat(MAX_LENGTH - 1) + ELLIPSIS)
  assert.equal(rows[0].value.length, MAX_LENGTH)
})

test('a long name is cut the same way', () => {
  const rows = buildHeaderRows([{ name: 'n'.repeat(OVER_LIMIT_LENGTH), value: 'ok' }])

  assert.equal(rows[0].label, 'n'.repeat(MAX_LENGTH - 1) + ELLIPSIS)
  assert.equal(rows[0].label.length, MAX_LENGTH)
})

test('200 headers stay 200 rows with no extra row', () => {
  const rows = buildHeaderRows(makeHeaders(200))

  assert.equal(rows.length, 200)
  assert.equal(rows[199].label, 'x-header-199')
})

test('250 headers become 200 rows ending with a count of the hidden ones', () => {
  const rows = buildHeaderRows(makeHeaders(250))

  assert.equal(rows.length, 200)
  assert.equal(rows[198].label, 'x-header-198')
  assert.equal(rows[199].label, 'More headers')
  assert.equal(rows[199].value, '51 not shown')
})
