import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'

/** Recent admin actions + transaction history for the audit trail. */
export async function GET() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
  try {
    const [logs, transactions] = await Promise.all([
      prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 50 }),
      prisma.transaction.findMany({ orderBy: { createdAt: 'desc' }, take: 50 }),
    ])
    return NextResponse.json({ logs, transactions })
  } catch {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 })
  }
}
