import { number } from '../lib/format'
import Icon from './Icon'

export default function Pagination({ page, pages, onChange }: { page: number; pages: number; onChange: (page: number) => void }) {
  if (pages <= 1) return null
  return (
    <div className="log-pagination">
      <button className="pagination-button" type="button" aria-label="Halaman sebelumnya" title="Halaman sebelumnya" disabled={page <= 1} onClick={() => onChange(page - 1)}><Icon name="left" size={17} /></button>
      <span>{number(page)} / {number(pages)}</span>
      <button className="pagination-button" type="button" aria-label="Halaman berikutnya" title="Halaman berikutnya" disabled={page >= pages} onClick={() => onChange(page + 1)}><Icon name="right" size={17} /></button>
    </div>
  )
}
