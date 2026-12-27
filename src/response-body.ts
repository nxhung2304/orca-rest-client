import { MAX_VIEW_LENGTH } from './protocol'
import type { ResponseHeader } from './protocol'

const JSON_INDENT_SPACES = 2
const CONTENT_TYPE_HEADER = 'content-type'
const JSON_MEDIA_TYPE = 'application/json'
const JSON_SUFFIX = '+json'
const TEXT_TYPE_PREFIX = 'text/'
const JSON_FILE_NAME = 'response.json'
const TEXT_FILE_NAME = 'response.txt'
const DEFAULT_FILE_NAME = 'response'
const HIGH_SURROGATE_MIN = 0xd800
const HIGH_SURROGATE_MAX = 0xdbff
const WHITESPACE_PATTERN = /\s/
const OPENING_BRACKETS = '{['
const CLOSING_BRACKETS = '}]'
const STRING_QUOTE = '"'
const ESCAPE_CHARACTER = '\\'
const KEY_COLON_SEPARATOR = ': '

export type FormattedBody = { text: string; isJson: boolean }

export type CutText = { text: string; isCut: boolean }

export type ResponseView = FormattedBody & { isCut: boolean }

function mediaTypeOf(headers: readonly ResponseHeader[]): string {
  const contentType = headers.find((header) => header.name.toLowerCase() === CONTENT_TYPE_HEADER)

  return contentType ? contentType.value.split(';')[0].trim().toLowerCase() : ''
}

function isJsonMediaType(headers: readonly ResponseHeader[]): boolean {
  const mediaType = mediaTypeOf(headers)

  return mediaType === JSON_MEDIA_TYPE || mediaType.endsWith(JSON_SUFFIX)
}

function indentation(depth: number): string {
  return ' '.repeat(depth * JSON_INDENT_SPACES)
}

function endOfStringLiteral(jsonText: string, quoteIndex: number): number {
  let index = quoteIndex + 1

  while (jsonText[index] !== STRING_QUOTE) {
    index += jsonText[index] === ESCAPE_CHARACTER ? 2 : 1
  }

  return index
}

function nextNonWhitespaceCharacter(jsonText: string, fromIndex: number): string {
  let index = fromIndex

  while (WHITESPACE_PATTERN.test(jsonText[index])) {
    index += 1
  }

  return jsonText[index]
}

function openingToken(jsonText: string, bracketIndex: number, depth: number): string {
  const bracket = jsonText[bracketIndex]
  const isEmpty = CLOSING_BRACKETS.includes(nextNonWhitespaceCharacter(jsonText, bracketIndex + 1))

  return isEmpty ? bracket : `${bracket}\n${indentation(depth)}`
}

function closingToken(previousOutput: string, bracket: string, depth: number): string {
  const isEmpty = OPENING_BRACKETS.includes(previousOutput[previousOutput.length - 1])

  return isEmpty ? bracket : `\n${indentation(depth)}${bracket}`
}

function reindentJson(jsonText: string): string {
  let output = ''
  let depth = 0
  let index = 0

  while (index < jsonText.length) {
    const character = jsonText[index]

    if (character === STRING_QUOTE) {
      const stringEnd = endOfStringLiteral(jsonText, index)
      output += jsonText.slice(index, stringEnd + 1)
      index = stringEnd
    } else if (OPENING_BRACKETS.includes(character)) {
      depth += 1
      output += openingToken(jsonText, index, depth)
    } else if (CLOSING_BRACKETS.includes(character)) {
      depth -= 1
      output += closingToken(output, character, depth)
    } else if (character === ',') {
      output += `,\n${indentation(depth)}`
    } else if (character === ':') {
      output += KEY_COLON_SEPARATOR
    } else if (!WHITESPACE_PATTERN.test(character)) {
      output += character
    }

    index += 1
  }

  return output
}

export function formatResponseBody(bodyText: string, headers: readonly ResponseHeader[]): FormattedBody {
  if (!isJsonMediaType(headers)) {
    return { text: bodyText, isJson: false }
  }

  try {
    JSON.parse(bodyText)
    const prettyJson = reindentJson(bodyText)

    return { text: prettyJson, isJson: true }
  } catch {
    return { text: bodyText, isJson: false }
  }
}

export function cutToView(text: string): CutText {
  if (text.length <= MAX_VIEW_LENGTH) {
    return { text, isCut: false }
  }

  const lastKeptCode = text.charCodeAt(MAX_VIEW_LENGTH - 1)
  const isSplittingPair = lastKeptCode >= HIGH_SURROGATE_MIN && lastKeptCode <= HIGH_SURROGATE_MAX
  const cutLength = isSplittingPair ? MAX_VIEW_LENGTH - 1 : MAX_VIEW_LENGTH

  return { text: text.slice(0, cutLength), isCut: true }
}

export function buildResponseView(
  bodyText: string,
  headers: readonly ResponseHeader[],
  isViewCut: boolean
): ResponseView {
  if (isViewCut) {
    return { text: bodyText, isJson: false, isCut: true }
  }

  const formatted = formatResponseBody(bodyText, headers)
  const shownText = cutToView(formatted.text)

  return shownText.isCut ? { ...shownText, isJson: false } : { ...formatted, isCut: false }
}

export function suggestedFileName(headers: readonly ResponseHeader[]): string {
  if (isJsonMediaType(headers)) {
    return JSON_FILE_NAME
  }

  return mediaTypeOf(headers).startsWith(TEXT_TYPE_PREFIX) ? TEXT_FILE_NAME : DEFAULT_FILE_NAME
}
