import { assert, test } from 'orca/testing'
import { formatResponseBody } from '../src/response-body'

const JSON_HEADERS = [{ name: 'content-type', value: 'application/json; charset=utf-8' }]
const TEXT_HEADERS = [{ name: 'content-type', value: 'text/plain' }]
const MINIFIED_JSON = '{"name":"orca","tags":["a","b"]}'
const PLAIN_TEXT = 'plain words'
const BROKEN_JSON = '{"broken":'
const PRETTY_JSON = '{\n  "name": "orca",\n  "tags": [\n    "a",\n    "b"\n  ]\n}'

test('a JSON body is pretty-printed and marked as JSON', () => {
  const formatted = formatResponseBody(MINIFIED_JSON, JSON_HEADERS)

  assert.equal(formatted.text, PRETTY_JSON)
  assert.equal(formatted.isJson, true)
})

test('a +json content type is treated as JSON', () => {
  const headers = [{ name: 'Content-Type', value: 'application/problem+json' }]

  const formatted = formatResponseBody(MINIFIED_JSON, headers)

  assert.equal(formatted.text, PRETTY_JSON)
  assert.equal(formatted.isJson, true)
})

test('a text body is shown as received, even when it parses as JSON', () => {
  const formatted = formatResponseBody(MINIFIED_JSON, TEXT_HEADERS)

  assert.equal(formatted.text, MINIFIED_JSON)
  assert.equal(formatted.isJson, false)
})

test('a body without a content type is shown as received', () => {
  const formatted = formatResponseBody(PLAIN_TEXT, [])

  assert.equal(formatted.text, PLAIN_TEXT)
  assert.equal(formatted.isJson, false)
})

test('an invalid JSON body labelled JSON is shown as received', () => {
  const formatted = formatResponseBody(BROKEN_JSON, JSON_HEADERS)

  assert.equal(formatted.text, BROKEN_JSON)
  assert.equal(formatted.isJson, false)
})

test('an empty body stays empty', () => {
  const formatted = formatResponseBody('', JSON_HEADERS)

  assert.equal(formatted.text, '')
  assert.equal(formatted.isJson, false)
})

test('a 20-digit integer keeps its exact digits', () => {
  const formatted = formatResponseBody('{"id":12345678901234567890}', JSON_HEADERS)

  assert.equal(formatted.text, '{\n  "id": 12345678901234567890\n}')
})

test('a number written as 1.0 keeps its form', () => {
  const formatted = formatResponseBody('{"price":1.0,"big":1e3}', JSON_HEADERS)

  assert.equal(formatted.text, '{\n  "price": 1.0,\n  "big": 1e3\n}')
})

test('a repeated key is kept', () => {
  const formatted = formatResponseBody('{"a":1,"a":2}', JSON_HEADERS)

  assert.equal(formatted.text, '{\n  "a": 1,\n  "a": 2\n}')
})

test('a string with braces, commas and an escaped quote is kept unchanged', () => {
  const formatted = formatResponseBody('{"text":"{a, b} \\"q\\", [c]"}', JSON_HEADERS)

  assert.equal(formatted.text, '{\n  "text": "{a, b} \\"q\\", [c]"\n}')
})

test('empty objects and arrays stay on one line', () => {
  const formatted = formatResponseBody('{"a":{},"b":[ ]}', JSON_HEADERS)

  assert.equal(formatted.text, '{\n  "a": {},\n  "b": []\n}')
})
