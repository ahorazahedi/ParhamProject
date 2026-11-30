import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { ApiStatusBadge } from '@/features/health/ApiStatusBadge'

export function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-muted/40">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-6">
            <h1 className="text-xl font-semibold">Company Dashboard</h1>
            <nav>
              <Link to="/contacts" className="text-sm font-medium hover:underline">
                Contacts
              </Link>
            </nav>
          </div>
          <ApiStatusBadge />
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-6 py-6">{children}</main>
    </div>
  )
}
