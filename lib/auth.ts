import { cookies } from 'next/headers'
import { SignJWT, jwtVerify } from 'jose'
import * as bcrypt from 'bcryptjs'

export const ADMIN_COOKIE = 'minku_admin'
const SESSION_HOURS = 12

function secretKey() {
  return new TextEncoder().encode(process.env.ADMIN_JWT_SECRET || 'dev-insecure-admin-secret-change-me')
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10)
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash)
}

export async function createSession(adminId: string, email: string) {
  const token = await new SignJWT({ email })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(adminId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_HOURS}h`)
    .sign(secretKey())

  const jar = await cookies()
  jar.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_HOURS * 60 * 60,
  })
}

export async function destroySession() {
  const jar = await cookies()
  jar.delete(ADMIN_COOKIE)
}

export type AdminSession = { adminId: string; email: string }

export async function getSession(): Promise<AdminSession | null> {
  const jar = await cookies()
  const token = jar.get(ADMIN_COOKIE)?.value
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, secretKey())
    return { adminId: String(payload.sub), email: String(payload.email || '') }
  } catch {
    return null
  }
}
