import { Badge } from '@/components/ui/badge'
import { useGetHealthQuery } from './api'

export function ApiStatusBadge() {
  const { data, isLoading, isError } = useGetHealthQuery()

  if (isLoading) {
    return <Badge variant="secondary">API: checking</Badge>
  }
  if (isError || data?.status !== 'ok') {
    return <Badge variant="destructive">API: offline</Badge>
  }
  return <Badge>API: online</Badge>
}
