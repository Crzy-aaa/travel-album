import 'dotenv/config'
import { randomUUID } from 'node:crypto'
import { apiError, sendError, tripFields } from './errors.js'
import express from 'express'
import cors from 'cors'
import multer from 'multer'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import { v2 as cloudinary } from 'cloudinary'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const app = express()
const PORT = process.env.PORT || 3001
const IS_PROD = process.env.NODE_ENV === 'production'

if (IS_PROD) {
  if (!process.env.JWT_SECRET) { console.error('FATAL: JWT_SECRET not set'); process.exit(1) }
  if (!process.env.ADMIN_PASSWORD) { console.error('FATAL: ADMIN_PASSWORD not set'); process.exit(1) }
}

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-only'
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin'

// ============ MongoDB ============

const databaseReady = mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/travel-album', {
  serverSelectionTimeoutMS: 15000
})

const photoSchema = new mongoose.Schema({
  id:       { type: String, required: true },
  src:      { type: String, required: true },
  publicId: { type: String, default: '' },
  caption:  { type: String, default: '' },
  date:     { type: String, default: '' }
}, { _id: false })

const tripSchema = new mongoose.Schema({
  id:          { type: String, required: true, unique: true },
  title:       { type: String, required: true },
  location:    { type: String, default: '' },
  date:        { type: String, default: '' },
  description: { type: String, default: '' },
  cover:       { type: String, default: '' },
  coverPublicId: { type: String, default: '' },
  photos:      { type: [photoSchema], default: [] },
  createdAt: { type: Date, default: Date.now }
})

const Trip = mongoose.model('Trip', tripSchema)

// ============ Cloudinary ============

// CLOUDINARY_URL 格式: cloudinary://api_key:api_secret@cloud_name
// cloudinary SDK 会自动读取 CLOUDINARY_URL 环境变量

function uploadToCloudinary(buffer, folder) {
  return new Promise((resolve, reject) => {
    cloudinary.uploader.upload_stream(
      { folder: `travel-album/${folder}`, resource_type: 'image', timeout: 60000 },
      (err, result) => err ? reject(apiError(502, 'UPLOAD_FAILED')) : resolve(result)
    ).end(buffer)
  })
}

function deleteFromCloudinary(publicId) {
  if (!publicId) return Promise.resolve()
  return cloudinary.uploader.destroy(publicId)
}

// ============ Middleware ============

app.use(cors({
  origin: IS_PROD ? (process.env.ALLOWED_ORIGIN || false) : true,
  credentials: true
}))
app.use(express.json())

// ============ Auth ============

const loginAttempts = new Map()
function loginRateLimit(req, res, next) {
  const ip = req.ip
  const now = Date.now()
  const record = loginAttempts.get(ip) || { count: 0, resetAt: now + 15 * 60 * 1000 }
  if (now > record.resetAt) { record.count = 0; record.resetAt = now + 15 * 60 * 1000 }
  if (++record.count > 10) {
    loginAttempts.set(ip, record)
    return res.status(429).json({ error: 'Too many attempts, try again later' })
  }
  loginAttempts.set(ip, record)
  next()
}

function authMiddleware(req, res, next) {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' })
  }
  try {
    jwt.verify(header.slice(7), JWT_SECRET)
    next()
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' })
  }
}

app.post('/api/auth/login', loginRateLimit, (req, res) => {
  const { password } = req.body
  if (!password || password !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Wrong password' })
  }
  const token = jwt.sign({ role: 'admin' }, JWT_SECRET, { expiresIn: '7d' })
  res.json({ token })
})

// ============ Multer (memory) ============

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter(req, file, cb) {
    if (file.mimetype.startsWith('image/')) cb(null, true)
    else cb(apiError(400, 'INVALID_IMAGE'))
  }
})

function newId() {
  return randomUUID()
}

// ============ API Routes ============

app.get('/api/trips', async (req, res) => {
  try {
    const trips = await Trip.find().sort({ createdAt: -1 }).lean()
    res.json(trips.map(({ photos, ...t }) => ({ ...t, photosCount: photos.length })))
  } catch (e) {
    sendError(req, res, e)
  }
})

app.get('/api/trips/:id', async (req, res) => {
  try {
    const trip = await Trip.findOne({ id: req.params.id }).lean()
    if (!trip) return res.status(404).json({ error: 'Trip not found' })
    res.json(trip)
  } catch (e) {
    sendError(req, res, e)
  }
})

app.post('/api/trips', authMiddleware, upload.single('cover'), async (req, res) => {
  try {
    const { title, location, date, description } = tripFields(req.body)
    const id = newId()
    let cover = ''
    let coverPublicId = ''

    if (req.file) {
      const result = await uploadToCloudinary(req.file.buffer, 'covers')
      cover = result.secure_url
      coverPublicId = result.public_id
    }

    const trip = await Trip.create({
      id, title, location, date, description, cover, coverPublicId, photos: []
    })
    res.json(trip.toObject())
  } catch (e) {
    sendError(req, res, e)
  }
})

