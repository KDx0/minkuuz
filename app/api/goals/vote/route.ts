import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { resolveVisitor } from '@/lib/session'

export async function POST(request: NextRequest) {
  let b: any = {}
  try { b = await request.json() } catch { return NextResponse.json({ error: 'Invalid body.' }, { status: 400 }) }

  const goalId = String(b.goalId || '')
  const visitorId = await resolveVisitor(String(b.visitorId || ''))
  const optionIds: string[] = Array.isArray(b.optionIds) ? b.optionIds.map((o: any) => String(o)) : []
  if (!goalId || !visitorId) return NextResponse.json({ error: 'Missing goal or visitor.' }, { status: 400 })
  if (!optionIds.length) return NextResponse.json({ error: 'Select at least one option.' }, { status: 400 })

  try {
    const goal = await prisma.goal.findUnique({ where: { id: goalId }, include: { options: true } })
    if (!goal) return NextResponse.json({ error: 'Goal not found.' }, { status: 404 })
    if (goal.status !== 'active') return NextResponse.json({ error: 'This goal is closed.' }, { status: 409 })

    const valid = new Set(goal.options.map(o => o.id))
    const chosen = (goal.multiSelect ? optionIds : optionIds.slice(0, 1)).filter(id => valid.has(id))
    if (!chosen.length) return NextResponse.json({ error: 'Invalid option selection.' }, { status: 400 })

    await prisma.$transaction(async tx => {
      const previous = await tx.goalVote.findMany({ where: { goalId, visitorId } })
      for (const vote of previous) {
        await tx.goalOption.update({ where: { id: vote.optionId }, data: { votes: { decrement: 1 } } }).catch(() => {})
      }
      await tx.goalVote.deleteMany({ where: { goalId, visitorId } })
      for (const optionId of chosen) {
        await tx.goalVote.create({ data: { goalId, optionId, visitorId } })
        await tx.goalOption.update({ where: { id: optionId }, data: { votes: { increment: 1 } } })
      }
    })

    const updated = await prisma.goal.findUnique({ where: { id: goalId }, include: { options: true } })
    return NextResponse.json({ goal: updated, voted: true })
  } catch {
    return NextResponse.json({ error: 'Could not record vote.' }, { status: 503 })
  }
}
