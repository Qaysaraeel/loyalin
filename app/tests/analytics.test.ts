import { describe, expect, it } from 'vitest'
import { analyticsCsv, analyticsReport, kpiChange, kpiText, makeRange, periodStats, visitTrend } from '../src/lib/analytics'
import { joinMembers } from '../src/lib/members'
import type { Activity, DashboardData, Level } from '../src/lib/types'
import { openDb } from './db'
import prototype from './prototype-numbers.json'

/** The sample data with its original dates, exactly as the prototype counted it. */
async function sample() {
  const db = await openDb(), { data } = await db.one('select data from private.demo_seed')
  const levels = (await db.call<DashboardData>('load_dashboard')).levels
  await db.pg.close()
  const table = (name: string) => data[name].rows.map((row: unknown[]) => Object.fromEntries(data[name].cols.map((col: string, i: number) => [col, row[i]])))
  const activities: Activity[] = table('activities').sort((a: Activity, b: Activity) => Date.parse(b.created_at) - Date.parse(a.created_at) || b.id - a.id)
  return { levels: levels as Level[], members: joinMembers({ members: table('members'), cards: table('cards') }), activities, now: Date.parse(data.made_at) }
}
const { now, ...data } = await sample()

describe('Analytics sama dengan prototype', () => {
  it.each(prototype.analytics)('$from sampai $to', expected => {
    const report = analyticsReport(data, makeRange(expected.from, expected.to, '2026-12-22')!, now), { stats, segments } = report
    expect({
      from: report.range.from, to: report.range.to, counts: stats.counts, rewards: stats.rewards, trend: report.trend.map(b => [b.label, b.joined, b.returning]),
      peak: report.peak.map(b => b.visits), progress: report.progress.map(b => b.cards), segments: Object.fromEntries(Object.entries(segments).map(([key, rows]) => [key, rows.length])),
      best: Number.parseInt(segments.loyal[0]!.value), levels: report.levels.map(l => [l.name, l.count, l.away]), ups: stats.levelUps,
    }).toEqual(expected)
    expect(analyticsCsv(report, 'Data demo').split('\r\n')[1]).toBe(`"Periode","${expected.from}","${expected.to}"`)
  })
})

const act = (type: string, created_at: string, over: Partial<Activity> = {}) => ({ type, member_id: 1, card_id: 'a', created_at, ...over }) as Activity
it('reward kedaluwarsa dihitung terpisah dan yang dibatalkan tidak dihitung', () => {
  const list = [act('void', '2026-12-05T03:00:00Z', { was: 'reward', card_id: 'b' }), act('unlock', '2026-12-02T03:00:00Z', { card_id: 'b', expires_at: '2026-12-04T00:00:00Z' }), act('unlock', '2026-12-01T03:00:00Z', { expires_at: '2027-01-01T00:00:00Z' })]
  expect(periodStats(list, { from: '2026-12-01', to: '2026-12-10' }, now).rewards).toEqual({ redeemed: 0, ready: 1, expired: 1 })
})
it('rentang tanggal', () => {
  const today = '2026-12-22'
  expect(makeRange('2026-12-22', today, today)).toEqual({ from: today, to: today, days: 1 })
  expect(makeRange('2025-12-22', today, today)!.days).toBe(366)
  for (const [from, to] of [['', today], [today, ''], ['2026-12-22', '2026-12-21'], ['2026-12-01', '2026-12-23'], ['2025-12-21', today]]) expect(makeRange(from!, to!, today)).toBeNull()
  expect(visitTrend([], makeRange('2026-12-13', today, today)!).map(b => [b.from, b.to]).at(-1)).toEqual(['2026-12-21', today])
})
it('angka dan perubahannya, juga tanpa data', () => {
  expect([kpiText('repeat', [197, 207]), kpiText('visits', [1017, 207]), kpiText('redeem', [0, 0])]).toEqual(['95%', '4,9', '—'])
  expect(kpiChange('repeat', [1, 2], [1, 4])).toEqual({ text: '+25 poin', trend: 'positive' })
  expect(kpiChange('visits', [2, 1], [5, 2])).toEqual({ text: '-0,5', trend: 'negative' })
  expect(kpiChange('repeat', [5000, 10000], [5001, 10000])).toEqual({ text: '0 poin', trend: '' })
  expect(kpiChange('repeat', [1, 2], [0, 0])).toEqual({ text: '—', trend: '' })
  const empty = analyticsReport({ members: [], levels: data.levels, activities: [] }, makeRange('2026-12-01', '2026-12-07', '2026-12-22')!, now)
  expect(empty.stats.counts.repeat).toEqual([0, 0])
  expect(empty.segments.loyal).toEqual([])
})
