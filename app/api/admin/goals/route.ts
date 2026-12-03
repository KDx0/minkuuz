import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'

async function guard() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
  return null
}

export async function GET() {
  const denied = await guard()
  if (denied) return denied
  try {
    const goals = await prisma.goal.findMany({ include: { options: true }, orderBy: { createdAt: 'desc' } })
    return NextResponse.json({ goals })
  } catch {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 })
  }
}

export async function POST(request: NextRequest) {
  const denied = await guard()
  if (denied) return denied
  let b: any = {}
  try { b = await request.json() } catch { return NextResponse.json({ error: 'Invalid body.' }, { status: 400 }) }
  const title = String(b.title || b.question || '').trim()
  const labels: string[] = Array.isArray(b.options)
    ? b.options.map((o: any) => String(typeof o === 'string' ? o : o?.label || '').trim()).filter(Boolean)
    : []
  if (!title) return NextResponse.json({ error: 'A goal title is required.' }, { status: 400 })
  if (labels.length < 1) return NextResponse.json({ error: 'At least one option is required.' }, { status: 400 })
  try {
    const goal = await prisma.goal.create({
      data: {
        title,
        description: String(b.description || ''),
        duration: String(b.duration || ''),
        multiSelect: Boolean(b.multiSelect),
        status: 'active',
        endsAt: b.endsAt ? new Date(b.endsAt) : null,
        options: { create: labels.map(label => ({ label })) },
      },
      include: { options: true },
    })
    return NextResponse.json({ goal }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Could not create goal.' }, { status: 503 })
  }
}

export async function PATCH(request: NextRequest) {
  const denied = await guard()
  if (denied) return denied
  let b: any = {}
  try { b = await request.json() } catch { return NextResponse.json({ error: 'Invalid body.' }, { status: 400 }) }
  if (!b.id) return NextResponse.json({ error: 'Missing goal id.' }, { status: 400 })
  try {
    const goal = await prisma.goal.update({
      where: { id: String(b.id) },
      data: {
        status: b.status ? String(b.status) : undefined,
        duration: b.duration !== undefined ? String(b.duration) : undefined,
      },
    })
    return NextResponse.json({ goal })
  } catch {
    return NextResponse.json({ error: 'Could not update goal.' }, { status: 503 })
  }
}

export async function DELETE(request: NextRequest) {
  const denied = await guard()
  if (denied) return denied
  const id = new URL(request.url).searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Missing goal id.' }, { status: 400 })
  try {
    await prisma.$transaction([
      prisma.goalVote.deleteMany({ where: { goalId: id } }),
      prisma.goalOption.deleteMany({ where: { goalId: id } }),
      prisma.goal.delete({ where: { id } }),
    ])
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'Could not delete goal.' }, { status: 503 })
  }
}
