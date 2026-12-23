import { useRef } from 'react'
import { flushSync } from 'react-dom'
import { themeGradients } from '../../components/CardFrame'
import { draftLevels, newLevel, type Draft } from '../../lib/program'
import type { CustomLevel, Level } from '../../lib/types'
import { themes } from './choices'
import { GoalField, Palette } from './Program'

type Props = {
  draft: Draft; saved: Level[]; open: number
  onOpen: (id: number) => void; onMode: (custom: boolean) => void; onChange: (levels: CustomLevel[]) => void; onGoal: () => void
}

export default function Levels({ draft, saved, open, onOpen, onMode, onChange, onGoal }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const custom = draft.custom_levels, levels = draftLevels(draft)
  const edit = (id: number, next: Partial<CustomLevel>) => onChange(draft.levels!.map(level => level.id === id ? { ...level, ...next } : level))
  /** Adding or deleting a level moves the focus to the level that is open afterwards. */
  function replace(list: CustomLevel[], id: number) {
    flushSync(() => { onChange(list); onOpen(id) })
    box.current!.querySelector<HTMLElement>(`[data-id="${id}"] .level-head`)!.focus()
  }
  function add() {
    const level = newLevel(draft, saved, themes.map(theme => theme.value))
    replace([...draft.levels!, level], level.id)
  }

  return (
    <>
      <fieldset><legend>Pengaturan level</legend>
        <div className="choice-grid finish-grid level-mode">
          {[false, true].map(mode => <label key={String(mode)} className="choice finish-choice"><input type="radio" name="customLevels" value={String(mode)} checked={custom === mode} onChange={() => onMode(mode)} />
            <span className="choice-body"><span>{mode ? 'Atur sendiri' : 'Default'}</span></span></label>)}
        </div>
        <p className="level-note">{custom ? 'Atur nama, target, reward, dan warna tiap level.' : 'Lima level dibuat otomatis. Target dan reward-nya sama, mengikuti tab Stamp & Reward.'} Setiap kartu selesai, pelanggan naik satu level.</p>
      </fieldset>
      <fieldset id="level-editor"><legend className="choice-label">Daftar level</legend>
        <div id="level-list" ref={box}>
          {levels.map((level, i) => {
            const on = level.id === open, body = `level-body-${level.id}`
            const name = <label className="field">Nama level<input maxLength={14} required pattern=".*\S.*" value={level.name} onChange={e => edit(level.id, { name: e.target.value })} /></label>
            return (
              <div key={level.id} className="level-item" data-id={level.id}>
                <button type="button" className="level-head" onClick={() => onOpen(level.id)} {...custom ? { 'aria-controls': body, 'aria-expanded': on } : { 'aria-pressed': on }}>
                  <i className="level-swatch" style={{ background: themeGradients[level.theme] }} />
                  <span className="level-text"><strong>{level.name.trim() || 'Tanpa nama'}</strong><small>{level.goal} stamp · {level.reward.trim() || 'Reward belum diisi'}</small></span>
                  <em>Level {level.no}</em>
                </button>
                {custom && <div className="level-body" id={body} hidden={!on}>
                  {i === 0 ? <>{name}<p className="level-note">Target dan reward mengikuti tab Stamp & Reward, warnanya mengikuti tab Desain.</p></> : <>
                    <div className="studio-fields">{name}<GoalField value={level.goal} onChange={goal => { edit(level.id, { goal }); onGoal() }} /></div>
                    <label className="field">Reward<input maxLength={48} required pattern=".*\S.*" value={level.reward} onChange={e => edit(level.id, { reward: e.target.value })} /></label>
                    <fieldset><legend>Warna kartu</legend><Palette name={`level-theme-${level.id}`} value={level.theme} onChange={theme => edit(level.id, { theme })} /></fieldset>
                    {levels.length > 2 && <button type="button" className="btn level-drop" onClick={() => replace(draft.levels!.filter(l => l.id !== level.id), levels[i - 1]!.id)}>Hapus level</button>}
                  </>}
                </div>}
              </div>
            )
          })}
        </div>
        {custom && levels.length < 5 && <button type="button" className="btn" id="level-add" onClick={add}>Tambah level</button>}
      </fieldset>
    </>
  )
}
