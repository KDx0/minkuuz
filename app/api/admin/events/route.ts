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
    const events = await prisma.event.findMany({ include: { contributions: { orderBy: { createdAt: 'desc' }, take: 5 } }, orderBy: { createdAt: 'desc' } })
    return NextResponse.json({ events })
  } catch {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 })
  }
}

export async function POST(request: NextRequest) {
  const session = await guard()
  if (session instanceof NextResponse) return session
  let b: any = {}
  try { b = await request.json() } catch { return NextResponse.json({ error: 'Invalid body.' }, { status: 400 }) }
  const title = String(b.title || '').trim()
  if (!title) return NextResponse.json({ error: 'An event title is required.' }, { status: 400 })
  try {
    const event = await prisma.event.create({ data: {
      title,
      description: String(b.description || ''),
      coverImage: b.coverImage ? String(b.coverImage) : null,
      target: Math.max(1, Math.floor(Number(b.target) || 1)),
      reward: b.reward ? String(b.reward) : null,
      status: 'active',
      endAt: b.endAt ? new Date(b.endAt) : null,
    } })
    await audit(session.adminId, 'event.create', { eventId: event.id, title })
    return NextResponse.json({ event }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Could not create event.' }, { status: 503 })
  }
}

export async function PATCH(request: NextRequest) {
  const session = await guard()
  if (session instanceof NextResponse) return session
  let b: any = {}
  try { b = await request.json() } catch { return NextResponse.json({ error: 'Invalid body.' }, { status: 400 }) }
  if (!b.id) return NextResponse.json({ error: 'Missing event id.' }, { status: 400 })
  try {
    const data: any = {}
    if (b.title !== undefined) data.title = String(b.title)
    if (b.description !== undefined) data.description = String(b.description)
    if (b.target !== undefined) data.target = Math.max(1, Math.floor(Number(b.target) || 1))
    if (b.reward !== undefined) data.reward = b.reward ? String(b.reward) : null
    if (b.status !== undefined) data.status = String(b.status)
    if (b.endAt !== undefined) data.endAt = b.endAt ? new Date(b.endAt) : null
    const event = await prisma.event.update({ where: { id: String(b.id) }, data })
    await audit(session.adminId, 'event.update', { eventId: event.id, fields: Object.keys(data) })
    return NextResponse.json({ event })
  } catch {
    return NextResponse.json({ error: 'Could not update event.' }, { status: 503 })
  }
}

export async function DELETE(request: NextRequest) {
  const session = await guard()
  if (session instanceof NextResponse) return session
  const id = new URL(request.url).searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Missing event id.' }, { status: 400 })
  try {
    await prisma.$transaction([
      prisma.eventContribution.deleteMany({ where: { eventId: id } }),
      prisma.event.delete({ where: { id } }),
    ])
    await audit(session.adminId, 'event.delete', { eventId: id })
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'Could not delete event.' }, { status: 503 })
  }
}