app.put('/api/trips/:id', authMiddleware, upload.single('cover'), async (req, res) => {
  try {
    const update = tripFields(req.body, true)
    const trip = await Trip.findOne({ id: req.params.id })
    if (!trip) return res.status(404).json({ error: 'Trip not found' })
    const oldCoverId = trip.coverPublicId
    if (req.file) {
      const result = await uploadToCloudinary(req.file.buffer, 'covers')
      update.cover = result.secure_url
      update.coverPublicId = result.public_id
    }
    Object.assign(trip, update)
    await trip.save()
    // A cover may refer to a photo in the album. Only remove unused files,
    // and only after the replacement has uploaded and the document is saved.
    if (req.file && oldCoverId && oldCoverId !== trip.coverPublicId && !trip.photos.some(photo => photo.publicId === oldCoverId)) {
      await deleteFromCloudinary(oldCoverId).catch(() => console.error('[Cloudinary] Unused cover cleanup failed'))
    }
    res.json(trip.toObject())
  } catch (e) {
    sendError(req, res, e)
  }
})

app.delete('/api/trips/:id', authMiddleware, async (req, res) => {
  try {
    const trip = await Trip.findOne({ id: req.params.id })
    if (!trip) return res.status(404).json({ error: 'Trip not found' })

    // Only delete files after database deletion succeeds.
    const publicIds = new Set([trip.coverPublicId, ...trip.photos.map(photo => photo.publicId)].filter(Boolean))
    await Trip.deleteOne({ id: req.params.id })
    const cleanup = await Promise.allSettled([...publicIds].map(deleteFromCloudinary))
    if (cleanup.some(result => result.status === 'rejected')) console.error('[Cloudinary] Deleted trip cleanup incomplete')
    res.json({ success: true })
  } catch (e) {
    sendError(req, res, e)
  }
})

app.post('/api/trips/:tripId/photos', authMiddleware, upload.array('photos', 20), async (req, res) => {
  try {
    const trip = await Trip.findOne({ id: req.params.tripId })
    if (!trip) return res.status(404).json({ error: 'Trip not found' })

    const captions = req.body.captions
      ? (Array.isArray(req.body.captions) ? req.body.captions : [req.body.captions])
      : []

    if (!req.files?.length) throw apiError(400, 'INVALID_IMAGE')
    const results = await Promise.allSettled(
      req.files.map(f => uploadToCloudinary(f.buffer, req.params.tripId))
    )
    const uploads = results.filter(result => result.status === 'fulfilled').map(result => result.value)
    if (uploads.length !== results.length) {
      await Promise.allSettled(uploads.map(result => deleteFromCloudinary(result.public_id)))
      throw apiError(502, 'UPLOAD_FAILED')
    }

    const newPhotos = uploads.map((result, i) => ({
      id: newId(),
      src: result.secure_url,
      publicId: result.public_id,
      caption: captions[i] || '',
      date: new Date().toISOString().split('T')[0]
    }))

    trip.photos.push(...newPhotos)
    if (!trip.cover && newPhotos.length > 0) {
      trip.cover = newPhotos[0].src
      trip.coverPublicId = newPhotos[0].publicId
    }
    await trip.save()

    res.json(newPhotos)
  } catch (e) {
    sendError(req, res, e)
  }
})

app.put('/api/trips/:tripId/photos/:photoId', authMiddleware, async (req, res) => {
  try {
    const trip = await Trip.findOne({ id: req.params.tripId })
    if (!trip) return res.status(404).json({ error: 'Trip not found' })

    const photo = trip.photos.find(p => p.id === req.params.photoId)
    if (!photo) return res.status(404).json({ error: 'Photo not found' })

    if (req.body.caption !== undefined) photo.caption = req.body.caption
    if (req.body.date) photo.date = req.body.date
    await trip.save()
    res.json(photo.toObject())
  } catch (e) {
    sendError(req, res, e)
  }
})

app.delete('/api/trips/:tripId/photos/:photoId', authMiddleware, async (req, res) => {
  try {
    const trip = await Trip.findOne({ id: req.params.tripId })
    if (!trip) return res.status(404).json({ error: 'Trip not found' })

    const photo = trip.photos.find(p => p.id === req.params.photoId)
    if (!photo) return res.status(404).json({ error: 'Photo not found' })
    trip.photos = trip.photos.filter(p => p.id !== req.params.photoId)
    if ((photo.publicId && trip.coverPublicId === photo.publicId) || trip.cover === photo.src) {
      trip.cover = trip.photos[0]?.src || ''
      trip.coverPublicId = trip.photos[0]?.publicId || ''
    }
    await trip.save()
    if (photo.publicId && photo.publicId !== trip.coverPublicId && !trip.photos.some(item => item.publicId === photo.publicId)) {
      await deleteFromCloudinary(photo.publicId).catch(() => console.error('[Cloudinary] Unused photo cleanup failed'))
    }
    res.json({ success: true })
  } catch (e) {
    sendError(req, res, e)
  }
})

app.use('/api', (req, res) => res.status(404).json({ error: 'API not found' }))
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error)
  sendError(req, res, error)
})

// ============ 生产环境托管前端 ============

if (IS_PROD) {
  const distDir = join(__dirname, '../dist')
  app.use(express.static(distDir))
  app.get('*', (req, res) => {
    res.sendFile(join(distDir, 'index.html'))
  })
}

databaseReady.then(() => {
  console.log('MongoDB connected')
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`))
}).catch(() => {
  console.error('FATAL: MongoDB connection failed. Check database availability and network access.')
  process.exit(1)
})
