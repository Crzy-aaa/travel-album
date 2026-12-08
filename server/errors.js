export function apiError(status, code) {
  return Object.assign(new Error(code), { status, code })
}

export function sendError(req, res, error) {
  let status = error.status || 500
  let code = error.code || 'INTERNAL_ERROR'
  if (error.code === 'LIMIT_FILE_SIZE') { status = 413; code = 'FILE_TOO_LARGE' }
  else if (['LIMIT_FILE_COUNT', 'LIMIT_UNEXPECTED_FILE'].includes(error.code)) { status = 400; code = 'TOO_MANY_FILES' }
  else if (error.name === 'ValidationError' || error.name === 'CastError') { status = 400; code = 'INVALID_INPUT' }
  else if (/Mongo|MongooseServerSelection/.test(error.name || '')) { status = 503; code = 'DATABASE_UNAVAILABLE' }
  if (!Number.isInteger(status) || status < 400 || status > 599) status = 500
  // Keep credentials and database connection strings out of responses and logs.
  console.error(`[API] ${req.method} ${req.path}: ${status} ${code}`)
  res.status(status).json({ error: code, code })
}

export function tripFields(body = {}, partial = false) {
  const fields = {}
  for (const key of ['title', 'location', 'date', 'description']) {
    if (body[key] === undefined && partial) continue
    if (body[key] !== undefined && typeof body[key] !== 'string') throw apiError(400, 'INVALID_INPUT')
    fields[key] = body[key] || ''
  }
  if (!partial || fields.title !== undefined) {
    fields.title = fields.title.trim()
    if (!fields.title) throw apiError(400, 'INVALID_TITLE')
  }
  return fields
}
