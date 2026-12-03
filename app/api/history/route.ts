import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

/** Minku's permanent life story + the global activity feed (real records only). */
export async function GET() {
  try {
    const [life, activity] = await Promise.all([
      prisma.lifeHistory.findMany({ orderBy: { createdAt: 'desc' }, take: 60 }),
      prisma.activity.findMany({ orderBy: { createdAt: 'desc' }, take: 60 }),
    ])
    return NextResponse.json({ life, activity })
  } catch {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 })
  }
}
