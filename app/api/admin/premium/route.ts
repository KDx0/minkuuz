import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'

async function guard() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
  return null
}

export async function GET() {
  const denied = await guard()
  if (denied) return denied
  try {
    const plans = await prisma.premiumPlan.findMany({ orderBy: { createdAt: 'desc' } })
    return NextResponse.json({ plans })
  } catch {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 })
  }
}

export async function POST(request: NextRequest) {
  const denied = await guard()
  if (denied) return denied
  let b: any = {}
  try { b = await request.json() } catch { return NextResponse.json({ error: 'Invalid body.' }, { status: 400 }) }
  const name = String(b.name || '').trim()
  if (!name) return NextResponse.json({ error: 'A plan name is required.' }, { status: 400 })
  const features = Array.isArray(b.features)
    ? b.features.map((f: any) => String(f).trim()).filter(Boolean)
    : typeof b.features === 'string'
      ? b.features.split('\n').map((f: string) => f.trim()).filter(Boolean)
      : []
  try {
    const plan = await prisma.premiumPlan.create({
      data: {
        name,
        description: String(b.description || ''),
        price: Math.max(0, Math.floor(Number(b.price) || 0)),
        features,
        comingSoon: b.comingSoon === undefined ? true : Boolean(b.comingSoon),
        active: b.active === undefined ? true : Boolean(b.active),
      },
    })
    return NextResponse.json({ plan }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Could not create plan.' }, { status: 503 })
  }
}

export async function PATCH(request: NextRequest) {
  const denied = await guard()
  if (denied) return denied
  let b: any = {}
  try { b = await request.json() } catch { return NextResponse.json({ error: 'Invalid body.' }, { status: 400 }) }
  if (!b.id) return NextResponse.json({ error: 'Missing plan id.' }, { status: 400 })
  try {
    const data: any = {}
    if (b.name !== undefined) data.name = String(b.name)
    if (b.description !== undefined) data.description = String(b.description)
    if (b.price !== undefined) data.price = Math.max(0, Math.floor(Number(b.price) || 0))
    if (b.features !== undefined) {
      data.features = Array.isArray(b.features)
        ? b.features.map((f: any) => String(f).trim()).filter(Boolean)
        : String(b.features).split('\n').map((f) => f.trim()).filter(Boolean)
    }
    if (b.comingSoon !== undefined) data.comingSoon = Boolean(b.comingSoon)
    if (b.active !== undefined) data.active = Boolean(b.active)
    const plan = await prisma.premiumPlan.update({ where: { id: String(b.id) }, data })
    return NextResponse.json({ plan })
  } catch {
    return NextResponse.json({ error: 'Could not update plan.' }, { status: 503 })
  }
}

export async function DELETE(request: NextRequest) {
  const denied = await guard()
  if (denied) return denied
  const id = new URL(request.url).searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Missing plan id.' }, { status: 400 })
  try {
    await prisma.premiumPlan.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'Could not delete plan.' }, { status: 503 })
  }
}
