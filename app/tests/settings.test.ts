import { expect, it } from 'vitest'
import { canOpen } from '../src/lib/access'
import { messagesUsed } from '../src/lib/plan'
import type { Activity, Member, Message, Staff } from '../src/lib/types'

it('kuota menghitung OTP dan notifikasi periode ini, bukan campaign', () => {
  const start = '2026-12-04T00:00:00Z', later = '2026-12-05T00:00:00Z', before = '2026-12-03T00:00:00Z'
  const joined = (member_id: number, created_at: string, otp_sent = false) => ({ type: 'new', member_id, created_at, otp_sent }) as Activity
  const members = [{ id: 1, verified: true }, { id: 2, verified: false }, { id: 3, verified: true }] as Member[]
  // Member 9 was deleted after getting an OTP, so that message still counts.
  const activities = [joined(1, later), joined(2, later), joined(3, before), joined(9, later, true), { ...joined(1, later), type: 'stamp' }]
  const messages = [[later, false], [later, true], [before, false]].map(([created_at, campaign]) => ({ created_at, campaign })) as Message[]
  expect(messagesUsed(members, activities, messages, start)).toBe(3)
})
it('kasir hanya mendapat tiga menu', () => {
  const pages = ['overview', 'members', 'program', 'activity', 'analytics', 'campaigns', 'settings']
  expect(pages.filter(page => canOpen({ role: 'cashier' } as Staff, page))).toEqual(['overview', 'members', 'activity'])
  expect(pages.every(page => canOpen({ role: 'owner' } as Staff, page))).toBe(true)
})
