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
    const polls = await prisma.poll.findMany({ include: { options: true }, orderBy: { createdAt: 'desc' } })
    return NextResponse.json({ polls })
  } catch {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 })
  }
}

export async function POST(request: NextRequest) {
  const denied = await guard()
  if (denied) return denied
  let b: any = {}
  try { b = await request.json() } catch { return NextResponse.json({ error: 'Invalid body.' }, { status: 400 }) }
  const question = String(b.question || '').trim()
  const labels: string[] = Array.isArray(b.options)
    ? b.options.map((o: any) => String(typeof o === 'string' ? o : o?.label || '').trim()).filter(Boolean)
    : []
  if (!question) return NextResponse.json({ error: 'A question or statement is required.' }, { status: 400 })
  if (labels.length < 2) return NextResponse.json({ error: 'At least two options are required.' }, { status: 400 })
  try {
    const poll = await prisma.poll.create({
      data: {
        question,
        multiSelect: Boolean(b.multiSelect),
        status: 'active',
        endsAt: b.endsAt ? new Date(b.endsAt) : null,
        options: { create: labels.map(label => ({ label })) },
      },
      include: { options: true },
    })
    return NextResponse.json({ poll }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Could not create poll.' }, { status: 503 })
  }
}

export async function PATCH(request: NextRequest) {
  const denied = await guard()
  if (denied) return denied
  let b: any = {}
  try { b = await request.json() } catch { return NextResponse.json({ error: 'Invalid body.' }, { status: 400 }) }
  if (!b.id) return NextResponse.json({ error: 'Missing poll id.' }, { status: 400 })
  try {
    const poll = await prisma.poll.update({
      where: { id: String(b.id) },
      data: { status: b.status ? String(b.status) : undefined },
    })
    return NextResponse.json({ poll })
  } catch {
    return NextResponse.json({ error: 'Could not update poll.' }, { status: 503 })
  }
}

export async function DELETE(request: NextRequest) {
  const denied = await guard()
  if (denied) return denied
  const id = new URL(request.url).searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Missing poll id.' }, { status: 400 })
  try {
    await prisma.$transaction([
      prisma.vote.deleteMany({ where: { pollId: id } }),
      prisma.pollOption.deleteMany({ where: { pollId: id } }),
      prisma.poll.delete({ where: { id } }),
    ])
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'Could not delete poll.' }, { status: 503 })
  }
}
