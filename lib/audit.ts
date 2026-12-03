import { prisma } from '@/lib/prisma'

/** Record an admin action for the audit trail (best-effort, never blocks the action). */
export async function audit(adminId: string, action: string, details: unknown = {}) {
  try {
    await prisma.auditLog.create({ data: { adminId, action, details: (details ?? {}) as object } })
  } catch {
    /* audit logging must never break the primary operation */
  }
}
