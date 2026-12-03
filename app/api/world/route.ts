import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

/* Fallback decay intervals (seconds) — overridable via the Setting table. */
const DEFAULTS: Record<string, number> = {
  hungerDecaySeconds: 120,     // -1 every 2 minutes
  healthDecaySeconds: 1200,    // -1 every 20 minutes
  happinessDecaySeconds: 300,  // -1 every 5 minutes
  energyDecaySeconds: 600,     // -1 every 10 minutes
  educationDecaySeconds: 3600, // -1 every hour
}

async function decayIntervals() {
  const rows = await prisma.setting.findMany().catch(() => [] as { key: string; value: string }[])
  const map = { ...DEFAULTS }
  for (const row of rows) {
    const n = Number(row.value)
    if (Number.isFinite(n) && n > 0) map[row.key] = n
  }
  return map
}

export async function GET() {
  try {
    let world = await prisma.world.findFirst()
    if (!world) {
      world = await prisma.world.create({ data: {} })
      await prisma.activity.create({ data: { type: 'history', message: 'Minku began his life beside a roadside dustbin.' } })
      await prisma.lifeHistory.create({ data: { title: 'A new beginning', description: 'Minku was found beside a roadside dustbin.' } })
    } else {
      const intervals = await decayIntervals()
      const elapsed = Math.max(0, Math.floor((Date.now() - world.updatedAt.getTime()) / 1000))
      const decay = {
        hunger: Math.floor(elapsed / intervals.hungerDecaySeconds),
        health: Math.floor(elapsed / intervals.healthDecaySeconds),
        happiness: Math.floor(elapsed / intervals.happinessDecaySeconds),
        energy: Math.floor(elapsed / intervals.energyDecaySeconds),
        education: Math.floor(elapsed / intervals.educationDecaySeconds),
      }
      if (Object.values(decay).some(value => value > 0)) {
        world = await prisma.world.update({
          where: { id: world.id },
          data: {
            hunger: Math.max(0, world.hunger - decay.hunger),
            health: Math.max(0, world.health - decay.health),
            happiness: Math.max(0, world.happiness - decay.happiness),
            energy: Math.max(0, world.energy - decay.energy),
            education: Math.max(0, world.education - decay.education),
          },
        })
      }
    }

    const [activities, products, events, polls, goals, premiumPlans, tasks, coinPackages, lifeHistory] = await Promise.all([
      prisma.activity.findMany({ orderBy: { createdAt: 'desc' }, take: 12 }),
      prisma.product.findMany({ where: { active: true }, orderBy: { createdAt: 'desc' } }),
      prisma.event.findMany({ orderBy: { createdAt: 'desc' }, take: 8 }),
      prisma.poll.findMany({ include: { options: true }, orderBy: { createdAt: 'desc' }, take: 6 }),
      prisma.goal.findMany({ include: { options: true }, orderBy: { createdAt: 'desc' }, take: 6 }),
      prisma.premiumPlan.findMany({ where: { active: true }, orderBy: { createdAt: 'desc' } }),
      prisma.task.findMany({ where: { active: true }, orderBy: { createdAt: 'asc' } }),
      prisma.coinPackage.findMany({ where: { active: true }, orderBy: { coins: 'asc' } }),
      prisma.lifeHistory.findMany({ orderBy: { createdAt: 'desc' }, take: 40 }),
    ])
    return NextResponse.json({ world, activities, products, events, polls, goals, premiumPlans, tasks, coinPackages, lifeHistory })
  } catch {
    return NextResponse.json({ error: 'Database unavailable. Configure DATABASE_URL and run Prisma migrations.' }, { status: 503 })
  }
}
