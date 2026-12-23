import { toCsv } from './csv'
import { cardId, dateTime } from './format'
import { activityLabel, rewardAvailable } from './members'
import { addDays, dayOf } from './stats'
import type { Activity, Member } from './types'

export type LogFilter = { query: string; type: string; period: 'all' | 'today' | '7' | '30' | 'custom'; operator: string; from: string; to: string }
export const noLogFilter: LogFilter = { query: '', type: 'all', period: 'all', operator: 'all', from: '', to: '' }
/** Shown to people and written in the CSV, so an activity can be found again. */
export const activityId = (a: Activity) => `ACT-${String(a.id).padStart(6, '0')}`
export const invalidRange = (filter: LogFilter) => filter.period === 'custom' && filter.from !== '' && filter.to !== '' && filter.from > filter.to

export function filterActivities(activities: Activity[], filter: LogFilter, now = Date.now()) {
  if (invalidRange(filter)) return []
  const query = filter.query.trim().toLowerCase(), digits = query.replace(/[\s-]/g, ''), today = dayOf(now)
  const [from, to] = filter.period === 'custom' ? [filter.from, filter.to]
    : filter.period === 'today' ? [today, today] : filter.period === 'all' ? ['', ''] : [addDays(today, 1 - Number(filter.period)), today]
  return activities.filter(a => {
    if (query && !a.name.toLowerCase().includes(query) && !activityId(a).toLowerCase().includes(query) && !(digits && a.card_id?.includes(digits))) return false
    if (filter.type !== 'all' && (a.was ?? a.type) !== filter.type) return false
    if (filter.operator !== 'all' && a.operator !== filter.operator) return false
    if (!from && !to) return true
    const day = dayOf(a.created_at)
    return (!from || day >= from) && (!to || day <= to)
  })
}

/**
 * What cancelling this activity would do, why it is not possible, or null when there is nothing to offer.
 * Only for showing it beforehand: undo_activity in the database decides.
 */
export function undoPlan(a: Activity, member: Member | undefined, activities: Activity[]): { title: string; note: string } | { block: string } | null {
  if (!member) return null
  const finished = member.history.find(card => card.id === a.card_id)
  if (a.type === 'reward') {
    if (!finished?.redeemed) return null
    const back = rewardAvailable({ ...finished, redeemed: false }) ? 'kembali siap ditukar' : 'kembali belum ditukar, tetapi masa berlakunya sudah habis'
    return { title: 'Batalkan penukaran reward?', note: `${finished.reward} milik ${member.name} ${back}.` }
  }
  if (a.type !== 'stamp' || !(a.after! > a.before!)) return null
  const title = 'Batalkan stamp?', back = `Kartu ${member.name} kembali ke ${a.before}/${a.goal} stamp`
  const newest = activities.find(other => other.type === 'stamp' && other.card_id === a.card_id)?.id === a.id
  if (member.active.id === a.card_id) {
    return newest && a.after === member.active.earned ? { title, note: `${back}.` }
      : { block: 'Hanya stamp terakhir yang bisa dibatalkan di sini. Untuk mengurangi stamp lain, buka detail member lalu Koreksi stamp.' }
  }
  if (!finished || !newest || a.after !== finished.earned) return null
  if (finished.redeemed) return { block: 'Reward dari kartu ini sudah ditukar. Batalkan penukarannya dulu.' }
  if (member.active.cycle !== finished.cycle + 1 || member.active.earned > 0) return { block: 'Kartu berikutnya sudah berisi stamp, jadi stamp ini tidak bisa dibatalkan lagi.' }
  return { title, note: `${back} di level ${finished.level}. Reward dan kartu baru dari stamp ini ikut ditarik.` }
}

export function activityCsv(activities: Activity[]) {
  return toCsv([
    ['Activity ID', 'Member', 'Card ID', 'Level kartu', 'Aktivitas', 'Detail', 'Operator', 'Waktu (WIB)', 'Stamp sebelum', 'Stamp sesudah', 'Target stamp', 'Nominal pembelian (Rp)', 'Reward', 'Alasan'],
    // Card ID in groups of four, so a spreadsheet keeps it as text instead of rounding it.
    ...activities.map(a => [activityId(a), a.name, a.card_id && cardId(a.card_id), a.level, activityLabel(a), a.detail, a.operator, dateTime(a.created_at), a.before, a.after, a.goal, a.amount, a.reward, a.reason]),
  ])
}
