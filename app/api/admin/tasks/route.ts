import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import { audit } from '@/lib/audit'

async function guard() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
  return session
}

export async function GET() {
  const session = await guard()
  if (session instanceof NextResponse) return session
  try {
    const tasks = await prisma.task.findMany({ orderBy: { createdAt: 'asc' } })
    return NextResponse.json({ tasks })
  } catch {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 })
  }
}

export async function POST(request: NextRequest) {
  const session = await guard()
  if (session instanceof NextResponse) return session
  let b: any = {}
  try { b = await request.json() } catch { return NextResponse.json({ error: 'Invalid body.' }, { status: 400 }) }
  const title = String(b.title || '').trim()
  if (!title) return NextResponse.json({ error: 'A task title is required.' }, { status: 400 })
  try {
    const task = await prisma.task.create({ data: {
      title,
      description: String(b.description || ''),
      reward: Math.max(0, Math.floor(Number(b.reward) || 0)),
      frequency: ['daily', 'weekly', 'once'].includes(b.frequency) ? b.frequency : 'daily',
      active: b.active === undefined ? true : Boolean(b.active),
    } })
    await audit(session.adminId, 'task.create', { taskId: task.id, title })
    return NextResponse.json({ task }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Could not create task.' }, { status: 503 })
  }
}

export async function PATCH(request: NextRequest) {
  const session = await guard()
  if (session instanceof NextResponse) return session
  let b: any = {}
  try { b = await request.json() } catch { return NextResponse.json({ error: 'Invalid body.' }, { status: 400 }) }
  if (!b.id) return NextResponse.json({ error: 'Missing task id.' }, { status: 400 })
  try {
    const data: any = {}
    if (b.title !== undefined) data.title = String(b.title)
    if (b.description !== undefined) data.description = String(b.description)
    if (b.reward !== undefined) data.reward = Math.max(0, Math.floor(Number(b.reward) || 0))
    if (b.frequency !== undefined) data.frequency = ['daily', 'weekly', 'once'].includes(b.frequency) ? b.frequency : 'daily'
    if (b.active !== undefined) data.active = Boolean(b.active)
    const task = await prisma.task.update({ where: { id: String(b.id) }, data })
    await audit(session.adminId, 'task.update', { taskId: task.id, fields: Object.keys(data) })
    return NextResponse.json({ task })
  } catch {
    return NextResponse.json({ error: 'Could not update task.' }, { status: 503 })
  }
}

export async function DELETE(request: NextRequest) {
  const session = await guard()
  if (session instanceof NextResponse) return session
  const id = new URL(request.url).searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Missing task id.' }, { status: 400 })
  try {
    await prisma.$transaction([
      prisma.taskCompletion.deleteMany({ where: { taskId: id } }),
      prisma.task.delete({ where: { id } }),
    ])
    await audit(session.adminId, 'task.delete', { taskId: id })
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'Could not delete task.' }, { status: 503 })
  }
}
