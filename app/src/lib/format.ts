const zone = 'Asia/Jakarta'
const dates = new Intl.DateTimeFormat('id-ID', { timeZone: zone, day: 'numeric', month: 'short', year: 'numeric' })
const times = new Intl.DateTimeFormat('id-ID', { timeZone: zone, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
const numbers = new Intl.NumberFormat('id-ID')

export const number = (n: number) => numbers.format(n)
export const rupiah = (n: number) => `Rp${number(n)}`
export const date = (iso: string) => dates.format(new Date(iso))
export const time = (iso: string) => times.format(new Date(iso))
export const dateTime = (iso: string) => `${date(iso)} · ${time(iso)} WIB`
export const cardId = (id: string) => id.replace(/(\d{4})(?=\d)/g, '$1 ')
export const phone = (p: string) => `+62 ${p.slice(2, 5)} ${p.slice(5, 9)} ${p.slice(9)}`
export const initial = (name: string) => name.slice(0, 1).toUpperCase()

export function greeting(hour = new Date().getHours()) {
  return `Selamat ${hour < 4 || hour >= 18 ? 'malam' : hour < 11 ? 'pagi' : hour < 15 ? 'siang' : 'sore'}`
}

/** Same rule as private.phone in the database: 0812…, 812… and 62812… are one number. */
export function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, '')
  return digits.startsWith('0') ? '62' + digits.slice(1) : digits.startsWith('8') ? '62' + digits : digits
}

export function ago(iso: string, now = Date.now()) {
  const minutes = Math.floor((now - Date.parse(iso)) / 60000)
  if (minutes < 1) return 'Baru saja'
  if (minutes < 60) return `${minutes} menit lalu`
  if (minutes < 1440) return `${Math.floor(minutes / 60)} jam lalu`
  return `${Math.floor(minutes / 1440)} hari lalu`
}
