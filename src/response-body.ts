import type { ResponseHeader } from './protocol'

const JSON_INDENT_SPACES = 2
const CONTENT_TYPE_HEADER = 'content-type'
const JSON_MEDIA_TYPE = 'application/json'
const JSON_SUFFIX = '+json'
const WHITESPACE_PATTERN = /\s/
const OPENING_BRACKETS = '{['
const CLOSING_BRACKETS = '}]'
const STRING_QUOTE = '"'
const ESCAPE_CHARACTER = '\\'
const KEY_COLON_SEPARATOR = ': '

export type FormattedBody = { text: string; isJson: boolean }

function isJsonMediaType(headers: readonly ResponseHeader[]): boolean {
  const contentType = headers.find((header) => header.name.toLowerCase() === CONTENT_TYPE_HEADER)

  if (!contentType) {
    return false
  }

  const mediaType = contentType.value.split(';')[0].trim().toLowerCase()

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
