import { expect, it } from 'vitest'
import { addDays, dayOf, overviewNumbers, stampSeries, stampsIn } from '../src/lib/stats'
import type { Activity, DashboardData } from '../src/lib/types'
import { joinMembers } from '../src/lib/members'
import { openDb } from './db'
import prototype from './prototype-numbers.json'

const act = (created_at: string, over: Partial<Activity> = {}) => ({ type: 'stamp', member_id: 1, before: 0, after: 1, created_at, ...over }) as Activity

it('hari mengikuti WIB dan pindah bulan', () => {
  expect([dayOf('2026-12-31T16:59:59Z'), dayOf('2026-12-31T17:00:00Z')]).toEqual(['2026-12-31', '2027-01-01'])
  expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
})
it('koreksi mengurangi stamp, yang dibatalkan tidak dihitung', () => {
  const list = [act('2026-12-20T03:00:00Z', { after: 3 }), act('2026-12-20T04:00:00Z', { type: 'fix', before: 3, after: 1 }), act('2026-12-20T05:00:00Z', { type: 'void', was: 'stamp' }), act('2026-12-21T17:30:00Z')]
  expect(stampsIn(list, '2026-12-20', '2026-12-21')).toBe(1)
  expect(stampsIn(list, '2026-12-20', '2026-12-22')).toBe(2)
})
it('grafik 7 dan 30 hari berakhir hari ini', () => {
  const now = Date.parse('2026-12-22T05:00:00Z'), list = [act('2026-12-22T04:00:00Z'), act('2026-12-16T04:00:00Z'), act('2026-12-15T04:00:00Z')]
  expect(stampSeries(list, 7, now)).toEqual(['Rab', 'Kam', 'Jum', 'Sab', 'Min', 'Sen', 'Sel'].map((label, i) => ({ label, stamps: i === 0 || i === 6 ? 1 : 0 })))
  const month = stampSeries(list, 30, now)
  expect([month.length, month[0]!.label, month.reduce((sum, bar) => sum + bar.stamps, 0)]).toEqual([6, '23 Nov', 3])
})
it('angka Overview sama dengan prototype', async () => {
  const db = await openDb(), data = await db.call<DashboardData>('load_dashboard'), members = joinMembers(data)
  const n = overviewNumbers(members, data.activities)
  expect(n).toMatchObject({ members: prototype.members, stamps: prototype.stamps, rewards: prototype.ready })
  expect(stampSeries(data.activities, 30).reduce((sum, bar) => sum + bar.stamps, 0)).toBe(n.stamps)
  expect(overviewNumbers([], data.activities)).toMatchObject({ members: 0, active: 0, activeShare: 0, joined: 0, rewards: 0 })
  await db.pg.close()
})
