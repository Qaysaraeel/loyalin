import { Navigate, Outlet, useLocation } from 'react-router'
import Frame, { type MenuItem } from '../../components/Frame'
import type { IconName } from '../../components/Icon'
import { canOpen } from '../../lib/access'
import { DashboardProvider, useDashboard } from '../../lib/dashboard'
import { useSession } from '../../lib/session'

export default function Dashboard() {
  const session = useSession()
  if (session === undefined) return null
  if (!session) return <Navigate to="/masuk" replace />
  return <DashboardProvider><Layout /></DashboardProvider>
}

function Layout() {
  const page = useLocation().pathname.split('/')[2] ?? '', { operator } = useDashboard()
  if (page && !canOpen(operator, page)) return <Navigate to="/dashboard/overview" replace />
  const items = (...list: [IconName, string][]): MenuItem[] => list.filter(([name]) => canOpen(operator, name)).map(([name, label]) => ({ to: `/dashboard/${name}`, label, icon: name }))
  return (
    <Frame label="Menu bisnis" settings={items(['settings', 'Settings'])[0]} groups={[
      { items: items(['overview', 'Overview']) },
      { heading: 'Operasional', items: items(['members', 'Members'], ['program', 'Loyalty Program']) },
      { heading: 'Insights', items: items(['activity', 'Activity'], ['analytics', 'Analytics'], ['campaigns', 'Campaigns']) },
    ]}><Outlet /></Frame>
  )
}
