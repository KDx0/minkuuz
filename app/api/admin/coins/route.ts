import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import { audit } from '@/lib/audit'

/** Add or deduct coins from Minku's shared balance, fully audited. */
export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

  let b: any = {}
  try { b = await request.json() } catch { return NextResponse.json({ error: 'Invalid body.' }, { status: 400 }) }

  const amount = Math.floor(Number(b.amount || 0))
  const reason = String(b.reason || 'Manual admin adjustment')
  if (!Number.isFinite(amount) || amount === 0) return NextResponse.json({ error: 'Enter a non-zero amount.' }, { status: 400 })

  try {
    const result = await prisma.$transaction(async tx => {
      const world = await tx.world.findFirst()
      if (!world) throw new Error('World is not initialized.')
      const before = world.balance
      const after = Math.max(0, before + amount)
      const applied = after - before

      await tx.world.update({ where: { id: world.id }, data: {
        balance: after,
        totalEarned: applied > 0 ? world.totalEarned + applied : world.totalEarned,
        netWorth: after + world.assetValue,
        worldVersion: { increment: 1 },
      } })
      await tx.transaction.create({ data: {
        type: 'adjustment', amount: applied, balanceBefore: before, balanceAfter: after,
        description: reason, anonymousName: `admin:${session.email}`,
      } })
      await tx.activity.create({ data: { type: 'coins', message: `Admin adjusted Minku's balance by ${applied >= 0 ? '+' : ''}${applied} coins (${reason}).` } })
      return { balance: after, applied }
    })
    await audit(session.adminId, 'coins.adjust', { amount, reason, ...result })
    return NextResponse.json(result)
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not adjust coins.' }, { status: 503 })
  }
}
