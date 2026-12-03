import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { resolveVisitor } from '@/lib/session'

/** Redeem a promo code and credit Minku's shared coin balance. */
export async function POST(request: NextRequest) {
  let b: any = {}
  try { b = await request.json() } catch { return NextResponse.json({ error: 'Invalid body.' }, { status: 400 }) }

  const codeInput = String(b.code || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '')
  const anonymousName = b.anonymousName ? String(b.anonymousName).slice(0, 40) : 'A visitor'
  const visitorId = await resolveVisitor(String(b.visitorId || ''))
  if (!codeInput) return NextResponse.json({ error: 'Enter a code.' }, { status: 400 })
  if (!visitorId) return NextResponse.json({ error: 'Visitor session required.' }, { status: 400 })

  try {
    const result = await prisma.$transaction(async tx => {
      const code = await tx.redeemCode.findUnique({ where: { code: codeInput } })
      if (!code || !code.active) throw new Error('This code is invalid or inactive.')
      if (code.expiresAt && code.expiresAt.getTime() < Date.now()) throw new Error('This code has expired.')
      if (code.usedCount >= code.maxUses) throw new Error('This code has reached its usage limit.')

      const already = await tx.codeRedemption.findUnique({ where: { codeId_visitorId: { codeId: code.id, visitorId } } })
      if (already) throw new Error('You have already redeemed this code.')

      const world = await tx.world.findFirst()
      if (!world) throw new Error('World is not initialized.')

      await tx.redeemCode.update({ where: { id: code.id }, data: { usedCount: { increment: 1 } } })
      await tx.codeRedemption.create({ data: { codeId: code.id, visitorId, amount: code.amount } })

      const before = world.balance
      const after = before + code.amount
      await tx.world.update({ where: { id: world.id }, data: {
        balance: after,
        totalEarned: world.totalEarned + code.amount,
        netWorth: after + world.assetValue,
        worldVersion: { increment: 1 },
      } })
      await tx.transaction.create({ data: {
        type: 'redeem', amount: code.amount, balanceBefore: before, balanceAfter: after,
        description: `Redeemed code ${code.code}`, visitorId, anonymousName,
        idempotencyKey: `code:${code.id}:${visitorId}`,
      } })
      await tx.activity.create({ data: { type: 'redeem', message: `${anonymousName} redeemed a code for ${code.amount} coins.` } })
      return { balance: after, amount: code.amount }
    })
    return NextResponse.json(result)
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not redeem code.' }, { status: 409 })
  }
}
