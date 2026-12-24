import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { CONFIG } from '../config.js'

export const ADMIN_COOKIE_NAME = 'nita_admin_token'

export interface AdminTokenPayload {
  sub: string
  email: string
  name: string
  role: 'admin'
}

export interface AuthenticatedRequest extends Request {
  admin?: AdminTokenPayload
}

export function signAdminToken(payload: AdminTokenPayload): string {
  return jwt.sign(payload, CONFIG.jwtSecret, {
    expiresIn: CONFIG.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  })
}

export function verifyAdminToken(token: string): AdminTokenPayload | null {
  try {
    const decoded = jwt.verify(token, CONFIG.jwtSecret) as AdminTokenPayload
    if (decoded.role !== 'admin') return null
    return decoded
  } catch {
    return null
  }
}

function extractCookie(cookieHeader: string | undefined, name: string): string | null {
  if (!cookieHeader) return null
  const parts = cookieHeader.split(';')
  for (const part of parts) {
    const [k, ...rest] = part.trim().split('=')
    if (k === name) {
      return decodeURIComponent(rest.join('='))
    }
  }
  return null
}

export function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  const bearer = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice(7).trim()
    : null
  const cookieToken = extractCookie(req.headers.cookie, ADMIN_COOKIE_NAME)
  const token = bearer || cookieToken

  if (!token) {
    res.status(401).json({ error: 'Authentication required.' })
    return
  }

  const payload = verifyAdminToken(token)
  if (!payload) {
    res.status(401).json({ error: 'Invalid or expired admin session.' })
    return
  }

  req.admin = payload
  next()
}
