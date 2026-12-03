import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { prisma } from '@/lib/prisma'

/** Verify a Razorpay payment signature server-side before crediting coins. */
export async function POST(request: NextRequest) {
  let b: any = {}
  try { b = await request.json() } catch { return NextResponse.json({ error: 'Invalid body.' }, { status: 400 }) }

  const orderId = String(b.razorpay_order_id || b.orderId || '')
  const paymentId = String(b.razorpay_payment_id || b.paymentId || '')
  const signature = String(b.razorpay_signature || b.signature || '')
  const secret = process.env.RAZORPAY_KEY_SECRET
  if (!secret) return NextResponse.json({ error: 'Coin purchases are not configured yet.' }, { status: 503 })
  if (!orderId || !paymentId || !signature) return NextResponse.json({ error: 'Missing payment details.' }, { status: 400 })

  try {
    const payment = await prisma.payment.findUnique({ where: { orderId } })
    if (!payment) return NextResponse.json({ error: 'Unknown payment order.' }, { status: 404 })
    if (payment.status === 'paid') {
      const world = await prisma.world.findFirst()
      return NextResponse.json({ ok: true, duplicate: true, balance: world?.balance ?? 0 })
    }

    const expected = crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex')
    const valid = expected.length === signature.length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature))
    if (!valid) {
      await prisma.payment.update({ where: { orderId }, data: { status: 'failed', paymentId } })
      return NextResponse.json({ error: 'Payment verification failed.' }, { status: 400 })
    }

    const result = await prisma.$transaction(async tx => {
      const world = await tx.world.findFirst()
      if (!world) throw new Error('World is not initialized.')
      const fresh = await tx.payment.findUnique({ where: { orderId } })
      if (!fresh || fresh.status === 'paid') return { balance: world.balance, coins: 0 }

      const before = world.balance
      const after = before + fresh.coins
      await tx.payment.update({ where: { orderId }, data: { status: 'paid', paymentId } })
      await tx.world.update({ where: { id: world.id }, data: {
        balance: after,
        netWorth: after + world.assetValue,
        worldVersion: { increment: 1 },
      } })
      await tx.transaction.create({ data: {
        type: 'coin_purchase', amount: fresh.coins, balanceBefore: before, balanceAfter: after,
        description: `Bought ${fresh.coins} coins`, visitorId: fresh.visitorId, idempotencyKey: `pay:${paymentId}`,
      } })
      await tx.activity.create({ data: { type: 'coins', message: `A supporter bought ${fresh.coins} coins for Minku.` } })
      return { balance: after, coins: fresh.coins }
    })
    return NextResponse.json({ ok: true, ...result })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not verify payment.' }, { status: 503 })
  }
}
