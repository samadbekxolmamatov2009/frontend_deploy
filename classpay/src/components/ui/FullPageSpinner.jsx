import { Loader2 } from 'lucide-react'

export function FullPageSpinner() {
  return (
    <div className="flex h-screen w-full items-center justify-center bg-gray-50">
      <Loader2 className="h-6 w-6 animate-spin text-accent-500" />
    </div>
  )
}
