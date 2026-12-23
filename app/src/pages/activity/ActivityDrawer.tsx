import { useState, type ReactNode } from 'react'
import ActivityBadge from '../../components/ActivityBadge'
import { Dialog, FormDialog } from '../../components/Dialog'
import Icon from '../../components/Icon'
import { activityId, undoPlan } from '../../lib/activity'
import { useDashboard } from '../../lib/dashboard'
import { cardId, dateTime, initial, number } from '../../lib/format'
import type { Activity } from '../../lib/types'

export default function ActivityDrawer({ activity: a, onClose }: { activity: Activity; onClose: () => void }) {
  const { members, activities, operator, act, toast } = useDashboard()
  const [undoing, setUndoing] = useState(false)
  const plan = operator.role === 'owner' ? undoPlan(a, members.find(member => member.id === a.member_id), activities) : null
  const rows: [string, ReactNode][] = [
    ['Activity ID', activityId(a)], ['Card ID', a.card_id ? cardId(a.card_id) : '—'], ['Level kartu', a.level], ['Operator', a.operator], ['Waktu (WIB)', dateTime(a.created_at)], ['Detail', a.detail],
    ['Nominal pembelian', a.amount != null && `Rp${number(a.amount)}`], ['Dibatalkan oleh', a.void_by && `${a.void_by}, ${dateTime(a.void_at!)}`], ['Alasan', a.reason], ['Reward', a.reward],
  ]
  return (
    <Dialog drawer id="activity-detail" title="Detail aktivitas" onClose={onClose}>
      <div className="drawer-body">
        <div className="drawer-profile"><span className="member-avatar">{initial(a.name)}</span><div><h3>{a.name}</h3><div><ActivityBadge activity={a} /></div></div></div>
        <section className="drawer-section"><h3>Informasi aktivitas</h3>
          <dl className="event-details">{rows.map(([label, value]) => value && <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></section>
        {a.goal && a.after != null && (
          <section className="drawer-section"><h3>Progres kartu</h3>
            <div className="event-progress"><Progress label="Sebelum" stamps={a.before} goal={a.goal} /><span className="event-arrow"><Icon name="arrow" size={17} /></span><Progress label="Sesudah" stamps={a.after} goal={a.goal} /></div></section>
        )}
        {plan && (
          <section className="drawer-section" id="event-undo-section">
            {'block' in plan ? <p className="drawer-empty">{plan.block}</p>
              : <div className="member-manage"><button type="button" className="btn danger-text" onClick={() => setUndoing(true)}>{a.type === 'reward' ? 'Batalkan penukaran' : 'Batalkan stamp'}</button></div>}
          </section>
        )}
      </div>
      {undoing && plan && 'note' in plan && (
        <FormDialog id="undo-dialog" title={plan.title} submit="Batalkan aktivitas" cancel="Kembali" danger onClose={() => setUndoing(false)} onSubmit={async form => {
          await act('undo_activity', { p_activity: a.id, p_reason: String(form.get('reason')).trim() })
          toast('Aktivitas dibatalkan.')
          onClose()
        }}>
          <p className="modal-note">{plan.note} Pembatalan tercatat di Activity.</p>
          <label className="field">Alasan<input name="reason" maxLength={120} autoComplete="off" required placeholder="Contoh: salah pilih pelanggan" /></label>
        </FormDialog>
      )}
    </Dialog>
  )
}

function Progress({ label, stamps, goal }: { label: string; stamps?: number; goal: number }) {
  return <div><span>{label}</span><strong>{stamps == null ? '—' : `${stamps}/${goal}`}</strong><div className="progress-track"><i style={{ width: `${(stamps ?? 0) / goal * 100}%` }} /></div></div>
}
