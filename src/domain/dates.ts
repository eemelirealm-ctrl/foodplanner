// Date helpers working in local time with ISO (YYYY-MM-DD) strings.

export function toISODate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function fromISODate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(d: Date | string, n: number): Date {
  const base = typeof d === 'string' ? fromISODate(d) : new Date(d)
  base.setDate(base.getDate() + n)
  return base
}

/** Monday of the week containing `d`. */
export function mondayOf(d: Date): string {
  const copy = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const dow = (copy.getDay() + 6) % 7 // 0 = Monday
  copy.setDate(copy.getDate() - dow)
  return toISODate(copy)
}
