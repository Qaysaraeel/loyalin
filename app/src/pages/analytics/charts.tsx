import type { CSSProperties } from 'react'
import { rewardLabels, type Report } from '../../lib/analytics'
import { number } from '../../lib/format'

/** A curve through every point that never rises above or dips below the data between two points. */
function smoothLine(p: [number, number][]) {
  const d = p.slice(1).map((q, i) => (q[1] - p[i]![1]) / (q[0] - p[i]![0]))
  const m = p.map((_, i) => i === 0 ? d[0]! : i === p.length - 1 ? d[i - 1]! : d[i - 1]! * d[i]! <= 0 ? 0 : 2 * d[i - 1]! * d[i]! / (d[i - 1]! + d[i]!))
  return p.map(([x, y], i) => {
    if (!i) return `M${x} ${y}`
    const [a, b] = p[i - 1]!, h = (x - a) / 3
    return 'C' + [a + h, b + m[i - 1]! * h, x - h, y - m[i]! * h, x, y].map(n => n.toFixed(1)).join(' ')
  }).join('')
}

export function Retention({ trend }: { trend: Report['trend'] }) {
  const W = 550, H = 195, left = 32, right = 19, top = 22, width = W - left - right, base = H - 34, n = trend.length
  const max = Math.max(4, Math.ceil(Math.max(...trend.flatMap(b => [b.joined, b.returning])) / 4) * 4)
  const x = (i: number) => n === 1 ? left + width / 2 : left + width * i / (n - 1), y = (v: number) => top + (base - top) * (1 - v / max)
  const line = (key: 'joined' | 'returning') => smoothLine(trend.map((b, i) => [x(i), y(b[key])])), half = n === 1 ? width / 2 : width / (n - 1) / 2
  return (
    <div id="an-retention" className="analytics-line" role="group" aria-label="Grafik retensi pelanggan">
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Member baru dan kembali per interval">
        <linearGradient id="an-fade" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--accent)" stopOpacity=".3" /><stop offset="1" stopColor="var(--accent)" stopOpacity="0" /></linearGradient>
        {[0, max / 2, max].map(v => <g key={v}><line x1={left} x2={W - right} y1={y(v)} y2={y(v)} stroke="var(--line)" /><text x={left - 9} y={y(v) + 4} textAnchor="end" fill="var(--muted)" fontSize="10">{v}</text></g>)}
        {n > 1 && <>
          <path className="an-area" d={`${line('returning')}V${base}H${left}Z`} fill="url(#an-fade)" />
          <path className="an-line" pathLength={1} d={line('joined')} fill="none" stroke="#a7a9b4" strokeWidth="1.75" strokeLinecap="round" />
          <path className="an-line" pathLength={1} d={line('returning')} fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" />
        </>}
        {trend.map((b, i) => {
          const label = `${b.label} · Member kembali: ${b.returning} · Member baru: ${b.joined}`, back = y(b.returning), fresh = y(b.joined), close = Math.abs(back - fresh) < 26
          return (
            <g key={b.from}>
              <text x={x(i)} y={H - 12} textAnchor="middle" fill="var(--muted)" fontSize="10">{b.label}</text>
              <g className={i === n - 1 ? 'an-point last' : 'an-point'} tabIndex={0} role="img" aria-label={label}>
                <title>{label}</title>
                <rect x={x(i) - half} y={0} width={half * 2} height={H} fill="transparent" />
                <line x1={x(i)} x2={x(i)} y1={top} y2={base} stroke="var(--muted)" strokeDasharray="2 4" />
                <circle cx={x(i)} cy={fresh} r="4.5" fill="#a7a9b4" stroke="var(--dm-surface-ffffff,#fff)" strokeWidth="2" />
                <text x={x(i)} y={close && fresh >= back ? fresh + 17 : fresh - 10} textAnchor="middle" fill="var(--muted)" fontSize="11.5" fontWeight="650">{b.joined}</text>
                <circle cx={x(i)} cy={back} r="4.5" fill="var(--accent)" stroke="var(--dm-surface-ffffff,#fff)" strokeWidth="2" />
                <text x={x(i)} y={close && back > fresh ? back + 17 : back - 10} textAnchor="middle" fill="var(--ink)" fontSize="11.5" fontWeight="650">{b.returning}</text>
              </g>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

const edges = ['var(--pg-1,#afa5c8)', 'var(--pg-2,#9484b5)', 'var(--pg-3,#75569e)', 'var(--pg-4,#4f407c)']
export function CardPiles({ progress }: { progress: Report['progress'] }) {
  const total = progress.reduce((sum, group) => sum + group.cards, 0), most = Math.max(1, ...progress.map(group => group.cards))
  return (
    <div className="analytics-progress" id="an-progress">{progress.map(({ label, cards }, i) => (
      <div key={label} className="card-pile-col" title={`${total ? Math.round(cards / total * 100) : 0}% dari kartu aktif`}>
        <div className="card-pile-plot"><div className={cards ? 'card-pile' : 'card-pile empty'} style={{ '--h': cards / most, '--edge': edges[i] } as CSSProperties}>{cards > 0 && <i />}<strong>{cards} kartu</strong></div></div>
        <span>{label}</span>{i === 3 && <small>Hampir dapat reward</small>}
      </div>
    ))}</div>
  )
}

const rewardColors = { redeemed: 'var(--accent)', ready: 'var(--pg-1,#b4a5cc)', expired: 'var(--chart-muted,#d9d6d2)' }
const statuses = ['redeemed', 'ready', 'expired'] as const
export function RewardRing({ rewards }: { rewards: Report['stats']['rewards'] }) {
  const total = statuses.reduce((sum, key) => sum + rewards[key], 0), parts = statuses.filter(key => rewards[key] > 0)
  const R = 64, S = 24, round = 2 * Math.PI * R, least = S + 4
  const arcs: { color: string; dash: number; at: number }[] = []
  if (parts.length < 2) arcs.push({ color: parts[0] ? rewardColors[parts[0]] : 'var(--chart-empty,#eaeae6)', dash: round, at: 0 })
  else { // Tiny shares keep a visible minimum length, taken from the larger ones; the legend holds the exact numbers.
    const extra = parts.map(key => Math.max(0, rewards[key] / total * round - least)), sum = extra.reduce((a, b) => a + b, 0)
    let at = 0
    parts.forEach((key, i) => {
      const length = least + (round - least * parts.length) * extra[i]! / sum
      arcs.push({ color: rewardColors[key], dash: Math.max(.01, length - least), at: at + least / 2 })
      at += length
    })
  }
  return (
    <div className="reward-layout">
      <div id="an-donut" className="reward-donut" role="img" aria-label={statuses.map(key => `${rewardLabels[key]}: ${rewards[key]}`).join(', ')}>
        <svg viewBox="0 0 160 160" aria-hidden="true">{arcs.map(({ color, dash, at }) => <circle key={color} cx="80" cy="80" r={R} fill="none" stroke={color} strokeWidth={S} strokeLinecap="round" strokeDasharray={`${dash.toFixed(2)} ${round}`} strokeDashoffset={(-at).toFixed(2)} />)}</svg>
        <div><strong>{total}</strong><small>reward</small></div>
      </div>
      <div className="reward-legend">{statuses.map(key => <div key={key} className="reward-legend-row"><i style={{ background: rewardColors[key] }} /><span>{rewardLabels[key]}</span><strong>{rewards[key]}</strong><small>{total ? Math.round(rewards[key] / total * 100) : 0}%</small></div>)}</div>
    </div>
  )
}

const dayNames = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu']
export function busiest(peak: Report['peak']) {
  const most = Math.max(...peak.map(day => day.visits)), days = dayNames.filter((_, i) => peak[i]!.visits === most)
  return most ? `Paling ramai: ${days.length > 2 ? `${days.length} hari` : days.join(' dan ')}` : 'Belum ada kunjungan'
}
export function BusyDays({ peak }: { peak: Report['peak'] }) {
  const most = Math.max(1, ...peak.map(day => day.visits))
  return (
    <div id="an-peak" className="peak-chart">{peak.map(({ label, visits }) => (
      <div key={label} className="peak-column"><div className="peak-plot"><div className={visits === most ? 'peak-bar peak' : 'peak-bar'} style={{ height: `${visits / most * 100}%` }}><strong>{number(visits)}</strong></div></div><small>{label}</small></div>
    ))}</div>
  )
}
