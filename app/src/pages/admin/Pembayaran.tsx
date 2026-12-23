import { useState } from 'react'
import { useIntro } from '../../components/intro'
import Pagination from '../../components/Pagination'
import { useAdmin } from '../../lib/admin'
import { dateTime, number, rupiah } from '../../lib/format'
import { planName } from '../../lib/plan'
import { ShopCell } from './parts'

const pageSize = 20
export default function Pembayaran() {
  const { businesses, payments } = useAdmin(), intro = useIntro(), [wanted, setPage] = useState(1)
  const pages = Math.max(1, Math.ceil(payments.length / pageSize)), page = Math.min(wanted, pages)
  return (
    <main className={intro}>
      <div className="hero"><div><h1>Pembayaran</h1><p>Semua pembayaran di sini simulasi. Tidak ada uang yang ditagih.</p></div></div>
      <section className="panel activity-panel">
        <div className="panel-head"><div><h2>Riwayat pembayaran</h2><small>Total {rupiah(payments.reduce((sum, payment) => sum + payment.amount, 0))}</small></div></div>
        <div className="table-wrap"><table>
          <thead><tr><th>Bisnis</th><th>Paket</th><th>Cara bayar</th><th>Nominal</th><th>Waktu</th></tr></thead>
          <tbody>{payments.slice((page - 1) * pageSize, page * pageSize).map(payment => (
            <tr key={payment.id}><td><ShopCell shop={businesses.find(shop => shop.id === payment.business_id)!} note={`Nomor ${payment.id}`} /></td><td>{planName(payment)}, {number(payment.members)} member</td>
              <td>{payment.method === 'qris' ? 'QRIS' : 'Transfer bank'}</td><td>{rupiah(payment.amount)}</td><td>{dateTime(payment.created_at)}</td></tr>
          ))}</tbody>
        </table>{!payments.length && <div className="member-empty">Belum ada pembayaran.</div>}</div>
        <div className="log-footer"><span>{number(payments.length)} pembayaran</span><Pagination page={page} pages={pages} onChange={setPage} /></div>
      </section>
    </main>
  )
}
