import 'dotenv/config'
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

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/travel-album')
  .then(() => console.log('MongoDB connected'))
  .catch(err => { console.error('MongoDB error:', err); process.exit(1) })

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
      { folder: `travel-album/${folder}`, resource_type: 'image' },
      (err, result) => err ? reject(err) : resolve(result)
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
    else cb(new Error('Only image files are allowed'))
  }
})

function newId() {
  return crypto.randomUUID()
}

// ============ API Routes ============

app.get('/api/trips', async (req, res) => {
  try {
    const trips = await Trip.find().sort({ createdAt: -1 }).lean()
    res.json(trips.map(({ photos, ...t }) => ({ ...t, photosCount: photos.length })))
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

app.get('/api/trips/:id', async (req, res) => {
  try {
    const trip = await Trip.findOne({ id: req.params.id }).lean()
    if (!trip) return res.status(404).json({ error: 'Trip not found' })
    res.json(trip)
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

app.post('/api/trips', authMiddleware, upload.single('cover'), async (req, res) => {
  try {
    const { title, location, date, description } = req.body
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
    res.status(500).json({ error: e.message })
  }
})

app.put('/api/trips/:id', authMiddleware, upload.single('cover'), async (req, res) => {
  try {
    const { title, location, date, description } = req.body
    const update = {}
    if (title !== undefined) update.title = title
    if (location !== undefined) update.location = location
    if (date !== undefined) update.date = date
    if (description !== undefined) update.description = description

    if (req.file) {
      const existing = await Trip.findOne({ id: req.params.id }).lean()
      if (existing?.coverPublicId) await deleteFromCloudinary(existing.coverPublicId)
      const result = await uploadToCloudinary(req.file.buffer, 'covers')
      update.cover = result.secure_url
      update.coverPublicId = result.public_id
    }

    const trip = await Trip.findOneAndUpdate({ id: req.params.id }, update, { new: true }).lean()
    if (!trip) return res.status(404).json({ error: 'Trip not found' })
    res.json(trip)
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

app.delete('/api/trips/:id', authMiddleware, async (req, res) => {
  try {
    const trip = await Trip.findOne({ id: req.params.id })
    if (!trip) return res.status(404).json({ error: 'Trip not found' })

    // 清理 Cloudinary 图片
    const deletes = []
    if (trip.coverPublicId) deletes.push(deleteFromCloudinary(trip.coverPublicId))
    trip.photos.forEach(p => {
      if (p.publicId) deletes.push(deleteFromCloudinary(p.publicId))
    })
    await Promise.allSettled(deletes)

    await Trip.deleteOne({ id: req.params.id })
    res.json({ success: true })
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

app.post('/api/trips/:tripId/photos', authMiddleware, upload.array('photos', 20), async (req, res) => {
  try {
    const trip = await Trip.findOne({ id: req.params.tripId })
    if (!trip) return res.status(404).json({ error: 'Trip not found' })

    const captions = req.body.captions
      ? (Array.isArray(req.body.captions) ? req.body.captions : [req.body.captions])
      : []

    const uploads = await Promise.all(
      req.files.map(f => uploadToCloudinary(f.buffer, req.params.tripId))
    )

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
    res.status(500).json({ error: e.message })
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
    res.status(500).json({ error: e.message })
  }
})

app.delete('/api/trips/:tripId/photos/:photoId', authMiddleware, async (req, res) => {
  try {
    const trip = await Trip.findOne({ id: req.params.tripId })
    if (!trip) return res.status(404).json({ error: 'Trip not found' })

    const photo = trip.photos.find(p => p.id === req.params.photoId)
    if (photo?.publicId) await deleteFromCloudinary(photo.publicId)

    trip.photos = trip.photos.filter(p => p.id !== req.params.photoId)
    await trip.save()
    res.json({ success: true })
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

// ============ 生产环境托管前端 ============

if (IS_PROD) {
  const distDir = join(__dirname, '../dist')
  app.use(express.static(distDir))
  app.get('*', (req, res) => {
    res.sendFile(join(distDir, 'index.html'))
  })
}

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`)
})
