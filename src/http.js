export class RequestError extends Error {
  constructor(code, status = 0) {
    super(code)
    this.code = code
    this.status = status
  }
}

// Never automatically retry mutations: a lost response can follow a successful write.
export async function requestJson(url, { timeoutMs = 90000, ...options } = {}) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url, { ...options, signal: controller.signal })
    const body = await response.json().catch(() => null)
    if (controller.signal.aborted) throw new RequestError('TIMEOUT')
    if (!response.ok) {
      throw new RequestError(body?.code || `HTTP_${response.status}`, response.status)
    }
    if (body === null) throw new RequestError('INVALID_RESPONSE')
    return body
  } catch (error) {
    if (error instanceof RequestError) throw error
    throw new RequestError(controller.signal.aborted ? 'TIMEOUT' : 'NETWORK')
  } finally {
    clearTimeout(timer)
  }
}
