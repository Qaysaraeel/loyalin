import { isDemo, type Shop } from '../../lib/admin'
import { initial } from '../../lib/format'

/** Tells fictional businesses and the demo apart from the ones people signed up. */
export function Tag({ shop }: { shop: Shop }) {
  return shop.sample || isDemo(shop) ? <span className="admin-tag">{shop.sample ? 'Contoh' : 'Demo'}</span> : null
}
export function Status({ shop }: { shop: Shop }) {
  return <span className={shop.status === 'active' ? 'staff-status active' : 'staff-status pending'}>{shop.status === 'active' ? 'Aktif' : 'Ditangguhkan'}</span>
}
export function ShopCell({ shop, note }: { shop: Shop; note?: string }) {
  return <div className="member-cell"><span className="member-avatar">{initial(shop.name)}</span><div><span className="member-name">{shop.name} <Tag shop={shop} /></span>{note && <span className="member-phone">{note}</span>}</div></div>
}
