import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <div className="space-y-2">
      <h2 className="text-lg font-semibold">Page not found</h2>
      <Link to="/contacts" className="text-sm underline">
        Go to contacts
      </Link>
    </div>
  )
}
