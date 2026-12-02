import { cn } from '../../lib/cn'

export function Table({ className, children }) {
  return (
    <div className="overflow-x-auto">
      <table className={cn('w-full border-collapse text-sm', className)}>{children}</table>
    </div>
  )
}

export function Thead({ children }) {
  return <thead className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-400">{children}</thead>
}

export function Th({ className, children }) {
  return <th className={cn('px-4 py-3 font-medium', className)}>{children}</th>
}

export function Tbody({ children }) {
  return <tbody className="divide-y divide-gray-100">{children}</tbody>
}

export function Tr({ className, children, ...props }) {
  return (
    <tr className={cn('hover:bg-gray-50/80', className)} {...props}>
      {children}
    </tr>
  )
}

export function Td({ className, children, ...props }) {
  return (
    <td className={cn('px-4 py-3 text-gray-700', className)} {...props}>
      {children}
    </td>
  )
}
