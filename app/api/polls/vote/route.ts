import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { resolveVisitor } from '@/lib/session'

export async function POST(request: NextRequest) {
  let b: any = {}
  try { b = await request.json() } catch { return NextResponse.json({ error: 'Invalid body.' }, { status: 400 }) }

  const pollId = String(b.pollId || '')
  const visitorId = await resolveVisitor(String(b.visitorId || ''))
  const optionIds: string[] = Array.isArray(b.optionIds) ? b.optionIds.map((o: any) => String(o)) : []
  if (!pollId || !visitorId) return NextResponse.json({ error: 'Missing poll or visitor.' }, { status: 400 })
  if (!optionIds.length) return NextResponse.json({ error: 'Select at least one option.' }, { status: 400 })

  try {
    const poll = await prisma.poll.findUnique({ where: { id: pollId }, include: { options: true } })
    if (!poll) return NextResponse.json({ error: 'Poll not found.' }, { status: 404 })
    if (poll.status !== 'active') return NextResponse.json({ error: 'This poll is closed.' }, { status: 409 })

    const valid = new Set(poll.options.map(o => o.id))
    const chosen = (poll.multiSelect ? optionIds : optionIds.slice(0, 1)).filter(id => valid.has(id))
    if (!chosen.length) return NextResponse.json({ error: 'Invalid option selection.' }, { status: 400 })

    await prisma.$transaction(async tx => {
      /* Remove any previous vote by this visitor so they can change their mind. */
      const previous = await tx.vote.findMany({ where: { pollId, visitorId } })
      for (const vote of previous) {
        await tx.pollOption.update({ where: { id: vote.optionId }, data: { votes: { decrement: 1 } } }).catch(() => {})
      }
      await tx.vote.deleteMany({ where: { pollId, visitorId } })
      for (const optionId of chosen) {
        await tx.vote.create({ data: { pollId, optionId, visitorId } })
        await tx.pollOption.update({ where: { id: optionId }, data: { votes: { increment: 1 } } })
      }
    })

    const updated = await prisma.poll.findUnique({ where: { id: pollId }, include: { options: true } })
    return NextResponse.json({ poll: updated, voted: true })
  } catch {
    return NextResponse.json({ error: 'Could not record vote.' }, { status: 503 })
  }
}
