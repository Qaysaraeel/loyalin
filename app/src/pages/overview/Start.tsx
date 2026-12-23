import { useNavigate } from 'react-router'
import { useDashboard } from '../../lib/dashboard'
import { programSaved } from '../../lib/program'

/** The first steps of a new business. Gone once a member has a stamp. */
export default function Start({ onScan }: { onScan: () => void }) {
  const { business, members, activities, operator } = useDashboard(), navigate = useNavigate()
  const joined = members.length > 0
  if (joined && activities.some(a => a.type === 'stamp')) return null
  const steps = [
    // Whoever already added a member has moved past the design.
    ...(operator.role === 'owner' ? [{ title: 'Atur kartu', text: 'Pilih desain, target stamp, dan reward.', done: joined || programSaved(business.id), ready: true, go: () => void navigate('/dashboard/program') }] : []),
    { title: 'Tambah member pertama', text: 'Cukup nama dan nomor WhatsApp.', done: joined, ready: true, go: () => void navigate('/dashboard/members', { state: { open: 'add' } }) },
    { title: 'Coba scan', text: 'Beri stamp pertama ke member itu.', done: false, ready: joined, go: onScan },
  ]
  const next = steps.findIndex(step => !step.done)
  return (
    <section className="panel start-panel" aria-labelledby="start-title">
      <div className="panel-head"><div><h2 id="start-title">Mulai program loyalty kamu</h2><small>Beberapa langkah sampai stamp pertama</small></div></div>
      <ol className="start-steps">{steps.map(({ title, text, done, ready, go }, i) => (
        <li key={title}><button type="button" className={i === next ? 'start-step next' : 'start-step'} disabled={!ready} onClick={go}><i>{done ? '✓' : i + 1}</i><strong>{title}</strong><small>{done ? 'Selesai' : text}</small></button></li>
      ))}</ol>
    </section>
  )
}
