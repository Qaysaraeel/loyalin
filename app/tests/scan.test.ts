import { describe, expect, it } from 'vitest'
import { joinMembers } from '../src/lib/members'
import { afterFull, findCard, normalizeScanId, recentStamp, stampCount } from '../src/lib/scan'
import type { Activity, Card, Level, MemberRow } from '../src/lib/types'

const card = (over: Partial<Card> = {}) => ({ id: '132400000001', member_id: 1, cycle: 1, earned: 2, goal: 10, method: 'visit', spend: 25000, minimum: 0, completed_at: null, ...over }) as Card
const levels = [{ no: 1, id: 1, name: 'Kenalan' }, { no: 2, id: 2, name: 'Teman' }] as Level[]
const [rani] = joinMembers({ members: [{ id: 1, name: 'Rani', level: 1 } as MemberRow], cards: [card({ cycle: 2 }), card({ id: '132400000000', completed_at: '2026-01-01T00:00:00Z' })] })

describe('scan', () => {
  it('membaca Card ID 12 digit saja', () => {
    expect(['1324 0000 0001', '1324-0000-0001', ' 132400000001 '].map(normalizeScanId)).toEqual(Array(3).fill('132400000001'))
    expect(['', '13240000000', '1324000000011', 'https://a.id/132400000001', '- - -'].map(normalizeScanId)).toEqual(Array(5).fill(null))
  })
  it('kartu aktif untuk stamp, kartu selesai untuk reward', () => {
    expect(findCard([rani!], '132400000001')?.kind).toBe('stamp')
    expect(findCard([rani!], '132400000000')?.kind).toBe('reward')
    expect(findCard([rani!], '999999999999')).toBeNull()
    expect(findCard([rani!], null)).toBeNull()
  })
  it('jumlah stamp mengikuti aturan kartu', () => {
    expect(stampCount(card(), 0)).toBe(1)
    expect(stampCount(card({ earned: 10 }), 0)).toBe(0)
    const spend = card({ method: 'spend' })
    expect([0, 24999, 25000, 60000, 9_000_000, 25000.5, 100_000_001, NaN].map(n => stampCount(spend, n))).toEqual([0, 0, 1, 2, 8, 0, 0, 0])
    expect([19999, 20000].map(n => stampCount(card({ minimum: 20000 }), n))).toEqual([0, 1])
  })
  it('stamp kurang dari 10 menit lalu dianggap baru', () => {
    const now = Date.parse('2026-01-01T10:00:00Z'), at = (time: string, type = 'stamp') => [{ type, member_id: 1, created_at: `2026-01-01T${time}Z` } as Activity]
    expect(recentStamp(at('09:51:00'), 1, now)).toBeTruthy()
    expect(recentStamp(at('09:50:00'), 1, now)).toBeUndefined()
    expect(recentStamp(at('09:59:00', 'void'), 1, now)).toBeUndefined()
    expect(recentStamp(at('09:59:00'), 2, now)).toBeUndefined()
  })
  it('kartu penuh naik level, level tertinggi berulang', () => {
    expect(afterFull(rani!, levels)).toBe('naik ke Level 2, Teman')
    expect(afterFull({ ...rani!, level: 2 }, levels)).toBe('kartu Teman baru diterbitkan')
  })
})
