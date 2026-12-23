import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useParams } from 'react-router'
import { customerMessage, type PortalData } from '../../lib/portal'
import { supabase } from '../../lib/supabase'
import './pelanggan.css'

export default function Pelanggan() {
  const { token = '' } = useParams()
  return <Portal key={token} token={token} />
}

/** Reads the card every 2 seconds while the page is visible. null means the link does not exist. */
function usePortal(token: string) {
  const [data, setData] = useState<PortalData | null>()
  const [offline, setOffline] = useState(false)
  const load = useRef(() => {})
  useEffect(() => {
    let stopped = false, busy = false, timer = 0
    load.current = async () => {
      clearTimeout(timer)
      if (busy) return
      busy = true
      const result = await supabase.rpc('portal_open', { p_token: token }).abortSignal(AbortSignal.timeout(8000))
      busy = false
      if (stopped) return
      setOffline(Boolean(result.error))
      if (!result.error) setData(result.data as PortalData | null)
      if (!document.hidden && (result.error || result.data)) timer = window.setTimeout(load.current, 2000)
    }
    const onVisible = () => { if (document.hidden) clearTimeout(timer); else load.current() }
    load.current()
    document.addEventListener('visibilitychange', onVisible)
    return () => { stopped = true; clearTimeout(timer); document.removeEventListener('visibilitychange', onVisible) }
  }, [token])
  return { data, offline, reload: useCallback(() => load.current(), []) }
}

// shortcut: this device check lives in the browser only, and the demo code is public. A real product must check the device in the database.
const deviceKey = (token: string) => `loyalin-portal-${token}`
function knownDevice(token: string) {
  try { return localStorage.getItem(deviceKey(token)) !== null } catch { return false }
}

function Portal({ token }: { token: string }) {
  const { data, offline, reload } = usePortal(token)
  const [known, setKnown] = useState(() => knownDevice(token))
  if (data === undefined) return (
    <Gate title={offline ? 'Kartu belum bisa dimuat' : 'Membuka kartu…'}>{offline && <><p>Periksa koneksi internet, lalu coba lagi.</p><button type="button" onClick={reload}>Coba lagi</button></>}</Gate>
  )
  if (data === null) return <Gate title="Kartu tidak ditemukan"><p>Minta link baru ke kasir.</p></Gate>
  const card = known ? customerMessage(data) : null
  if (!card) return <Verify token={token} data={data} onVerified={() => {
    try { localStorage.setItem(deviceKey(token), '1') } catch { /* private browsing: the code is asked again next time */ }
    setKnown(true)
    reload()
  }} />
  return (
    <>
      <CustomerPage message={JSON.stringify(card)} onLevelSeen={() => void supabase.rpc('portal_seen_level', { p_token: token }).then()} />
      {offline && <p className="pelanggan-offline" role="status">Koneksi terputus. Yang tampil adalah data terakhir.</p>}
    </>
  )
}

function CustomerPage({ message, onLevelSeen }: { message: string; onLevelSeen: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null), seen = useRef(onLevelSeen)
  const [ready, setReady] = useState(false)
  useEffect(() => { seen.current = onLevelSeen })
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow) return
      if (event.data?.type === 'loyalin-portal-ready') setReady(true)
      if (event.data?.type === 'loyalin-level-seen') seen.current()
    }
    addEventListener('message', receive)
    return () => removeEventListener('message', receive)
  }, [])
  useEffect(() => { if (ready) frame.current!.contentWindow!.postMessage(JSON.parse(message), location.origin) }, [message, ready])
  return <iframe ref={frame} className="pelanggan-page" src="/customer.html" title="Kartu loyalitas" allow="web-share" />
}

function Verify({ token, data, onVerified }: { token: string; data: PortalData; onVerified: () => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const code = String(new FormData(event.currentTarget).get('code')).trim()
    setBusy(true)
    setError('')
    const result = await supabase.rpc('portal_verify', { p_token: token, p_code: code })
    setBusy(false)
    if (result.data === true) onVerified()
    else setError(result.error ? 'Kode belum bisa diperiksa. Periksa koneksi, lalu coba lagi.' : 'Kode salah. Periksa lagi kode contohnya.')
  }
  return (
    <Gate title="Buka kartumu" business={data.business}>
      <p>Masukkan kode untuk nomor WhatsApp {data.phone_hint}.</p>
      <form onSubmit={submit}>
        <label htmlFor="otp">Kode OTP</label>
        <input id="otp" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" title="6 angka" maxLength={6} required autoFocus aria-describedby="otp-demo" />
        <p className="pelanggan-error" role="alert">{error}</p>
        <button disabled={busy}>{busy ? 'Memeriksa…' : 'Buka kartu'}</button>
      </form>
      <p className="pelanggan-demo" id="otp-demo">Demo: kode tidak dikirim lewat WhatsApp. Pakai <strong>246810</strong>.</p>
    </Gate>
  )
}

function Gate({ title, business, children }: { title: string; business?: string; children?: ReactNode }) {
  return (
    <main className="pelanggan-gate"><div>
      <img src="/logo.svg" alt="Loyalin" />
      {business && <p className="pelanggan-business">{business}</p>}
      <h1>{title}</h1>
      {children}
    </div></main>
  )
}
