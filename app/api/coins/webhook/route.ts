import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { prisma } from '@/lib/prisma'

/**
 * Razorpay webhook — the server-to-server safety net for coin purchases.
 * Crediting is idempotent (payment.status guard + unique transaction key),
 * so a webhook that arrives after the browser handler runs is a no-op.
 */
export async function POST(request: NextRequest) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET
  if (!secret) return NextResponse.json({ error: 'Webhook is not configured.' }, { status: 503 })

  const raw = await request.text()
  const signature = request.headers.get('x-razorpay-signature') || ''
  const expected = crypto.createHmac('sha256', secret).update(raw).digest('hex')
  const valid = expected.length === signature.length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature))
  if (!valid) return NextResponse.json({ error: 'Invalid signature.' }, { status: 401 })

  let event: any = {}
  try { event = JSON.parse(raw) } catch { return NextResponse.json({ error: 'Invalid payload.' }, { status: 400 }) }

  const payment = event?.payload?.payment?.entity
  const order = event?.payload?.order?.entity
  const orderId = String(payment?.order_id || order?.id || '')
  const paymentId = String(payment?.id || '')
  if (!orderId) return NextResponse.json({ ok: true, ignored: true })

  try {
    if (event.event === 'payment.failed') {
      await prisma.payment.updateMany({
        where: { orderId, status: 'created' },
        data: { status: 'failed', ...(paymentId ? { paymentId } : {}) },
      })
      return NextResponse.json({ ok: true })
    }

    if (event.event !== 'payment.captured' && event.event !== 'order.paid') {
      return NextResponse.json({ ok: true, ignored: true })
    }

    const record = await prisma.payment.findUnique({ where: { orderId } })
    if (!record) return NextResponse.json({ ok: true, ignored: true })
    if (record.status === 'paid') return NextResponse.json({ ok: true, duplicate: true })

    const result = await prisma.$transaction(async tx => {
      const world = await tx.world.findFirst()
      if (!world) throw new Error('World is not initialized.')
      const fresh = await tx.payment.findUnique({ where: { orderId } })
      if (!fresh || fresh.status === 'paid') return { balance: world.balance, coins: 0 }

      const before = world.balance
      const after = before + fresh.coins
      await tx.payment.update({ where: { orderId }, data: { status: 'paid', ...(paymentId ? { paymentId } : {}) } })
      await tx.world.update({ where: { id: world.id }, data: {
        balance: after,
        netWorth: after + world.assetValue,
        worldVersion: { increment: 1 },
      } })
      await tx.transaction.create({ data: {
        type: 'coin_purchase', amount: fresh.coins, balanceBefore: before, balanceAfter: after,
        description: `Bought ${fresh.coins} coins`, visitorId: fresh.visitorId, idempotencyKey: `pay:${paymentId || orderId}`,
      } })
      await tx.activity.create({ data: { type: 'coins', message: `A supporter bought ${fresh.coins} coins for Minku.` } })
      return { balance: after, coins: fresh.coins }
    })
    return NextResponse.json({ ok: true, ...result })
  } catch (error) {
    // A 5xx tells Razorpay to retry the delivery.
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Webhook failed.' }, { status: 500 })
  }
}
