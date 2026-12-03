import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import { audit } from '@/lib/audit'

const ATTRS = ['health', 'hunger', 'happiness', 'energy', 'education', 'social'] as const

/** Adjust Minku's live attributes, age, life stage and location. */
export async function PATCH(request: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

  let b: any = {}
  try { b = await request.json() } catch { return NextResponse.json({ error: 'Invalid body.' }, { status: 400 }) }

  const data: any = {}
  for (const key of ATTRS) {
    if (b[key] !== undefined) data[key] = Math.max(0, Math.min(100, Math.floor(Number(b[key]) || 0)))
  }
  if (b.age !== undefined) data.age = Math.max(0, Math.min(120, Math.floor(Number(b.age) || 0)))
  if (b.lifeStage !== undefined) data.lifeStage = String(b.lifeStage)
  if (b.location !== undefined) data.location = String(b.location)
  if (b.animation !== undefined) data.animation = String(b.animation)
  if (b.netWorth !== undefined) data.netWorth = Math.max(0, Math.floor(Number(b.netWorth) || 0))

  if (!Object.keys(data).length) return NextResponse.json({ error: 'Nothing to update.' }, { status: 400 })

  try {
    const world = await prisma.world.findFirst()
    if (!world) return NextResponse.json({ error: 'World is not initialized.' }, { status: 404 })
    const updated = await prisma.world.update({ where: { id: world.id }, data: { ...data, worldVersion: { increment: 1 } } })
    await audit(session.adminId, 'character.update', { fields: Object.keys(data) })
    return NextResponse.json({ world: updated })
  } catch {
    return NextResponse.json({ error: 'Could not update character.' }, { status: 503 })
  }
}
