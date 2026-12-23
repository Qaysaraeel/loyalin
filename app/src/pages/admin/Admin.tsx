import { useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import Frame from '../../components/Frame'
import { AdminProvider } from '../../lib/admin'
import { useSession } from '../../lib/session'
import Bisnis from './Bisnis'
import Pembayaran from './Pembayaran'
import Pengaturan from './Pengaturan'
import Ringkasan from './Ringkasan'
import './admin.css'

export default function Admin() {
  const session = useSession()
  useEffect(() => { document.documentElement.dataset.card = 'graphite' }, []) // black accents, apart from every business
  if (session === undefined) return null
  if (!session) return <Navigate to="/masuk" replace />
  return (
    <AdminProvider>
      <Frame label="Menu Super Admin" settings={{ to: '/admin/pengaturan', label: 'Pengaturan', icon: 'settings' }} groups={[{ items: [
        { to: '/admin/ringkasan', label: 'Ringkasan', icon: 'overview' }, { to: '/admin/bisnis', label: 'Bisnis', icon: 'shop' }, { to: '/admin/pembayaran', label: 'Pembayaran', icon: 'program' },
      ] }]}>
        <Routes>
          <Route path="ringkasan" element={<Ringkasan />} />
          <Route path="bisnis" element={<Bisnis />} />
          <Route path="pembayaran" element={<Pembayaran />} />
          <Route path="pengaturan" element={<Pengaturan />} />
          <Route path="*" element={<Navigate to="/admin/ringkasan" replace />} />
        </Routes>
      </Frame>
    </AdminProvider>
  )
}
