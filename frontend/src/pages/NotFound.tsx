import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { EmptyState } from '@/components/ui/EmptyState'
import { Button } from '@/components/ui/Button'

export default function NotFound() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background-light p-6 dark:bg-background-dark">
      <EmptyState
        icon={<Compass className="h-7 w-7" />}
        title="Page not found"
        description="The wheel didn't land on anything here. Let's get you back to the game."
        action={
          <Link to="/dashboard">
            <Button>Back to dashboard</Button>
          </Link>
        }
      />
    </div>
  )
}
