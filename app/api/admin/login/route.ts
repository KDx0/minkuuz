import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { createSession, hashPassword } from '@/lib/auth'

export async function POST(request: NextRequest) {
  let body: any = {}
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  /* The secret access phrase is the only credential — no email or password. */
  const passphrase = String(body.passphrase || '').trim().toUpperCase()
  const expectedPassphrase = (process.env.ADMIN_PASSPHRASE || 'SHOURYA').trim().toUpperCase()
  if (passphrase !== expectedPassphrase) return NextResponse.json({ error: 'Incorrect access phrase.' }, { status: 401 })

  try {
    /* A single admin record backs the session; created on first unlock. */
    let admin = await prisma.admin.findFirst({ orderBy: { createdAt: 'asc' } })
    if (!admin) {
      const email = (process.env.ADMIN_EMAIL || 'admin@minku.app').trim().toLowerCase()
      admin = await prisma.admin.create({ data: { email, passwordHash: await hashPassword(crypto.randomUUID()) } })
    }

    await createSession(admin.id, admin.email)
    return NextResponse.json({ ok: true, email: admin.email, role: admin.role })
  } catch {
    return NextResponse.json(
      { error: 'Database unavailable. Configure DATABASE_URL and run the migrations.' },
      { status: 503 },
    )
  }
}
