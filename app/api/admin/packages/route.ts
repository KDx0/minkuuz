import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import { audit } from '@/lib/audit'

async function guard() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
  return session
}

export async function GET() {
  const session = await guard()
  if (session instanceof NextResponse) return session
  try {
    const packages = await prisma.coinPackage.findMany({ orderBy: { coins: 'asc' } })
    return NextResponse.json({ packages })
  } catch {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 })
  }
}

export async function POST(request: NextRequest) {
  const session = await guard()
  if (session instanceof NextResponse) return session
  let b: any = {}
  try { b = await request.json() } catch { return NextResponse.json({ error: 'Invalid body.' }, { status: 400 }) }
  const coins = Math.max(1, Math.floor(Number(b.coins) || 0))
  const priceInr = Math.max(0, Math.floor(Number(b.priceInr) || 0))
  if (!coins) return NextResponse.json({ error: 'A coin amount is required.' }, { status: 400 })
  try {
    const pack = await prisma.coinPackage.create({ data: {
      coins, priceInr, label: String(b.label || ''), popular: Boolean(b.popular),
      active: b.active === undefined ? true : Boolean(b.active),
    } })
    await audit(session.adminId, 'package.create', { packageId: pack.id, coins, priceInr })
    return NextResponse.json({ package: pack }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Could not create package.' }, { status: 503 })
  }
}

export async function PATCH(request: NextRequest) {
  const session = await guard()
  if (session instanceof NextResponse) return session
  let b: any = {}
  try { b = await request.json() } catch { return NextResponse.json({ error: 'Invalid body.' }, { status: 400 }) }
  if (!b.id) return NextResponse.json({ error: 'Missing package id.' }, { status: 400 })
  try {
    const data: any = {}
    if (b.coins !== undefined) data.coins = Math.max(1, Math.floor(Number(b.coins) || 1))
    if (b.priceInr !== undefined) data.priceInr = Math.max(0, Math.floor(Number(b.priceInr) || 0))
    if (b.label !== undefined) data.label = String(b.label)
    if (b.popular !== undefined) data.popular = Boolean(b.popular)
    if (b.active !== undefined) data.active = Boolean(b.active)
    const pack = await prisma.coinPackage.update({ where: { id: String(b.id) }, data })
    await audit(session.adminId, 'package.update', { packageId: pack.id, fields: Object.keys(data) })
    return NextResponse.json({ package: pack })
  } catch {
    return NextResponse.json({ error: 'Could not update package.' }, { status: 503 })
  }
}

export async function DELETE(request: NextRequest) {
  const session = await guard()
  if (session instanceof NextResponse) return session
  const id = new URL(request.url).searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Missing package id.' }, { status: 400 })
  try {
    await prisma.coinPackage.delete({ where: { id } })
    await audit(session.adminId, 'package.delete', { packageId: id })
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'Could not delete package.' }, { status: 503 })
  }
}
