import { NextResponse } from 'next/server'
import { ensureVisitorId } from '@/lib/session'

/** Issues (or returns) the signed anonymous visitor session. No login required. */
export async function GET() {
  const visitorId = await ensureVisitorId()
  return NextResponse.json({ visitorId })
}
