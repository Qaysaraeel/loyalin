import { normalizePhone } from './format'
import type { Activity, Card, DashboardData, Member } from './types'

export function joinMembers({ members, cards }: Pick<DashboardData, 'members' | 'cards'>): Member[] {
  const byMember = Map.groupBy(cards, card => card.member_id)
  return members.flatMap(member => {
    const own = (byMember.get(member.id) ?? []).toSorted((a, b) => b.cycle - a.cycle)
    const active = own.find(card => !card.completed_at)
    return active ? [{ ...member, active, history: own.filter(card => card !== active) }] : []
  })
}

export const rewardAvailable = (card: Card, now = Date.now()) =>
  Boolean(card.completed_at) && !card.redeemed && (!card.expires_at || now < Date.parse(card.expires_at))
export const rewardState = (card: Card) => card.redeemed ? 'Ditukar' : rewardAvailable(card) ? 'Siap ditukar' : 'Kedaluwarsa'
export const readyRewards = (member: Member, now?: number) => member.history.filter(card => rewardAvailable(card, now)).length

export type MemberFilter = { query: string; reward: 'all' | 'ready' | 'none'; verified: 'all' | 'yes' | 'no'; level: string }
export const noFilter: MemberFilter = { query: '', reward: 'all', verified: 'all', level: 'all' }

export function filterMembers(members: Member[], filter: MemberFilter) {
  const query = filter.query.trim().toLowerCase(), digits = normalizePhone(query)
  return members.filter(member =>
    (!query || member.name.toLowerCase().includes(query) || (digits !== '' && member.phone.includes(digits))) &&
    (filter.reward === 'all' || (readyRewards(member) > 0) === (filter.reward === 'ready')) &&
    (filter.verified === 'all' || member.verified === (filter.verified === 'yes')) &&
    (filter.level === 'all' || member.level === Number(filter.level)))
}

const typeNames: Record<string, string> = {
  stamp: 'Stamp diberikan', unlock: 'Reward tercapai', level: 'Naik level', reward: 'Reward ditukar', new: 'Member baru',
  fix: 'Stamp dikoreksi', edit: 'Data diubah', remove: 'Member dihapus', undo: 'Dibatalkan',
}
/** For the activity filters, in the order of the menu. */
export const activityTypes = ['stamp', 'reward', 'unlock', 'level', 'new', 'fix', 'undo', 'edit', 'remove'].map(type => [type, type === 'stamp' ? 'Stamp' : typeNames[type]!] as const)
/** A cancelled activity has type "void"; `was` keeps what it originally recorded. */
export const activityLabel = (a: Activity) => (typeNames[a.was ?? a.type] ?? a.type) + (a.was ? ' (dibatalkan)' : '')
