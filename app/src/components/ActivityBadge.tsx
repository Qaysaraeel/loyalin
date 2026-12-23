import { activityLabel } from '../lib/members'
import type { Activity } from '../lib/types'
import Icon, { type IconName } from './Icon'

const icons: Record<string, IconName> = { stamp: 'stamp', reward: 'gift', new: 'add', fix: 'pencil', edit: 'pencil', remove: 'trash', undo: 'undo', level: 'up', unlock: 'star' }

export default function ActivityBadge({ activity }: { activity: Activity }) {
  const type = activity.was ?? activity.type
  return <span className={`action-chip ${type}${activity.was ? ' void' : ''}`}><Icon name={icons[type]!} size={14} />{activityLabel(activity)}</span>
}
