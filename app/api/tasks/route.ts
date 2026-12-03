import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { resolveVisitor } from '@/lib/session'
import { periodFor } from '@/lib/period'

/** List active free tasks with this visitor's completion status for the period. */
export async function GET(request: Request) {
  try {
    const url = new URL(request.url)
    const visitorId = await resolveVisitor(url.searchParams.get('visitorId') || '')

    const tasks = await prisma.task.findMany({ where: { active: true }, orderBy: { createdAt: 'asc' } })
    let completions: { taskId: string; period: string }[] = []
    if (visitorId) {
      completions = await prisma.taskCompletion.findMany({ where: { visitorId }, select: { taskId: true, period: true } })
    }
    const done = new Set(completions.map(c => `${c.taskId}:${c.period}`))

    const payload = tasks.map(t => {
      const period = periodFor(t.frequency)
      return { id: t.id, title: t.title, description: t.description, reward: t.reward, frequency: t.frequency, period, completed: done.has(`${t.id}:${period}`) }
    })
    return NextResponse.json({ tasks: payload })
  } catch {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 })
  }
}
