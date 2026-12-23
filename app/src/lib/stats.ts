import type { Activity, Member } from './types'
import { readyRewards } from './members'

const dayMs = 86_400_000
/** The shop's calendar day (WIB, always UTC+7) as YYYY-MM-DD, whatever the time zone of this device is. */
export const dayOf = (time: string | number) => new Date((typeof time === 'number' ? time : Date.parse(time)) + 7 * 3_600_000).toISOString().slice(0, 10)
export const addDays = (day: string, days: number) => new Date(Date.parse(`${day}T00:00:00Z`) + days * dayMs).toISOString().slice(0, 10)
export const weekdays = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
export const weekdayOf = (day: string) => (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7
const shortDate = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' })
export const dayLabel = (day: string) => shortDate.format(new Date(`${day}T00:00:00Z`))

/** Stamps given minus corrections, both days included. Cancelled stamps have type "void" and do not count. */
export const stampsIn = (activities: Activity[], from: string, to: string) => activities.reduce((sum, a) => {
  if (a.type !== 'stamp' && a.type !== 'fix') return sum
  const day = dayOf(a.created_at)
  return day >= from && day <= to ? sum + a.after! - a.before! : sum
}, 0)

/** One bar per day for 7 days, or one bar per five days for 30. */
export function stampSeries(activities: Activity[], days: number, now = Date.now()) {
  const today = dayOf(now), size = Math.ceil(days / 7), series: { label: string; stamps: number }[] = []
  for (let i = 0; i < days; i += size) {
    const from = addDays(today, i - days + 1)
    series.push({ label: size === 1 ? weekdays[weekdayOf(from)]! : dayLabel(from), stamps: stampsIn(activities, from, addDays(from, size - 1)) })
  }
  return series
}

/** The four numbers at the top of Overview, for the last 30 days including today. */
export function overviewNumbers(members: Member[], activities: Activity[], now = Date.now()) {
  const today = dayOf(now), since = addDays(today, -29), current = new Set(members.map(member => member.id))
  const recent = (type: string) => new Set(activities.filter(a => a.type === type && current.has(a.member_id) && dayOf(a.created_at) >= since).map(a => a.member_id)).size
  const active = recent('stamp')
  return {
    members: members.length, joined: recent('new'), active, activeShare: members.length ? Math.round(active / members.length * 100) : 0,
    stamps: stampsIn(activities, since, today), rewards: members.reduce((sum, member) => sum + readyRewards(member), 0),
  }
}
