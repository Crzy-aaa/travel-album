import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import multer from 'multer'
import jwt from 'jsonwebtoken'
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const app = express()
const PORT = process.env.PORT || 3001
const IS_PROD = process.env.NODE_ENV === 'production'
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production'
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin'

app.use(cors({
  origin: IS_PROD ? process.env.ALLOWED_ORIGIN || true : true,
  credentials: true
}))
app.use(express.json())
app.use('/uploads', express.static(join(__dirname, 'uploads')))

const DATA_FILE = join(__dirname, 'trips.json')

if (!existsSync(DATA_FILE)) {
  writeFileSync(DATA_FILE, '[]', 'utf-8')
}

function readTrips() {
  return JSON.parse(readFileSync(DATA_FILE, 'utf-8'))
}

function writeTrips(data) {
  writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8')
}

// ============ Auth Middleware ============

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

// ============ Auth Route ============

app.post('/api/auth/login', (req, res) => {
  const { password } = req.body
  if (!password || password !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Wrong password' })
  }
  const token = jwt.sign({ role: 'admin' }, JWT_SECRET, { expiresIn: '7d' })
  res.json({ token })
})

// ============ multer ============

const storage = multer.diskStorage({
  destination(req, file, cb) {
    const tripId = req.params.tripId || 'default'
    const dir = join(__dirname, 'uploads', tripId)
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
    cb(null, dir)
  },
  filename(req, file, cb) {
    const ext = file.originalname.split('.').pop()
    const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
    cb(null, name)
  }
})
const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter(req, file, cb) {
    if (file.mimetype.startsWith('image/')) cb(null, true)
    else cb(new Error('Only image files are allowed'))
  }
})

// ============ API Routes ============

// 公开读取
app.get('/api/trips', (req, res) => {
  res.json(readTrips())
})

app.get('/api/trips/:id', (req, res) => {
  const trips = readTrips()
  const trip = trips.find(t => t.id === req.params.id)
  if (!trip) return res.status(404).json({ error: 'Trip not found' })
  res.json(trip)
})

// 需要登录的写操作
app.post('/api/trips', authMiddleware, upload.single('cover'), (req, res) => {
  const trips = readTrips()
  const { title, location, date, description } = req.body
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const trip = {
    id,
    title,
    location,
    date,
    description,
    cover: req.file ? `/uploads/default/${req.file.filename}` : '',
    photos: [],
    createdAt: new Date().toISOString()
  }
  trips.unshift(trip)
  writeTrips(trips)
  res.json(trip)
})

app.put('/api/trips/:id', authMiddleware, (req, res) => {
  const trips = readTrips()
  const index = trips.findIndex(t => t.id === req.params.id)
  if (index === -1) return res.status(404).json({ error: 'Trip not found' })
  const { title, location, date, description } = req.body
  if (title !== undefined) trips[index].title = title
  if (location !== undefined) trips[index].location = location
  if (date !== undefined) trips[index].date = date
  if (description !== undefined) trips[index].description = description
  writeTrips(trips)
  res.json(trips[index])
})

app.delete('/api/trips/:id', authMiddleware, (req, res) => {
  let trips = readTrips()
  trips = trips.filter(t => t.id !== req.params.id)
  writeTrips(trips)
  res.json({ success: true })
})

app.post('/api/trips/:tripId/photos', authMiddleware, upload.array('photos', 20), (req, res) => {
  const trips = readTrips()
  const trip = trips.find(t => t.id === req.params.tripId)
  if (!trip) return res.status(404).json({ error: 'Trip not found' })

  const captions = req.body.captions
    ? (Array.isArray(req.body.captions) ? req.body.captions : [req.body.captions])
    : []

  const newPhotos = req.files.map((file, i) => ({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    src: `/uploads/${req.params.tripId}/${file.filename}`,
    caption: captions[i] || '',
    date: new Date().toISOString().split('T')[0]
  }))

  trip.photos.push(...newPhotos)

  if (!trip.cover && newPhotos.length > 0) {
    trip.cover = newPhotos[0].src
  }

  writeTrips(trips)
  res.json(newPhotos)
})

app.put('/api/trips/:tripId/photos/:photoId', authMiddleware, (req, res) => {
  const trips = readTrips()
  const trip = trips.find(t => t.id === req.params.tripId)
  if (!trip) return res.status(404).json({ error: 'Trip not found' })
  const photo = trip.photos.find(p => p.id === req.params.photoId)
  if (!photo) return res.status(404).json({ error: 'Photo not found' })
  if (req.body.caption !== undefined) photo.caption = req.body.caption
  if (req.body.date) photo.date = req.body.date
  writeTrips(trips)
  res.json(photo)
})

app.delete('/api/trips/:tripId/photos/:photoId', authMiddleware, (req, res) => {
  const trips = readTrips()
  const trip = trips.find(t => t.id === req.params.tripId)
  if (!trip) return res.status(404).json({ error: 'Trip not found' })
  trip.photos = trip.photos.filter(p => p.id !== req.params.photoId)
  writeTrips(trips)
  res.json({ success: true })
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
