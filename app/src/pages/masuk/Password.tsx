import { useState } from 'react'
import Icon from '../../components/Icon'

/** A password field with a button to show what was typed. */
export default function Password({ invalid, ...input }: { invalid: boolean; autoComplete: 'current-password' | 'new-password'; minLength?: number }) {
  const [shown, setShown] = useState(false)
  return (
    <div className="field"><label htmlFor="masuk-password">Password</label>
      <div className="masuk-password"><input id="masuk-password" name="password" type={shown ? 'text' : 'password'} required aria-invalid={invalid} {...input} />
        <button type="button" aria-pressed={shown} aria-label="Tampilkan password" title={shown ? 'Sembunyikan password' : 'Tampilkan password'} onClick={() => setShown(!shown)}><Icon name={shown ? 'eyeOff' : 'eye'} size={21} /></button></div></div>
  )
}
