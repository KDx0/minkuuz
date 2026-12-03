/** IST (Asia/Kolkata) date helpers — the world always runs on Indian time. */

export function istDay(date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(date)
}

/** A stable bucket key for a task frequency (daily / weekly / once). */
export function periodFor(frequency: string, date = new Date()): string {
  const freq = (frequency || 'daily').toLowerCase()
  if (freq === 'once') return 'once'
  const day = istDay(date)
  if (freq === 'weekly') {
    const [y, m, d] = day.split('-').map(Number)
    const utc = new Date(Date.UTC(y, m - 1, d))
    const mondayOffset = (utc.getUTCDay() + 6) % 7
    utc.setUTCDate(utc.getUTCDate() - mondayOffset)
    return `W:${utc.toISOString().slice(0, 10)}`
  }
  return `D:${day}`
}
