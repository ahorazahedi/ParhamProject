import { Outlet } from 'react-router'
import { DashboardLayout } from '@/components/layout/DashboardLayout'

/** Layout shell for all routes (see router.tsx). */
export function App() {
  return (
    <DashboardLayout>
      <Outlet />
    </DashboardLayout>
  )
}
