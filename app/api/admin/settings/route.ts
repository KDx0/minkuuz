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
    const [rows, world] = await Promise.all([prisma.setting.findMany(), prisma.world.findFirst()])
    const settings: Record<string, string> = {}
    for (const r of rows) settings[r.key] = r.value
    return NextResponse.json({ settings, world: world ? { maintenance: world.maintenance, purchasesPaused: world.purchasesPaused } : null })
  } catch {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 })
  }
}

export async function PATCH(request: NextRequest) {
  const session = await guard()
  if (session instanceof NextResponse) return session
  let b: any = {}
  try { b = await request.json() } catch { return NextResponse.json({ error: 'Invalid body.' }, { status: 400 }) }

  try {
    if (b.settings && typeof b.settings === 'object') {
      for (const [key, value] of Object.entries(b.settings)) {
        await prisma.setting.upsert({ where: { key }, update: { value: String(value) }, create: { key, value: String(value) } })
      }
    }
    const worldData: any = {}
    if (b.maintenance !== undefined) worldData.maintenance = Boolean(b.maintenance)
    if (b.purchasesPaused !== undefined) worldData.purchasesPaused = Boolean(b.purchasesPaused)
    if (Object.keys(worldData).length) {
      const world = await prisma.world.findFirst()
      if (world) await prisma.world.update({ where: { id: world.id }, data: worldData })
      for (const [key, value] of Object.entries(worldData)) {
        await prisma.setting.upsert({ where: { key }, update: { value: String(value) }, create: { key, value: String(value) } })
      }
    }
    await audit(session.adminId, 'settings.update', { ...b })
    const rows = await prisma.setting.findMany()
    const settings: Record<string, string> = {}
    for (const r of rows) settings[r.key] = r.value
    return NextResponse.json({ settings })
  } catch {
    return NextResponse.json({ error: 'Could not update settings.' }, { status: 503 })
  }
}
