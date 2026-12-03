import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { resolveVisitor } from '@/lib/session'
import { periodFor } from '@/lib/period'

/** Complete a free task and award its coins — server-side validated. */
export async function POST(request: NextRequest) {
  let b: any = {}
  try { b = await request.json() } catch { return NextResponse.json({ error: 'Invalid body.' }, { status: 400 }) }

  const taskId = String(b.taskId || '')
  const anonymousName = b.anonymousName ? String(b.anonymousName).slice(0, 40) : 'A visitor'
  const visitorId = await resolveVisitor(String(b.visitorId || ''))
  if (!taskId) return NextResponse.json({ error: 'Missing task.' }, { status: 400 })
  if (!visitorId) return NextResponse.json({ error: 'Visitor session required.' }, { status: 400 })

  try {
    const result = await prisma.$transaction(async tx => {
      const task = await tx.task.findUnique({ where: { id: taskId } })
      if (!task || !task.active) throw new Error('This task is unavailable.')

      const world = await tx.world.findFirst()
      if (!world) throw new Error('World is not initialized.')

      const period = periodFor(task.frequency)
      const already = await tx.taskCompletion.findUnique({ where: { taskId_visitorId_period: { taskId, visitorId, period } } })
      if (already) throw new Error('You already completed this task for now.')

      await tx.taskCompletion.create({ data: { taskId, visitorId, period } })

      const before = world.balance
      const after = before + task.reward
      await tx.world.update({ where: { id: world.id }, data: {
        balance: after,
        totalEarned: world.totalEarned + task.reward,
        netWorth: after + world.assetValue,
        worldVersion: { increment: 1 },
      } })
      await tx.transaction.create({ data: {
        type: 'reward', amount: task.reward, balanceBefore: before, balanceAfter: after,
        description: `Task reward: ${task.title}`, visitorId, anonymousName,
        idempotencyKey: `task:${taskId}:${visitorId}:${period}`,
      } })
      await tx.activity.create({ data: { type: 'task', message: `${anonymousName} earned ${task.reward} coins for “${task.title}”.` } })
      return { balance: after, reward: task.reward, task }
    })
    return NextResponse.json(result)
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not complete task.' }, { status: 409 })
  }
}
