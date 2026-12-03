import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { resolveVisitor } from '@/lib/session'

/* Condition attributes that a purchase can recover. */
const ATTRS = ['health', 'hunger', 'happiness', 'energy', 'education'] as const

/* Default recovery per store segment — product.effects can extend/override this. */
const SEGMENT_EFFECTS: Record<string, Record<string, number>> = {
  food: { hunger: 20, energy: 15, health: 5 },
  travel: { happiness: 20, health: 3 },
  education: { education: 15, health: 3 },
  cloths: { happiness: 5, health: 2 },
  car: { happiness: 10, health: 2 },
  house: { happiness: 25, health: 8 },
}

/* Consumables can be bought again and again; durables are owned once. */
const CONSUMABLES = ['food', 'travel', 'education']

export async function POST(request: NextRequest) {
  const body = await request.json()
  const productId = String(body.productId || '')
  const idempotencyKey = String(body.idempotencyKey || '')
  const anonymousName = body.anonymousName ? String(body.anonymousName).slice(0, 40) : null
  const visitorId = await resolveVisitor(String(body.visitorId || ''))
  if (!productId || !idempotencyKey) return NextResponse.json({ error: 'Missing purchase details.' }, { status: 400 })

  try {
    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.transaction.findUnique({ where: { idempotencyKey } })
      if (existing) return { duplicate: true, balance: (await tx.world.findFirst())?.balance ?? 0 }

      const world = await tx.world.findFirst()
      const product = await tx.product.findUnique({ where: { id: productId } })
      if (!world) throw new Error('World is not initialized.')
      if (world.purchasesPaused) throw new Error('Purchases are temporarily paused.')
      if (!product || !product.active) throw new Error('This item is unavailable.')
      if (world.balance < product.price) throw new Error('Insufficient available coins.')

      /* Merge segment defaults with any item-specific effects. */
      const effects: Record<string, number> = { ...(SEGMENT_EFFECTS[product.segment] || {}) }
      if (product.effects && typeof product.effects === 'object') {
        for (const [key, value] of Object.entries(product.effects as Record<string, unknown>)) {
          const n = Number(value)
          if (Number.isFinite(n)) effects[key] = (effects[key] || 0) + n
        }
      }

      const before = world.balance
      const after = before - product.price
      const worldData: any = {
        balance: after,
        assetValue: world.assetValue + product.price,
        netWorth: after + world.assetValue + product.price,
        totalSpent: world.totalSpent + product.price,
        worldVersion: { increment: 1 },
      }
      for (const attr of ATTRS) {
        const gain = effects[attr] || 0
        if (gain) worldData[attr] = Math.min(100, (world as any)[attr] + gain)
      }
      await tx.world.update({ where: { id: world.id }, data: worldData })

      /* Durables are owned once; consumables stay on the shelf. */
      if (!CONSUMABLES.includes(product.segment)) {
        await tx.product.update({ where: { id: product.id }, data: { owned: true, inventory: { decrement: 1 } } })
      }

      await tx.transaction.create({ data: {
        type: 'purchase', amount: product.price, balanceBefore: before, balanceAfter: after,
        description: `Purchased ${product.name}`, idempotencyKey, visitorId: visitorId || null, anonymousName,
      } })
      await tx.activity.create({ data: { type: 'purchase', message: `The community purchased ${product.name} for Minku.` } })
      await tx.lifeHistory.create({ data: { title: product.name, description: `Minku received ${product.name} through a community purchase.` } })
      return { duplicate: false, balance: after, product }
    })
    return NextResponse.json(result)
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Purchase failed.' }, { status: 409 })
  }
}
