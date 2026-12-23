import { describe, expect, it } from 'vitest'
import { ago, normalizePhone, phone } from '../src/lib/format'
import { activityLabel, filterMembers, joinMembers, noFilter, readyRewards, rewardState } from '../src/lib/members'
import type { Activity, Card, MemberRow } from '../src/lib/types'
import { openDb } from './db'
import prototype from './prototype-numbers.json'

const card = (over: Partial<Card>) => ({ id: '1', member_id: 1, cycle: 1, earned: 0, goal: 10, completed_at: null, expires_at: null, redeemed: false, ...over }) as Card
const member = (id: number, over: Partial<MemberRow> = {}) => ({ id, name: 'Rani', phone: '6281234567896', verified: true, level: 1, ...over }) as MemberRow
const done = '2026-01-01T00:00:00Z'

describe('data member', () => {
  it('memisahkan kartu aktif dari riwayat, yang terbaru di depan', () => {
    const [rani] = joinMembers({ members: [member(1)], cards: [card({ cycle: 1, completed_at: done }), card({ cycle: 3 }), card({ cycle: 2, completed_at: done })] })
    expect(rani!.active.cycle).toBe(3)
    expect(rani!.history.map(c => c.cycle)).toEqual([2, 1])
  })
  it('reward kedaluwarsa atau sudah ditukar tidak dihitung', () => {
    const cards = [card({ cycle: 4 }), card({ cycle: 3, completed_at: done }), card({ cycle: 2, completed_at: done, redeemed: true }), card({ cycle: 1, completed_at: done, expires_at: '2026-02-01T00:00:00Z' })]
    const [rani] = joinMembers({ members: [member(1)], cards })
    expect(readyRewards(rani!)).toBe(1)
    expect(rani!.history.map(rewardState)).toEqual(['Siap ditukar', 'Ditukar', 'Kedaluwarsa'])
  })
  it('mencari dengan nama atau nomor dalam format apa pun', () => {
    const list = joinMembers({ members: [member(1), member(2, { name: 'Dimas', phone: '6285700001111', verified: false, level: 2 })], cards: [card({}), card({ member_id: 2 })] })
    const ids = (over: object) => filterMembers(list, { ...noFilter, ...over }).map(m => m.id)
    expect(ids({ query: 'ran' })).toEqual([1])
    expect(ids({ query: '0857 0000' })).toEqual([2])
    expect(ids({ query: '+62 857' })).toEqual([2])
    expect(ids({ query: 'zzz' })).toEqual([])
    expect(ids({ verified: 'no' })).toEqual([2])
    expect(ids({ level: '2' })).toEqual([2])
    expect(ids({ reward: 'ready' })).toEqual([])
  })
  it('data dari database terbaca lengkap', async () => {
    const db = await openDb()
    const members = joinMembers(await db.call('load_dashboard', {}) as Parameters<typeof joinMembers>[0])
    expect(members.length).toBe(prototype.members)
    expect(members.reduce((n, m) => n + readyRewards(m), 0)).toBe(prototype.ready)
  }, 60_000)
})

describe('format', () => {
  it('nomor dan waktu', () => {
    expect(['0812-3456', '8123456', '+62 812 3456'].map(normalizePhone)).toEqual(['628123456', '628123456', '628123456'])
    expect(phone('6281234567896')).toBe('+62 812 3456 7896')
    const now = Date.parse('2026-01-02T00:00:00Z')
    expect(['2026-01-02T00:00:00Z', '2026-01-01T23:30:00Z', '2026-01-01T20:00:00Z', done].map(t => ago(t, now))).toEqual(['Baru saja', '30 menit lalu', '4 jam lalu', '1 hari lalu'])
    expect(activityLabel({ type: 'void', was: 'stamp' } as Activity)).toBe('Stamp diberikan (dibatalkan)')
  })
})
