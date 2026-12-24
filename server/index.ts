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

  app.use(
    cors({
      origin: [CONFIG.clientOrigin, CONFIG.publicAppUrl],
      credentials: true,
    }),
  )

  app.use(express.json({ limit: '2mb' }))
  app.use(express.urlencoded({ extended: true }))

  // Serve uploaded photographs safely
  app.use('/uploads', express.static(CONFIG.uploadsDir))

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      storageMode,
      timestamp: new Date().toISOString(),
    })
  })

  app.use('/api', publicRoutes)
  app.use('/api', adminRoutes)
  app.use('/api', billingRoutes)

  // Multer & global error handler
  app.use(
    (
      err: Error,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      res.status(400).json({
        error: err.message || 'Request failed.',
      })
    },
  )

  // Optional production SPA serving when dist exists
  const distDir = path.resolve(process.cwd(), 'dist')
  if (process.env.NODE_ENV === 'production' && fs.existsSync(distDir)) {
    app.use(express.static(distDir))
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'))
    })
  }

  return { app, storageMode }
}

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]).replace(/\\/g, '/'))) {
  createServerApp()
    .then(({ app, storageMode }) => {
      app.listen(CONFIG.port, '127.0.0.1', () => {
        console.log(
          `Nita Enterprises Quotation API listening on http://127.0.0.1:${CONFIG.port} (storage: ${storageMode})`,
        )
      })
    })
    .catch((err) => {
      console.error('Failed to start server:', err)
      process.exit(1)
    })
}
