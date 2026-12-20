import { createServer } from 'node:http'
import type { IncomingMessage, Server, ServerResponse } from 'node:http'
import type { AddressInfo } from 'node:net'

const FREE_PORT = 0
const LOOPBACK_HOST = '127.0.0.1'
const DEFAULT_STATUS = 200
const FILLER_CHARACTER = 'x'

export type RouteOptions = {
  status?: number
  headers?: Record<string, string | string[]>
  body?: string | Buffer
  bodySizeBytes?: number
  delayMs?: number
}

export type TestServer = {
  url: string
  stop: () => Promise<void>
}

function buildBody(routeOptions: RouteOptions): string | Buffer {
  if (routeOptions.bodySizeBytes !== undefined) {
    return FILLER_CHARACTER.repeat(routeOptions.bodySizeBytes)
  }

  return routeOptions.body ?? ''
}

function sendRouteResponse(routeOptions: RouteOptions, response: ServerResponse): void {
  response.writeHead(routeOptions.status ?? DEFAULT_STATUS, routeOptions.headers)
  response.end(buildBody(routeOptions))
}

function handleRequest(routeOptions: RouteOptions, request: IncomingMessage, response: ServerResponse): void {
  if (!routeOptions.delayMs) {
    sendRouteResponse(routeOptions, response)

    return
  }

  const delayTimer = setTimeout(() => sendRouteResponse(routeOptions, response), routeOptions.delayMs)
  request.on('close', () => clearTimeout(delayTimer))
  response.on('close', () => clearTimeout(delayTimer))
}

export async function startTestServer(routeOptions: RouteOptions = {}): Promise<TestServer> {
  const server: Server = createServer((request, response) => handleRequest(routeOptions, request, response))

  await new Promise<void>((resolve) => server.listen(FREE_PORT, LOOPBACK_HOST, resolve))
  const { port } = server.address() as AddressInfo

  return {
    url: `http://${LOOPBACK_HOST}:${port}`,
    stop: () => {
      if (!server.listening) {
        return Promise.resolve()
      }

      return new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()))
        server.closeAllConnections()
      })
    }
  }
}
