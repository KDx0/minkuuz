import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'

async function guard() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
  return null
}

const SEGMENTS = ['cloths', 'car', 'food', 'travel', 'education', 'house']

export async function GET() {
  const denied = await guard()
  if (denied) return denied
  try {
    const products = await prisma.product.findMany({ orderBy: [{ segment: 'asc' }, { createdAt: 'desc' }] })
    return NextResponse.json({ products })
  } catch {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 })
  }
}

export async function POST(request: NextRequest) {
  const denied = await guard()
  if (denied) return denied
  let b: any = {}
  try { b = await request.json() } catch { return NextResponse.json({ error: 'Invalid body.' }, { status: 400 }) }
  const segment = SEGMENTS.includes(b.segment) ? b.segment : 'cloths'
  try {
    const product = await prisma.product.create({
      data: {
        name: String(b.name || 'Untitled item'),
        category: String(b.category || segment),
        segment,
        description: String(b.description || ''),
        price: Math.max(0, Math.floor(Number(b.price) || 0)),
        image: b.image ? String(b.image) : null,
        effects: b.effects && typeof b.effects === 'object' ? b.effects : {},
        comingSoon: Boolean(b.comingSoon),
        active: b.active === undefined ? true : Boolean(b.active),
        inventory: Number.isFinite(Number(b.inventory)) ? Math.max(0, Math.floor(Number(b.inventory))) : 999,
      },
    })
    return NextResponse.json({ product }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Could not create item.' }, { status: 503 })
  }
}

export async function PATCH(request: NextRequest) {
  const denied = await guard()
  if (denied) return denied
  let b: any = {}
  try { b = await request.json() } catch { return NextResponse.json({ error: 'Invalid body.' }, { status: 400 }) }
  if (!b.id) return NextResponse.json({ error: 'Missing item id.' }, { status: 400 })
  try {
    const data: any = {}
    if (b.name !== undefined) data.name = String(b.name)
    if (b.segment !== undefined) data.segment = SEGMENTS.includes(b.segment) ? b.segment : 'cloths'
    if (b.category !== undefined) data.category = String(b.category)
    if (b.description !== undefined) data.description = String(b.description)
    if (b.price !== undefined) data.price = Math.max(0, Math.floor(Number(b.price) || 0))
    if (b.image !== undefined) data.image = b.image ? String(b.image) : null
    if (b.effects !== undefined && typeof b.effects === 'object') data.effects = b.effects
    if (b.comingSoon !== undefined) data.comingSoon = Boolean(b.comingSoon)
    if (b.active !== undefined) data.active = Boolean(b.active)
    if (b.inventory !== undefined) data.inventory = Math.max(0, Math.floor(Number(b.inventory) || 0))
    const product = await prisma.product.update({ where: { id: String(b.id) }, data })
    return NextResponse.json({ product })
  } catch {
    return NextResponse.json({ error: 'Could not update item.' }, { status: 503 })
  }
}

export async function DELETE(request: NextRequest) {
  const denied = await guard()
  if (denied) return denied
  const id = new URL(request.url).searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Missing item id.' }, { status: 400 })
  try {
    await prisma.product.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'Could not delete item.' }, { status: 503 })
  }
}
