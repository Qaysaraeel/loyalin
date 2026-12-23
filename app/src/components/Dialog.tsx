import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'

type DialogProps = { title: string; onClose: () => void; children: ReactNode; drawer?: boolean; id?: string; className?: string; bare?: boolean }

/** A native modal dialog that is open for as long as it is rendered. `bare` leaves out the title bar. */
export function Dialog({ title, onClose, children, drawer, id, className, bare }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null), titleId = useId()
  useEffect(() => { if (!ref.current!.open) ref.current!.showModal() }, [])
  const Head = drawer ? 'header' : 'div'
  return (
    <dialog ref={ref} id={id} className={drawer ? 'member-drawer' : className} aria-labelledby={bare ? undefined : titleId} aria-label={bare ? title : undefined}
      onClose={event => { if (event.target === event.currentTarget) onClose() /* not for a dialog opened inside this one */ }}>
      {!bare && <Head className={drawer ? 'drawer-top' : 'modal-head'}>
        <h2 id={titleId}>{title}</h2>
        <button type="button" className="close" aria-label="Tutup" onClick={() => ref.current!.close()}>×</button>
      </Head>}
      {children}
    </dialog>
  )
}

type FormDialogProps = Omit<DialogProps, 'drawer'> & { submit: string; cancel?: string; danger?: boolean; onSubmit: (form: FormData) => Promise<void> }

/** Runs onSubmit once at a time and keeps its error to show. */
export function useSubmit(onSubmit: (form: FormData) => Promise<void>) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      await onSubmit(form)
    } catch (reason) {
      setError((reason as Error).message)
    }
    setBusy(false)
  }
  return { busy, error, save }
}

/** Closes itself only after onSubmit succeeds; otherwise it shows the error and keeps what was typed. */
export function FormDialog({ submit, cancel = 'Batal', danger, onSubmit, onClose, children, ...dialog }: FormDialogProps) {
  const { busy, error, save } = useSubmit(async form => { await onSubmit(form); onClose() })
  return (
    <Dialog {...dialog} onClose={onClose}>
      <form onSubmit={save}>
        {children}
        <p className="form-error" role="alert" hidden={!error}>{error}</p>
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>{cancel}</button>
          <button type="submit" className={danger ? 'btn danger-btn' : 'btn primary'} disabled={busy}>{busy ? 'Menyimpan…' : submit}</button>
        </div>
      </form>
    </Dialog>
  )
}
