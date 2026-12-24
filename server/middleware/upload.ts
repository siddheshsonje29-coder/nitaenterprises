import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import multer from 'multer'
import { CONFIG } from '../config.js'

fs.mkdirSync(CONFIG.uploadsDir, { recursive: true })

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
])

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, CONFIG.uploadsDir)
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase()
    const safeExt = ext === '.png' || ext === '.webp' ? ext : '.jpg'
    const unique = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${safeExt}`
    cb(null, unique)
  },
})

export const uploadSitePhotos = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max per photo
    files: 4,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(new Error('Only JPG, PNG, and WebP photographs are allowed.'))
      return
    }
    cb(null, true)
  },
})
