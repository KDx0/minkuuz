import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

const ANON = 'Anonymous Helper'

/** Community recognition — real data only, no fabricated helpers. */
export async function GET() {
  try {
    const [purchaseGroups, eventGroups, recentHelpers, milestones, completedEvents] = await Promise.all([
      prisma.transaction.groupBy({
        by: ['anonymousName'],
        where: { type: { in: ['purchase', 'coin_purchase'] } },
        _sum: { amount: true },
      }),
      prisma.eventContribution.groupBy({
        by: ['anonymousName'],
        _sum: { amount: true },
      }),
      prisma.eventContribution.findMany({ orderBy: { createdAt: 'desc' }, take: 8, select: { anonymousName: true, amount: true, createdAt: true } }),
      prisma.lifeHistory.findMany({ orderBy: { createdAt: 'desc' }, take: 8 }),
      prisma.event.findMany({ where: { status: 'completed' }, orderBy: { createdAt: 'desc' }, take: 5 }),
    ])

    const totals = new Map<string, number>()
    for (const g of purchaseGroups) {
      const name = g.anonymousName || ANON
      totals.set(name, (totals.get(name) || 0) + (g._sum.amount || 0))
    }
    for (const g of eventGroups) {
      const name = g.anonymousName || ANON
      totals.set(name, (totals.get(name) || 0) + (g._sum.amount || 0))
    }
    const topContributors = [...totals.entries()]
      .map(([name, total]) => ({ name, total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 10)

    return NextResponse.json({
      topContributors,
      recentHelpers,
      milestones,
      completedEvents,
    })
  } catch {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 })
  }
}
