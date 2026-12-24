
import fs from 'node:fs'
import path from 'node:path'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { CONFIG } from './config.js'
import { billingStore } from './repositories/billingStore.js'
import { quotationStore } from './repositories/quotationStore.js'
import adminRoutes from './routes/adminRoutes.js'
import billingRoutes from './routes/billingRoutes.js'
import publicRoutes from './routes/publicRoutes.js'

export async function createServerApp() {
  const storageMode = await quotationStore.init()
  await billingStore.init()

  const app = express()

  app.set('trust proxy', 1)

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  )

  const allowedOrigins = new Set(
    [
      ...CONFIG.clientOrigin.split(',').map((o) => o.trim()),
      CONFIG.publicAppUrl,
      'https://nitaenterprises.vercel.app',
      'http://localhost:5173',
      'http://localhost:5174',
    ].filter(Boolean),
  )

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin)) {
          callback(null, true)
          return
        }
        callback(new Error(`CORS blocked origin: ${origin}`))
      },
      credentials: true,
    }),
  )

  app.use(express.json({ limit: '2mb' }))
  app.use(express.urlencoded({ extended: true }))

  // Serve uploaded photographs safely
  app.use('/uploads', express.static(CONFIG.uploadsDir))

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      storageMode,
      timestamp: new Date().toISOString(),
    })
  })

  // API routes
  app.use('/api', publicRoutes)
  app.use('/api', adminRoutes)
  app.use('/api', billingRoutes)

  // Optional production SPA serving when dist exists
  const distDir = path.resolve(process.cwd(), 'dist')

  if (process.env.NODE_ENV === 'production' && fs.existsSync(distDir)) {
    app.use(express.static(distDir))

    // Express 5 compatible SPA fallback
    app.get('/{*path}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'))
    })
  }

  // 404 handler
  app.use((_req, res) => {
    res.status(404).json({
      error: 'Route not found.',
    })
  })

  // Global error handler
  app.use(
    (
      err: Error,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      console.error('Request error:', err)

      res.status(400).json({
        error: err.message || 'Request failed.',
      })
    },
  )

  return { app, storageMode }
}

if (
  process.argv[1] &&
  import.meta.url.endsWith(
    path.basename(process.argv[1]).replace(/\\/g, '/'),
  )
) {
  createServerApp()
    .then(({ app, storageMode }) => {
      const PORT = process.env.PORT || CONFIG.port

      app.listen(Number(PORT), '0.0.0.0', () => {
        console.log(
          `Nita Enterprises API listening on port ${PORT} (storage: ${storageMode})`,
        )
      })
    })
    .catch((err) => {
      console.error('Failed to start server:', err)
      process.exit(1)
    })
}
