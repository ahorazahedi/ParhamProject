import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export function DashboardPage() {
  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      <Card>
        <CardHeader>
          <CardTitle>Welcome</CardTitle>
          <CardDescription>Dashboard widgets go here.</CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Add a feature in <code>src/features/</code> and place its widget on this page.
        </CardContent>
      </Card>
    </div>
  )
}
