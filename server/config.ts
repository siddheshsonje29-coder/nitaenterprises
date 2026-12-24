import path from 'node:path'
import dotenv from 'dotenv'

dotenv.config({ path: path.resolve(process.cwd(), '.env') })

export const CONFIG = {
  port: Number(process.env.PORT || 4000),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  publicAppUrl: (process.env.PUBLIC_APP_URL || 'http://localhost:5173').replace(/\/$/, ''),
  publicApiUrl: (process.env.PUBLIC_API_URL || '').trim().replace(/\/$/, ''),
  mongoUri: (process.env.MONGODB_URI || '').trim(),
  jwtSecret:
    process.env.JWT_SECRET ||
    'dev-only-change-in-env-nita-enterprises-secret-key',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '12h',
  adminName: process.env.ADMIN_NAME || 'Chandrakant Sonje',
  adminEmail: (process.env.ADMIN_EMAIL || 'nitaenterprises03@gmail.com').toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD || 'NitaAdmin@2026',
  smtp: {
    host: (process.env.SMTP_HOST || '').trim(),
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    user: (process.env.SMTP_USER || '').trim(),
    pass: (process.env.SMTP_PASS || '').trim(),
    from:
      process.env.SMTP_FROM ||
      'Nita Enterprises <nitaenterprises03@gmail.com>',
  },
  ownerNotificationEmail:
    process.env.OWNER_NOTIFICATION_EMAIL || 'nitaenterprises03@gmail.com',
  uploadsDir: path.resolve(process.cwd(), 'server/uploads'),
  dataDir: path.resolve(process.cwd(), 'server/data'),
  logoPath: path.resolve(process.cwd(), 'src/assets/nita-logo.jpg'),
  fontsDir: path.resolve(process.cwd(), 'server/assets/fonts'),
} as const

export const BUSINESS_CONSTANTS = {
  name: 'Nita Enterprises',
  subtitle: 'Lighting and Sound System',
  owner: 'Chandrakant Sonje',
  phones: ['9594986311', '8591316358'],
  whatsappNumber: '918591316358',
  whatsappDisplay: '8591316358',
  email: 'nitaenterprises03@gmail.com',
  address:
    'B/106 Gurukrupa Apartment, Thangewadi, Syndicate, Kalyan (West), Maharashtra, India.',
} as const
