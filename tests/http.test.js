import test from 'node:test'
import assert from 'node:assert/strict'
import { requestJson } from '../src/http.js'

test('request failures are bounded and never retry writes', async t => {
  const originalFetch = globalThis.fetch
  t.after(() => { globalThis.fetch = originalFetch })
  let calls = 0
  globalThis.fetch = async (_url, { signal }) => {
    calls++
    return new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason)))
  }
  await assert.rejects(requestJson('/api/trips', { method: 'POST', timeoutMs: 15 }), { code: 'TIMEOUT' })
  assert.equal(calls, 1)

  globalThis.fetch = async () => { throw new TypeError('connection lost') }
  await assert.rejects(requestJson('/api/trips'), { code: 'NETWORK' })
  globalThis.fetch = async () => new Response('<html>Bad gateway</html>', { status: 502 })
  await assert.rejects(requestJson('/api/trips'), { code: 'HTTP_502', status: 502 })
  globalThis.fetch = async () => Response.json({ code: 'INVALID_TITLE' }, { status: 400 })
  await assert.rejects(requestJson('/api/trips'), { code: 'INVALID_TITLE', status: 400 })
  globalThis.fetch = async () => new Response('<html>Wrong deployment</html>')
  await assert.rejects(requestJson('/api/trips'), { code: 'INVALID_RESPONSE' })
  globalThis.fetch = async () => Response.json({ id: 'saved' })
  assert.deepEqual(await requestJson('/api/trips'), { id: 'saved' })
})

test('timeout includes waiting for the response body', async t => {
  const originalFetch = globalThis.fetch
  t.after(() => { globalThis.fetch = originalFetch })
  globalThis.fetch = async (_url, { signal }) => ({
    ok: true,
    json: () => new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason)))
  })
  await assert.rejects(requestJson('/api/trips', { timeoutMs: 15 }), { code: 'TIMEOUT' })
})
