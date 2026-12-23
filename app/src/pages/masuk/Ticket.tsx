import type { ReactNode } from 'react'
import Icon from '../../components/Icon'

/** The login panel as a member ticket: a stub in the card's black, a perforation, and the form. The form tears off when the dashboard opens. */
export default function Ticket({ title, torn, onBack, children }: { title: string; torn: boolean; onBack?: () => void; children: ReactNode }) {
  return (
    <section className={torn ? 'masuk-ticket torn' : 'masuk-ticket'}>
      <header className="masuk-stub">
        {onBack && <button className="masuk-back" type="button" onClick={onBack}><Icon name="left" size={18} />Kembali</button>}
        <h1>{title}</h1>
      </header>
      <div className="masuk-form">{children}</div>
    </section>
  )
}
