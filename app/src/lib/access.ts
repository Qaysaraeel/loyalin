import type { Staff } from './types'

const cashierPages = ['overview', 'members', 'activity']
/** Menus a cashier gets. This only shapes the screen: the database checks the operator again for every change. */
export const canOpen = (operator: Staff, page: string) => operator.role === 'owner' || cashierPages.includes(page)
