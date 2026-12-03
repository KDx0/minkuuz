import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import { audit } from '@/lib/audit'

async function guard() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
  return session
}

/** Codes are stored uppercase, letters/numbers/dashes only. */
function normalizeCode(raw: string) {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '')
}

/** Auto-generate a friendly code when the admin leaves the field blank. */
function randomCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let out = 'MINKU'
  for (let i = 0; i < 5; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)]
  return out
}

/** Duration is given in days; 0 or blank means the code never expires. */
function expiryFrom(days: number) {
  if (!Number.isFinite(days) || days <= 0) return null
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000)
}

export async function GET() {
  const session = await guard()
  if (session instanceof NextResponse) return session
  try {
    const codes = await prisma.redeemCode.findMany({ orderBy: { createdAt: 'desc' } })
    return NextResponse.json({ codes })
  } catch {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 })
  }
}

export async function POST(request: NextRequest) {
  const session = await guard()
  if (session instanceof NextResponse) return session
  let b: any = {}
  try { b = await request.json() } catch { return NextResponse.json({ error: 'Invalid body.' }, { status: 400 }) }

  const code = normalizeCode(String(b.code || '')) || randomCode()
  const amount = Math.max(0, Math.floor(Number(b.amount) || 0))
  const maxUses = Math.max(1, Math.floor(Number(b.maxUses) || 1))
  const expiresAt = expiryFrom(Number(b.durationDays))
  if (amount <= 0) return NextResponse.json({ error: 'Amount must be greater than 0.' }, { status: 400 })

  try {
    const created = await prisma.redeemCode.create({ data: { code, amount, maxUses, expiresAt, active: true } })
    await audit(session.adminId, 'code.create', { codeId: created.id, code, amount, maxUses, expiresAt })
    return NextResponse.json({ code: created }, { status: 201 })
  } catch (error) {
    const duplicate = error instanceof Error && error.message.includes('Unique constraint')
    return NextResponse.json({ error: duplicate ? 'That code already exists.' : 'Could not create code.' }, { status: 409 })
  }
}

export async function PATCH(request: NextRequest) {
  const session = await guard()
  if (session instanceof NextResponse) return session
  let b: any = {}
  try { b = await request.json() } catch { return NextResponse.json({ error: 'Invalid body.' }, { status: 400 }) }
  if (!b.id) return NextResponse.json({ error: 'Missing code id.' }, { status: 400 })

  const data: any = {}
  if (b.active !== undefined) data.active = Boolean(b.active)
  if (b.amount !== undefined) data.amount = Math.max(0, Math.floor(Number(b.amount) || 0))
  if (b.maxUses !== undefined) data.maxUses = Math.max(1, Math.floor(Number(b.maxUses) || 1))
  if (b.durationDays !== undefined) data.expiresAt = expiryFrom(Number(b.durationDays))

  try {
    const code = await prisma.redeemCode.update({ where: { id: String(b.id) }, data })
    await audit(session.adminId, 'code.update', { codeId: code.id, fields: Object.keys(data) })
    return NextResponse.json({ code })
  } catch {
    return NextResponse.json({ error: 'Could not update code.' }, { status: 503 })
  }
}

export async function DELETE(request: NextRequest) {
  const session = await guard()
  if (session instanceof NextResponse) return session
  const id = new URL(request.url).searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Missing code id.' }, { status: 400 })
  try {
    await prisma.$transaction([
      prisma.codeRedemption.deleteMany({ where: { codeId: id } }),
      prisma.redeemCode.delete({ where: { id } }),
    ])
    await audit(session.adminId, 'code.delete', { codeId: id })
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'Could not delete code.' }, { status: 503 })
  }
}
