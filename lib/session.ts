import { cookies } from 'next/headers'
import { SignJWT, jwtVerify } from 'jose'

export const VISITOR_COOKIE = 'minku_anon'
const SESSION_DAYS = 180

function secretKey() {
  return new TextEncoder().encode(process.env.ANONYMOUS_SESSION_SECRET || 'dev-insecure-anon-secret-change-me')
}

function newVisitorId() {
  return (globalThis.crypto?.randomUUID?.() || `v_${Date.now()}_${Math.random().toString(16).slice(2)}`)
}

async function signVisitor(visitorId: string) {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(visitorId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secretKey())
}

/** Read the signed anonymous visitor id from the cookie, if present and valid. */
export async function getVisitorId(): Promise<string | null> {
  const jar = await cookies()
  const token = jar.get(VISITOR_COOKIE)?.value
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, secretKey())
    const sub = payload.sub
    return sub ? String(sub) : null
  } catch {
    return null
  }
}

/** Read the visitor id, creating + signing a new cookie if one does not exist. */
export async function ensureVisitorId(): Promise<string> {
  const existing = await getVisitorId()
  if (existing) return existing
  const visitorId = newVisitorId()
  const token = await signVisitor(visitorId)
  const jar = await cookies()
  jar.set(VISITOR_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  })
  return visitorId
}

/**
 * Resolve a visitor id from the server session, falling back to a body-supplied
 * id only when no signed session exists yet (keeps existing clients working).
 */
export async function resolveVisitor(fallback?: string): Promise<string> {
  return (await getVisitorId()) || (fallback ? String(fallback) : '')
}
