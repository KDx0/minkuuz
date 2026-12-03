import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { resolveVisitor } from '@/lib/session'

/** Contribute coins from Minku's shared balance toward a community event. */
export async function POST(request: NextRequest) {
  let b: any = {}
  try { b = await request.json() } catch { return NextResponse.json({ error: 'Invalid body.' }, { status: 400 }) }

  const eventId = String(b.eventId || '')
  const amount = Math.floor(Number(b.amount || 0))
  const anonymousName = b.anonymousName ? String(b.anonymousName).slice(0, 40) : 'A helper'
  const visitorId = await resolveVisitor(String(b.visitorId || ''))
  if (!eventId) return NextResponse.json({ error: 'Missing event.' }, { status: 400 })
  if (!Number.isFinite(amount) || amount <= 0) return NextResponse.json({ error: 'Enter a valid contribution.' }, { status: 400 })

  try {
    const result = await prisma.$transaction(async tx => {
      const world = await tx.world.findFirst()
      if (!world) throw new Error('World is not initialized.')
      const event = await tx.event.findUnique({ where: { id: eventId } })
      if (!event) throw new Error('Event not found.')
      if (event.status !== 'active') throw new Error('This event is not accepting contributions.')
      if (world.balance < amount) throw new Error('Not enough available coins.')

      const before = world.balance
      const after = before - amount

      await tx.eventContribution.create({ data: { eventId, amount, anonymousName, visitorId: visitorId || null } })
      const current = event.current + amount
      const reached = current >= event.target
      const updatedEvent = await tx.event.update({
        where: { id: eventId },
        data: { current, status: reached ? 'completed' : event.status },
      })

      await tx.world.update({ where: { id: world.id }, data: {
        balance: after,
        totalContributions: world.totalContributions + amount,
        netWorth: after + world.assetValue,
        worldVersion: { increment: 1 },
      } })
      await tx.transaction.create({ data: {
        type: 'contribution', amount, balanceBefore: before, balanceAfter: after,
        description: `Contribution to ${event.title}`, visitorId: visitorId || null, anonymousName,
      } })
      await tx.activity.create({ data: { type: 'event', message: `${anonymousName} contributed ${amount} coins to “${event.title}”.` } })
      if (reached) {
        await tx.activity.create({ data: { type: 'event', message: `The community completed “${event.title}”!` } })
        await tx.lifeHistory.create({ data: { title: event.title, description: event.reward || `${event.title} was completed by the community.` } })
      }
      return { event: updatedEvent, balance: after }
    })
    return NextResponse.json(result)
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not contribute.' }, { status: 409 })
  }
}
