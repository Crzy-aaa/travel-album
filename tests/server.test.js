import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)

test('API regression checks with isolated database and image storage', async t => {
  const express = require('express')
  const jwt = require('jsonwebtoken')
  const records = new Map(), destroyed = [], logs = []
  let app, uploadCount = 0, failSave = false, started = false
  let connectDatabase
  const ready = new Promise(resolve => { connectDatabase = resolve })
  function document(data) {
    const record = { cover: '', coverPublicId: '', photos: [], ...structuredClone(data) }
    for (const photo of record.photos) {
      Object.defineProperty(photo, 'toObject', { value: () => JSON.parse(JSON.stringify(photo)), enumerable: false })
    }
    record.toObject = () => JSON.parse(JSON.stringify(record))
    record.save = async () => {
      if (failSave) throw Object.assign(new Error('private connection details'), { name: 'MongoNetworkError' })
      records.set(record.id, record.toObject())
    }
    return record
  }
  const Trip = {
    create: async data => { const item = document(data); await item.save(); return item },
    findOne: ({ id }) => {
      const value = records.has(id) ? document(records.get(id)) : null
      const query = Promise.resolve(value)
      query.lean = async () => value?.toObject() || null
      return query
    },
    find: () => ({ sort: () => ({ lean: async () => [...records.values()] }) }),
    deleteOne: async ({ id }) => {
      if (failSave) throw Object.assign(new Error('private connection details'), { name: 'MongoNetworkError' })
      records.delete(id)
    }
  }
  function expressFactory() {
    app = express()
    app.listen = () => { started = true }
    return app
  }
  expressFactory.json = express.json
  expressFactory.static = express.static
  const cloudinary = { uploader: {
    upload_stream: (_options, callback) => ({ end: buffer => {
      uploadCount++
      const id = `upload-${uploadCount}`
      setImmediate(() => callback(buffer.toString() === 'fail' ? new Error('private Cloudinary detail') : null,
        { secure_url: `https://images.test/${id}`, public_id: id }))
    } }),
    destroy: async id => { destroyed.push(id); return { result: 'ok' } }
  } }
  const context = vm.createContext({
    console: { log: message => logs.push(message), error: message => logs.push(message) },
    process: { env: { NODE_ENV: 'production', ADMIN_PASSWORD: 'test-password', JWT_SECRET: 'test-secret' }, exit: code => { throw new Error(`exit ${code}`) } },
    setImmediate
  })
  const modules = new Map()
  async function moduleFor(specifier, referencing) {
    const key = specifier.startsWith('.') ? new URL(specifier, referencing.identifier).href : specifier
    if (modules.has(key)) return modules.get(key)
    let result
    if (key.startsWith('file:')) {
      result = new vm.SourceTextModule(await readFile(new URL(key), 'utf8'), { context, identifier: key,
        initializeImportMeta: meta => { meta.url = key } })
    } else {
      let exports
      if (key === 'dotenv/config') exports = {}
      else if (key === 'mongoose') exports = { default: { Schema: class {}, model: () => Trip, connect: () => ready } }
      else if (key === 'cloudinary') exports = { v2: cloudinary }
      else if (key === 'express') exports = { default: expressFactory }
      else if (['cors', 'multer', 'jsonwebtoken'].includes(key)) exports = { default: require(key) }
      else exports = { ...require(key) }
      result = new vm.SyntheticModule(Object.keys(exports), function () {
        for (const [name, value] of Object.entries(exports)) this.setExport(name, value)
      }, { context, identifier: key })
    }
    modules.set(key, result)
    return result
  }
  const entry = await moduleFor('../server/index.js', { identifier: import.meta.url })
  await entry.link(moduleFor)
  await entry.evaluate()
  assert.equal(started, false, 'HTTP service must wait until the database is ready')
  connectDatabase()
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(started, true)

  const server = createServer(app).listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => { server.closeAllConnections(); server.close() })
  const base = `http://127.0.0.1:${server.address().port}`
  const token = jwt.sign({ role: 'admin' }, 'test-secret')
  const call = (route, options = {}) => fetch(`${base}${route}`, {
    ...options, headers: { Authorization: `Bearer ${token}`, ...options.headers }
  })
  function form(fields = {}, images = []) {
    const data = new FormData()
    for (const [key, value] of Object.entries(fields)) data.append(key, value)
    for (const [key, content, type = 'image/png'] of images) data.append(key, new Blob([content], { type }), 'test.png')
    return data
  }

  await t.test('empty titles are rejected before images are uploaded', async () => {
    const response = await call('/api/trips', { method: 'POST', body: form({ title: '  ' }, [['cover', 'image']]) })
    assert.equal(response.status, 400)
    assert.equal((await response.json()).code, 'INVALID_TITLE')
    assert.equal(uploadCount, 0)
    assert.equal(records.size, 0)
  })
  await t.test('creation without cover succeeds once and trims the title', async () => {
    const response = await call('/api/trips', { method: 'POST', body: form({ title: '  A journey  ' }) })
    assert.equal(response.status, 200)
    const created = await response.json()
    assert.equal(created.title, 'A journey')
    assert.equal(created.cover, '')
    assert.equal(records.size, 1)
  })
  await t.test('invalid files, file count and size return structured JSON', async () => {
    const invalid = await call('/api/trips', { method: 'POST', body: form({ title: 'Test' }, [['cover', 'text', 'text/plain']]) })
    assert.equal(invalid.status, 400)
    assert.equal((await invalid.json()).code, 'INVALID_IMAGE')
    const oversized = await call('/api/trips', { method: 'POST', body: form({ title: 'Test' }, [['cover', 'a'.repeat(20 * 1024 * 1024 + 1)]]) })
    assert.equal(oversized.status, 413)
    assert.equal((await oversized.json()).code, 'FILE_TOO_LARGE')
    records.set('album', { id: 'album', title: 'Album', photos: [] })
    const tooMany = await call('/api/trips/album/photos', { method: 'POST', body: form({}, Array.from({ length: 21 }, () => ['photos', 'ok'])) })
    assert.equal(tooMany.status, 400)
    assert.equal((await tooMany.json()).code, 'TOO_MANY_FILES')
  })
  await t.test('failed replacement keeps the original cover', async () => {
    records.set('album', { id: 'album', title: 'Album', cover: 'old-url', coverPublicId: 'old', photos: [] })
    const response = await call('/api/trips/album', { method: 'PUT', body: form({}, [['cover', 'fail']]) })
    assert.equal(response.status, 502)
    assert.equal((await response.json()).code, 'UPLOAD_FAILED')
    assert.equal(records.get('album').cover, 'old-url')
    assert.equal(destroyed.includes('old'), false)
  })
  await t.test('replacing a shared cover preserves the album photo', async () => {
    records.set('album', { id: 'album', title: 'Album', cover: 'old-url', coverPublicId: 'old', photos: [{ id: 'p1', src: 'old-url', publicId: 'old' }] })
    const response = await call('/api/trips/album', { method: 'PUT', body: form({}, [['cover', 'ok']]) })
    assert.equal(response.status, 200)
    assert.equal(destroyed.includes('old'), false)
    assert.equal(records.get('album').photos[0].publicId, 'old')
  })
  await t.test('a failed database save preserves the old cover', async () => {
    records.set('album', { id: 'album', title: 'Album', cover: 'old-url', coverPublicId: 'old', photos: [] })
    failSave = true
    const response = await call('/api/trips/album', { method: 'PUT', body: form({}, [['cover', 'ok']]) })
    failSave = false
    assert.equal(response.status, 503)
    assert.equal(records.get('album').cover, 'old-url')
    assert.equal(destroyed.includes('old'), false)
  })
  await t.test('an unused cover is cleaned only after a successful replacement', async () => {
    const response = await call('/api/trips/album', { method: 'PUT', body: form({}, [['cover', 'ok']]) })
    assert.equal(response.status, 200)
    assert.notEqual(records.get('album').cover, 'old-url')
    assert.equal(destroyed.filter(id => id === 'old').length, 1)
    const uploadsBeforeMissing = uploadCount
    const missing = await call('/api/trips/missing', { method: 'PUT', body: form({}, [['cover', 'ok']]) })
    assert.equal(missing.status, 404)
    assert.equal(uploadCount, uploadsBeforeMissing)
  })
  await t.test('deleting the cover photo selects a surviving photo', async () => {
    records.set('album', { id: 'album', title: 'Album', cover: 'first', coverPublicId: 'first', photos: [
      { id: 'p1', src: 'first', publicId: 'first' }, { id: 'p2', src: 'second', publicId: 'second' }
    ] })
    const response = await call('/api/trips/album/photos/p1', { method: 'DELETE' })
    assert.equal(response.status, 200)
    assert.equal(records.get('album').coverPublicId, 'second')
    assert.ok(destroyed.includes('first'))
    const missing = await call('/api/trips/album/photos/missing', { method: 'DELETE' })
    assert.equal(missing.status, 404)
  })
  await t.test('a database save failure does not destroy the current image', async () => {
    failSave = true
    const response = await call('/api/trips/album/photos/p2', { method: 'DELETE' })
    failSave = false
    assert.equal(response.status, 503)
    assert.equal((await response.json()).code, 'DATABASE_UNAVAILABLE')
    assert.equal(destroyed.includes('second'), false)
    assert.equal(records.get('album').photos.length, 1)
    assert.equal(logs.some(message => message.includes('private connection')), false)
  })
  await t.test('a partly failed batch cleans uploads without saving a partial album', async () => {
    const count = uploadCount
    const response = await call('/api/trips/album/photos', { method: 'POST', body: form({}, [['photos', 'ok'], ['photos', 'fail']]) })
    assert.equal(response.status, 502)
    assert.ok(destroyed.includes(`upload-${count + 1}`))
    assert.equal(records.get('album').photos.length, 1)
  })
  await t.test('successful batch upload sets a cover and saves captions in order', async () => {
    records.set('new-album', { id: 'new-album', title: 'New album', photos: [] })
    const body = form({}, [['photos', 'one'], ['photos', 'two']])
    body.append('captions', 'First caption')
    body.append('captions', 'Second caption')
    const response = await call('/api/trips/new-album/photos', { method: 'POST', body })
    assert.equal(response.status, 200)
    const photos = await response.json()
    assert.deepEqual(photos.map(photo => photo.caption), ['First caption', 'Second caption'])
    assert.equal(records.get('new-album').coverPublicId, photos[0].publicId)
    const edited = await call(`/api/trips/new-album/photos/${photos[0].id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ caption: 'Edited caption' })
    })
    assert.equal(edited.status, 200)
    assert.equal((await edited.json()).caption, 'Edited caption')
  })
  await t.test('deleting a trip preserves files if database deletion fails', async () => {
    failSave = true
    const response = await call('/api/trips/album', { method: 'DELETE' })
    failSave = false
    assert.equal(response.status, 503)
    assert.ok(records.has('album'))
    assert.equal(destroyed.includes('second'), false)
    const success = await call('/api/trips/album', { method: 'DELETE' })
    assert.equal(success.status, 200)
    assert.equal(records.has('album'), false)
    assert.equal(destroyed.filter(id => id === 'second').length, 1, 'shared cover and photo are cleaned once')
  })
  await t.test('unknown API routes return JSON and unauthenticated writes fail', async () => {
    const missing = await call('/api/unknown')
    assert.equal(missing.status, 404)
    assert.match(missing.headers.get('content-type'), /json/)
    const unauthorized = await fetch(`${base}/api/trips`, { method: 'POST', body: form({ title: 'Unauthorized' }) })
    assert.equal(unauthorized.status, 401)
  })
})
