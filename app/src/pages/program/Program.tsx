import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import CardFrame, { type Turn } from '../../components/CardFrame'
import { useDashboard } from '../../lib/dashboard'
import { draftLevels, isChanged, markProgramSaved, programPayload, ruleSummary, savedDraft, startLevels, type Draft } from '../../lib/program'
import UtilityBar from '../dashboard/UtilityBar'
import { finishes, goals, stampIcons, themes } from './choices'
import Levels from './Levels'

const tabs = [['design', 'Desain'], ['rules', 'Stamp & Reward'], ['levels', 'Level']] as const
type Tab = typeof tabs[number][0]

// Unsaved changes stay here while another menu is open.
let kept: Draft | null = null

export default function Program() {
  const { act, toast, levels: savedLevels, ...data } = useDashboard()
  const saved = savedDraft(data)
  // null means nothing was edited, so the form follows the saved program.
  const [edited, setEdited] = useState(kept)
  const [tab, setTab] = useState<Tab>('design')
  const [openLevel, setOpenLevel] = useState(1)
  const [sample, setSample] = useState('2')
  const [turn, setTurn] = useState<Turn>({ side: 'front', count: 0 })
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState('')
  const form = useRef<HTMLFormElement>(null), revealed = useRef(false)
  useEffect(() => { kept = edited })

  const draft = edited ?? saved, changed = isChanged(draft, saved), levels = draftLevels(draft)
  // The preview shows the opened level while the Level tab is active, otherwise the first level.
  const shown = (tab === 'levels' && levels.find(level => level.id === openLevel)) || levels[0]!

  const turnTo = (side: Turn['side']) => setTurn(({ count }) => ({ side, count: count + 1 }))
  function change(next: Partial<Draft>) {
    setFeedback('')
    setEdited({ ...draft, ...next })
  }
  const numeric = (value: string) => value === '' ? '' : Number(value)
  const focusTab = () => form.current!.querySelector<HTMLElement>('[role=tab][aria-selected=true]')!.focus({ preventScroll: true })

  function moveTab(event: KeyboardEvent) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    const at = tabs.findIndex(([key]) => key === tab), next = tabs.at((at + (event.key === 'ArrowRight' ? 1 : -1)) % tabs.length)!
    flushSync(() => setTab(next[0]))
    focusTab()
  }

  // A field that fails validation may sit in another tab or in a closed level. The first one is revealed so the browser can point at it.
  function reveal(event: FormEvent) {
    if (revealed.current) return
    revealed.current = true
    setTimeout(() => { revealed.current = false })
    const field = event.target as HTMLElement, level = field.closest<HTMLElement>('.level-item')
    flushSync(() => {
      setTab(field.closest('[role=tabpanel]')!.id.replace('panel-', '') as Tab)
      if (level) setOpenLevel(Number(level.dataset.id))
    })
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    if (busy || !changed) return
    setBusy(true)
    try {
      await act('save_program', { p: programPayload(draft, saved) })
      markProgramSaved(data.business.id)
      setEdited(null)
      setFeedback('Perubahan tersimpan. Aturan baru berlaku untuk kartu berikutnya.')
      toast('Program loyalty diperbarui.')
      focusTab()
    } catch (error) {
      toast((error as Error).message)
    }
    setBusy(false)
  }
  function reset() {
    setEdited(null)
    setFeedback('')
    turnTo('front')
    toast('Perubahan dibatalkan.')
    focusTab()
  }

  const panel = (key: Tab, children: ReactNode) => (
    <section className="panel studio-panel" id={`panel-${key}`} role="tabpanel" aria-labelledby={`tab-${key}`} hidden={tab !== key}>{children}</section>
  )
  return (
    <main className="main" id="program-page">
      <div className="hero" id="program-hero"><div><h1>Loyalty Program</h1><p>Desain kartu dan atur program loyalitas bisnis.</p></div><UtilityBar /></div>
      <form id="program-form" className="studio" ref={form} onSubmit={save} onInvalidCapture={reveal}>
        <div className="studio-top">
          <div className="studio-tabs" role="tablist" aria-label="Pengaturan program" onKeyDown={moveTab}>
            {tabs.map(([key, label]) => <button key={key} type="button" role="tab" id={`tab-${key}`} aria-controls={`panel-${key}`} aria-selected={tab === key} tabIndex={tab === key ? 0 : -1} onClick={() => setTab(key)}>{label}</button>)}
          </div>
          <label className={draft.status === 'paused' ? 'program-status paused' : 'program-status'} id="program-status">Program
            <select name="status" className="select" value={draft.status} onChange={e => change({ status: e.target.value as Draft['status'] })}><option value="active">Aktif</option><option value="paused">Dijeda</option></select></label>
        </div>
        <div className="studio-editor">
          {panel('design', <>
            <div className="studio-fields">
              <label className="field">Nama bisnis<input name="business" maxLength={28} required pattern=".*\S.*" value={draft.business} onChange={e => change({ business: e.target.value })} /></label>
              <label className="field">Bio singkat<input name="bio" maxLength={48} value={draft.bio} onChange={e => change({ bio: e.target.value })} /></label>
            </div>
            <fieldset><legend>Warna kartu <span className="choice-name" aria-hidden="true">{themes.find(theme => theme.value === draft.theme)?.label}</span></legend>
              <Palette name="theme" value={draft.theme} onChange={theme => change({ theme })} /></fieldset>
            <fieldset><legend>Finishing</legend>
              <div className="choice-grid finish-grid">
                {finishes.map(finish => <label key={finish} className="choice finish-choice"><input type="radio" name="finish" value={finish} checked={draft.finish === finish} onChange={() => change({ finish })} />
                  <span className="choice-body"><span>{finish[0]!.toUpperCase() + finish.slice(1)}</span></span></label>)}
              </div></fieldset>
            <fieldset><legend>Ikon stamp <span className="choice-name" aria-hidden="true">{stampIcons.find(icon => icon.value === draft.icon)?.label}</span></legend>
              <div className="choice-grid stamp-grid">
                {stampIcons.map(({ value, label, art }) => <label key={value} className="choice stamp-choice" title={label}><input type="radio" name="icon" value={value} checked={draft.icon === value} onChange={() => { change({ icon: value }); turnTo('back') }} />
                  <span className="choice-body"><span className="stamp-symbol">{art}</span><span className="choice-label">{label}</span></span></label>)}
              </div></fieldset>
          </>)}
          {panel('rules', <>
            <div className="studio-fields">
              <label className="field">Metode stamp<select name="method" className="select" value={draft.method} onChange={e => change({ method: e.target.value as Draft['method'], spend: draft.spend || saved.spend })}>
                <option value="visit">Per pembelian</option><option value="spend">Berdasarkan nominal</option></select></label>
              <GoalField value={draft.goal} onChange={goal => { change({ goal }); turnTo('back') }} />
            </div>
            {draft.method === 'spend' && <label className="field">Nominal per stamp (Rp)<input type="number" inputMode="numeric" name="spend" min={1000} max={100_000_000} step={1} required value={draft.spend} onChange={e => change({ spend: numeric(e.target.value) })} /></label>}
            <label className="field">Reward<input name="reward" maxLength={48} required pattern=".*\S.*" value={draft.reward} onChange={e => change({ reward: e.target.value })} /></label>
            <p className="level-note rules-scope">{draft.custom_levels ? 'Target dan reward ini berlaku untuk Level 1. Level lainnya diatur di tab Level.' : 'Target dan reward ini berlaku untuk semua level.'}</p>
            <fieldset className="extra-rules"><legend className="choice-label">Aturan tambahan</legend><h3 aria-hidden="true">Aturan tambahan</h3>
              <div className="studio-fields">
                <label className="field">Minimum transaksi (Rp)<input type="number" inputMode="numeric" name="minimum" min={0} max={100_000_000} step={1} value={draft.minimum} onChange={e => change({ minimum: numeric(e.target.value) })} /><small>Isi 0 jika tidak ada minimum.</small></label>
                <label className="field">Masa berlaku reward (hari)<input type="number" inputMode="numeric" name="expiry" min={0} max={365} step={1} value={draft.expiry} onChange={e => change({ expiry: numeric(e.target.value) })} /><small>0 = tidak kedaluwarsa.</small></label>
              </div>
              <label className="field">Ketentuan reward <small>Opsional</small><textarea name="terms" rows={2} maxLength={200} placeholder="Contoh: berlaku untuk kopi reguler." value={draft.terms} onChange={e => change({ terms: e.target.value })} /></label>
            </fieldset>
          </>)}
          {panel('levels', <Levels draft={draft} saved={savedLevels} open={shown.id} onOpen={setOpenLevel} onGoal={() => turnTo('back')}
            onMode={custom => change({ custom_levels: custom, levels: custom ? startLevels(draft) : draft.levels })} onChange={list => change({ levels: list })} />)}
        </div>
        <aside className="studio-preview"><section className="panel preview-panel">
          <div className="studio-heading"><h2>Pratinjau langsung</h2></div>
          <div className="card-stage" id="card-stage" data-tone={shown.theme}>
            <CardFrame size="wide" className="studio-card" turn={turn} card={{
              business: draft.business.trim() || 'Nama bisnis', bio: draft.bio, reward: shown.reward.trim() || 'Reward', goal: shown.goal, theme: shown.theme, finish: draft.finish, icon: draft.icon,
              id: '000000000000', cycle: 1, earned: sample === 'full' ? shown.goal : Number(sample), level: shown.name || 'Tanpa nama', level_no: shown.no,
            }} />
            <div className="choice-grid finish-grid stage-stamps" role="radiogroup" aria-label="Contoh jumlah stamp">
              {[['0', '0 stamp'], ['2', '2 stamp'], ['full', 'Penuh']].map(([value, label]) => <label key={value} className="choice finish-choice">
                <input type="radio" name="previewEarned" value={value} checked={sample === value} onChange={() => { setSample(value!); turnTo('back') }} /><span className="choice-body">{label}</span></label>)}
            </div>
          </div>
          <p className="rule-summary">{ruleSummary(draft, shown, tab === 'levels' || draft.custom_levels)}</p>
          <p className="stage-note">Desain langsung berlaku, aturan mulai di kartu berikutnya.</p>
          <p className="studio-feedback" role="status" hidden={!feedback}>{feedback}</p>
        </section></aside>
        <div className="studio-save" hidden={!changed}><span>Ada perubahan yang belum disimpan</span>
          <button className="btn" type="button" id="program-reset" disabled={busy} onClick={reset}>Batalkan perubahan</button>
          <button className="btn primary" type="submit" id="program-save" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan perubahan'}</button></div>
      </form>
    </main>
  )
}

export function Palette({ name, value, onChange }: { name: string; value: string; onChange: (theme: string) => void }) {
  return (
    <div className="choice-grid palette-grid">
      {themes.map(theme => <label key={theme.value} className="choice palette-choice" title={theme.label}><input type="radio" name={name} value={theme.value} checked={value === theme.value} onChange={() => onChange(theme.value)} />
        <span className="choice-body"><i className="sample" style={{ '--sample': theme.sample } as CSSProperties} /><span className="choice-label">{theme.label}</span></span></label>)}
    </div>
  )
}

export function GoalField({ value, onChange }: { value: number; onChange: (goal: number) => void }) {
  return <label className="field">Target stamp<select className="select" value={value} onChange={e => onChange(Number(e.target.value))}>{goals.map(goal => <option key={goal} value={goal}>{goal} stamp</option>)}</select></label>
}
