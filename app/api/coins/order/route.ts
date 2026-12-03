import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { resolveVisitor } from '@/lib/session'

/** Create a real Razorpay order for a coin package. Never fakes success. */
export async function POST(request: NextRequest) {
  let b: any = {}
  try { b = await request.json() } catch { return NextResponse.json({ error: 'Invalid body.' }, { status: 400 }) }

  const keyId = process.env.RAZORPAY_KEY_ID
  const keySecret = process.env.RAZORPAY_KEY_SECRET
  if (!keyId || !keySecret) {
    return NextResponse.json({ error: 'Coin purchases are not configured yet. Add Razorpay keys to enable them.' }, { status: 503 })
  }

  const packageId = String(b.packageId || '')
  if (!packageId) return NextResponse.json({ error: 'Choose a coin package.' }, { status: 400 })

  try {
    const pkg = await prisma.coinPackage.findUnique({ where: { id: packageId } })
    if (!pkg || !pkg.active) return NextResponse.json({ error: 'This package is unavailable.' }, { status: 404 })

    const visitorId = await resolveVisitor(String(b.visitorId || ''))
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64')
    const res = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Basic ${auth}` },
      body: JSON.stringify({ amount: pkg.priceInr * 100, currency: 'INR', receipt: `minku_${Date.now()}` }),
    })
    if (!res.ok) return NextResponse.json({ error: 'Payment gateway error.' }, { status: 502 })
    const order = await res.json()

    await prisma.payment.create({
      data: { orderId: order.id, visitorId: visitorId || 'unknown', packageId: pkg.id, coins: pkg.coins, amountInr: pkg.priceInr, status: 'created' },
    })
    return NextResponse.json({ orderId: order.id, amount: pkg.priceInr * 100, currency: 'INR', key: keyId, coins: pkg.coins })
  } catch {
    return NextResponse.json({ error: 'Could not create payment order.' }, { status: 503 })
  }
}
