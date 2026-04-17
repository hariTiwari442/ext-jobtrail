import { STATUS_META } from '../../lib/supabase.js'

export default function StatusBadge({ status, size = 'sm' }) {
  const meta = STATUS_META[status] || STATUS_META.wishlist
  const sizeClass = size === 'lg' ? 'px-3 py-1 text-sm' : 'px-2 py-0.5 text-xs'
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full font-medium ${sizeClass} ${meta.color}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  )
}
