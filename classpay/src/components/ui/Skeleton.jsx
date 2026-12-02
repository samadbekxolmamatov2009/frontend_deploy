import { cn } from '../../lib/cn'

export function Skeleton({ className }) {
  return <div className={cn('animate-pulse rounded-lg bg-gray-100', className)} />
}

export function SkeletonRows({ rows = 5, cols = 4 }) {
  return (
    <div className="divide-y divide-gray-100">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex items-center gap-4 px-4 py-3">
          {Array.from({ length: cols }).map((__, c) => (
            <Skeleton key={c} className="h-4 flex-1" />
          ))}
        </div>
      ))}
    </div>
  )
}

export function SkeletonCard({ className }) {
  return (
    <div className={cn('rounded-2xl border border-gray-200 bg-white p-5', className)}>
      <Skeleton className="mb-3 h-3 w-24" />
      <Skeleton className="h-7 w-32" />
    </div>
  )
}
