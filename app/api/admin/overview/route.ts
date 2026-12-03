import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'

async function guard() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
  return null
}

/** Dashboard overview: real aggregate figures only. */
export async function GET() {
  const denied = await guard()
  if (denied) return denied
  try {
    const [world, products, activePolls, activeEvents, activeTasks, taskCompletions, recentActivity, purchaseAgg, purchaseCount, coinAgg, contributionAgg, rewardAgg] = await Promise.all([
      prisma.world.findFirst(),
      prisma.product.count(),
      prisma.poll.count({ where: { status: 'active' } }),
      prisma.event.count({ where: { status: 'active' } }),
      prisma.task.count({ where: { active: true } }),
      prisma.taskCompletion.count(),
      prisma.activity.findMany({ orderBy: { createdAt: 'desc' }, take: 10 }),
      prisma.transaction.aggregate({ _sum: { amount: true }, where: { type: 'purchase' } }),
      prisma.transaction.count({ where: { type: 'purchase' } }),
      prisma.transaction.aggregate({ _sum: { amount: true }, where: { type: 'coin_purchase' } }),
      prisma.transaction.aggregate({ _sum: { amount: true }, where: { type: 'contribution' } }),
      prisma.transaction.aggregate({ _sum: { amount: true }, where: { type: 'reward' } }),
    ])
    return NextResponse.json({
      world,
      counts: { products, activePolls, activeEvents, activeTasks, taskCompletions },
      totals: {
        purchases: purchaseCount,
        spent: purchaseAgg._sum.amount || 0,
        coinsBought: coinAgg._sum.amount || 0,
        contributed: contributionAgg._sum.amount || 0,
        earnedByTasks: rewardAgg._sum.amount || 0,
      },
      recentActivity,
    })
  } catch {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 })
  }
}
