import type { Activity, Card, Level, Member } from './types'

/** Card IDs are 12 digits; a person may type them with spaces or dashes. */
export function normalizeScanId(raw: string) {
  const text = raw.trim(), id = text.replace(/[\s-]/g, '')
  return /^[\d\s-]+$/.test(text) && /^\d{12}$/.test(id) ? id : null
}

export type Found = { member: Member; card: Card; kind: 'stamp' | 'reward' }
export function findCard(members: Member[], id: string | null): Found | null {
  for (const member of members) {
    if (member.active.id === id) return { member, card: member.active, kind: 'stamp' }
    const card = member.history.find(c => c.id === id)
    if (card) return { member, card, kind: 'reward' }
  }
  return null
}

export const needsAmount = (card: Card) => card.method === 'spend' || card.minimum > 0

/** What give_stamp will add, for the preview only; the database decides. Zero means the amount is not enough. */
export function stampCount(card: Card, amount: number) {
  if (needsAmount(card) && !(Number.isInteger(amount) && amount > 0 && amount >= card.minimum && amount <= 100_000_000)) return 0
  return Math.min(card.method === 'spend' ? Math.floor(amount / card.spend) : 1, card.goal - card.earned)
}

export const recentStamp = (activities: Activity[], memberId: number, now = Date.now()) =>
  activities.find(a => a.type === 'stamp' && a.member_id === memberId && now - Date.parse(a.created_at) < 10 * 60_000)

export function afterFull(member: Member, levels: Level[]) {
  const at = Math.max(0, levels.findIndex(level => level.id === member.level)), next = levels[at + 1]
  return next ? `naik ke Level ${next.no}, ${next.name}` : `kartu ${levels[at]!.name} baru diterbitkan`
}
