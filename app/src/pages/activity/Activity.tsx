import { useState } from 'react'
import { useLocation } from 'react-router'
import ActivityBadge from '../../components/ActivityBadge'
import Icon from '../../components/Icon'
import Pagination from '../../components/Pagination'
import { activityCsv, filterActivities, invalidRange, noLogFilter, type LogFilter } from '../../lib/activity'
import { downloadCsv } from '../../lib/csv'
import { useDashboard } from '../../lib/dashboard'
import { cardId, date, initial, number, time } from '../../lib/format'
import { activityTypes } from '../../lib/members'
import UtilityBar from '../dashboard/UtilityBar'
import ActivityDrawer from './ActivityDrawer'

const pageSize = 10

export default function Activity() {
  const { activities, operator, toast } = useDashboard()
  const wish = useLocation().state as { type?: string } | null // the filter chosen on Overview
  const [filter, setFilter] = useState<LogFilter>(() => ({ ...noLogFilter, type: wish?.type ?? 'all' }))
  const [wantedPage, setPage] = useState(1)
  const [openId, setOpenId] = useState<number | null>(null)

  const list = filterActivities(activities, filter)
  const pages = Math.max(1, Math.ceil(list.length / pageSize)), page = Math.min(wantedPage, pages)
  const start = (page - 1) * pageSize, visible = list.slice(start, start + pageSize)
  const operators = [...new Set(activities.map(a => a.operator))], opened = activities.find(a => a.id === openId)
  const filtered = filter.query.trim() !== '' || filter.type !== 'all' || filter.period !== 'all' || filter.operator !== 'all'

  function change(next: Partial<LogFilter>) {
    setFilter({ ...filter, ...next })
    setPage(1)
  }
  function download() {
    downloadCsv('activity', activityCsv(list))
    toast(`${number(list.length)} aktivitas diekspor.`)
  }

  return (
    <main className="main" id="activity-page">
      <div className="hero" id="activity-hero"><div><h1>Activity</h1><p>Riwayat aktivitas loyalitas bisnis.</p></div><UtilityBar /></div>
      <section className="panel activity-page-panel">
        <div className="activity-page-toolbar">
          <div><h2>Riwayat aktivitas <span className="member-count">{number(list.length)} aktivitas</span></h2></div>
          <div className="activity-filters">
            <label className="member-search"><Icon name="search" size={17} />
              <input id="log-search" type="search" placeholder="Cari member atau nomor kartu" aria-label="Cari member atau nomor kartu" value={filter.query} onChange={e => change({ query: e.target.value })} /></label>
            <select className="select" id="log-type" aria-label="Jenis aktivitas" value={filter.type} onChange={e => change({ type: e.target.value })}>
              <option value="all">Semua aktivitas</option>{activityTypes.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
            <select className="select" id="log-period" aria-label="Rentang tanggal" value={filter.period} onChange={e => change({ period: e.target.value as LogFilter['period'] })}>
              <option value="all">Semua tanggal</option><option value="today">Hari ini</option><option value="7">7 hari terakhir</option><option value="30">30 hari terakhir</option><option value="custom">Rentang khusus</option></select>
            <select className="select" id="log-operator" aria-label="Operator" value={filter.operator} onChange={e => change({ operator: e.target.value })}>
              <option value="all">Semua operator</option>{operators.map(name => <option key={name}>{name}</option>)}</select>
            {filtered && <button type="button" className="text-btn" id="log-reset" onClick={() => change(noLogFilter)}>Reset filter</button>}
            {operator.role === 'owner' && <button type="button" id="log-export" className="btn" disabled={!list.length} onClick={download}><Icon name="download" size={17} /> Export CSV</button>}
          </div>
        </div>
        {filter.period === 'custom' && (
          <div className="custom-dates" id="log-custom">
            <label>Dari <input type="date" aria-label="Tanggal mulai" value={filter.from} onChange={e => change({ from: e.target.value })} /></label>
            <label>Sampai <input type="date" aria-label="Tanggal akhir" value={filter.to} onChange={e => change({ to: e.target.value })} /></label>
            {invalidRange(filter) && <p className="form-error" role="alert">Tanggal mulai harus sebelum tanggal akhir.</p>}
          </div>
        )}
        <div className="table-wrap">
          <table className="log-table">
            <thead><tr><th>Member</th><th>Aktivitas</th><th>Detail</th><th>Operator</th><th>Waktu <span className="table-timezone">WIB</span></th><th aria-label="Lihat detail" /></tr></thead>
            <tbody id="log-rows">{visible.map(a => (
              <tr key={a.id} onClick={() => setOpenId(a.id)}>
                <td><div className="member-cell"><span className="member-avatar">{initial(a.name)}</span><div><span className="member-name">{a.name}</span><span className="member-phone">{a.card_id ? cardId(a.card_id) : '—'}</span></div></div></td>
                <td><ActivityBadge activity={a} /></td><td>{a.detail}</td><td>{a.operator}</td>
                <td><div className="log-time"><strong>{time(a.created_at)}</strong><small>{date(a.created_at)}</small></div></td>
                <td><button type="button" className="row-open" aria-label={`Lihat detail aktivitas ${a.name}`}><Icon name="right" size={16} /></button></td>
              </tr>
            ))}</tbody>
          </table>
          {!list.length && <div className="member-empty">{activities.length ? 'Tidak ada aktivitas yang cocok.' : 'Belum ada aktivitas. Setiap stamp dan reward akan tercatat di sini.'}</div>}
        </div>
        <div className="log-footer">
          <span>{list.length ? `Menampilkan ${number(start + 1)}–${number(start + visible.length)} dari ${number(list.length)} aktivitas` : '0 aktivitas'}</span>
          <Pagination page={page} pages={pages} onChange={setPage} />
        </div>
      </section>
      {opened && <ActivityDrawer key={opened.id} activity={opened} onClose={() => setOpenId(null)} />}
    </main>
  )
}
