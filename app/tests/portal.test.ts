import { afterAll, beforeAll, expect, it } from 'vitest'
import { joinMembers } from '../src/lib/members'
import { customerMessage, previewMessage, type PortalData } from '../src/lib/portal'
import type { DashboardData } from '../src/lib/types'
import { openDb, type Db } from './db'

let db: Db
beforeAll(async () => { db = await openDb() })
afterAll(() => db.pg.close())

it('halaman pelanggan dan pratinjau dashboard menampilkan data yang sama', async () => {
  const data = await db.call<DashboardData>('load_dashboard'), rani = joinMembers(data).find(m => m.name === 'Rani')!
  const open = customerMessage(await db.call<PortalData>('portal_open', { p_token: rani.portal_token }, 'anon'))!
  expect(open.active).toMatchObject({ earned: 9, done: false })
  expect(open.history.at(-1)).toMatchObject({ earned: 10, redeemed: false, expired: false })
  expect({ ...open, seenLevel: 0 }).toEqual({ ...previewMessage(rani, data.levels), seenLevel: 0 })
})
it('sebelum OTP tidak ada data kartu', async () => {
  const { token } = await db.join('Baru Sekali', '081299990001')
  const locked = await db.call<PortalData>('portal_open', { p_token: token }, 'anon')
  expect(Object.keys(locked).sort()).toEqual(['business', 'phone_hint', 'verified'])
  expect(customerMessage(locked)).toBeNull()
  await db.call('portal_verify', { p_token: token, p_code: '246810' }, 'anon')
  expect(customerMessage(await db.call<PortalData>('portal_open', { p_token: token }, 'anon'))?.member.phone).toBe('+62 812 9999 0001')
})
