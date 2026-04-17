import { STATUS_META, STATUS_OPTIONS } from '../../lib/supabase.js'

export default function Analytics({ jobs }) {
  if (jobs.length === 0) return (
    <div className="flex items-center justify-center h-64 text-gray-700">
      <div className="text-center">
        <p className="text-4xl mb-3">📊</p>
        <p className="font-medium text-gray-500">Add some jobs to see analytics</p>
      </div>
    </div>
  )

  const counts = STATUS_OPTIONS.reduce((acc, s) => ({ ...acc, [s]: jobs.filter(j => j.status === s).length }), {})
  const applied       = counts.applied + counts.interview + counts.offer + counts.rejected
  const responded     = counts.interview + counts.offer + counts.rejected
  const responseRate  = counts.applied > 0 ? Math.round((responded / applied) * 100) : null
  const interviewRate = counts.applied > 0 ? Math.round(((counts.interview + counts.offer) / applied) * 100) : null
  const offerRate     = counts.applied > 0 ? Math.round((counts.offer / applied) * 100) : null

  const byWeek = {}
  jobs.forEach(job => {
    const d = new Date(job.created_at)
    const week = `${d.getFullYear()}-W${getWeekNumber(d)}`
    byWeek[week] = (byWeek[week] || 0) + 1
  })
  const weeks = Object.entries(byWeek).sort(([a], [b]) => a.localeCompare(b)).slice(-8)
  const maxWeekCount = Math.max(...weeks.map(([, v]) => v), 1)

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Tracked',  value: jobs.length,        color: 'text-gray-100' },
          { label: 'Response Rate',  value: responseRate  !== null ? `${responseRate}%`  : 'N/A', color: 'text-blue-400' },
          { label: 'Interview Rate', value: interviewRate !== null ? `${interviewRate}%` : 'N/A', color: 'text-purple-400' },
          { label: 'Offer Rate',     value: offerRate     !== null ? `${offerRate}%`     : 'N/A', color: 'text-emerald-400' },
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-gray-900 border border-gray-700/50 rounded-2xl p-5">
            <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">{label}</p>
            <p className={`text-3xl font-bold ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Status breakdown */}
        <div className="bg-gray-900 border border-gray-700/50 rounded-2xl p-5">
          <h3 className="text-sm font-bold text-gray-300 mb-4">Status Breakdown</h3>
          <div className="space-y-3">
            {STATUS_OPTIONS.map(status => {
              const count = counts[status]
              const pct   = jobs.length > 0 ? (count / jobs.length) * 100 : 0
              const meta  = STATUS_META[status]
              return (
                <div key={status}>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${meta.dot}`} />
                      <span className="text-sm text-gray-400">{meta.label}</span>
                    </div>
                    <span className="text-sm font-semibold text-gray-300">{count}</span>
                  </div>
                  <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full transition-all duration-500 ${meta.dot}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Weekly activity */}
        <div className="bg-gray-900 border border-gray-700/50 rounded-2xl p-5">
          <h3 className="text-sm font-bold text-gray-300 mb-4">Weekly Activity</h3>
          {weeks.length === 0 ? <p className="text-sm text-gray-600">No data yet</p> : (
            <div className="flex items-end gap-2 h-32">
              {weeks.map(([week, count]) => (
                <div key={week} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-xs text-gray-500 font-medium">{count}</span>
                  <div className="w-full bg-indigo-600 rounded-t-md transition-all duration-500"
                    style={{ height: `${(count / maxWeekCount) * 100}%`, minHeight: '4px' }}
                  />
                  <span className="text-[10px] text-gray-700">W{week.split('-W')[1]}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Funnel */}
      <div className="bg-gray-900 border border-gray-700/50 rounded-2xl p-5">
        <h3 className="text-sm font-bold text-gray-300 mb-4">Application Funnel</h3>
        <div className="flex items-center gap-2 flex-wrap">
          {[
            { label: 'Tracked',   count: jobs.length,  color: 'bg-blue-900/50 text-blue-300' },
            { label: 'Applied',   count: applied,      color: 'bg-amber-900/50 text-amber-300' },
            { label: 'Responded', count: responded,    color: 'bg-purple-900/50 text-purple-300' },
            { label: 'Offer',     count: counts.offer, color: 'bg-emerald-900/50 text-emerald-300' },
          ].map(({ label, count, color }, i) => (
            <div key={label} className="flex items-center gap-2">
              <div className={`px-4 py-2 rounded-lg text-sm font-semibold ${color}`}>{count} {label}</div>
              {i < 3 && <span className="text-gray-700 text-lg">→</span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function getWeekNumber(d) {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  const dayNum = date.getUTCDay() || 7
  date.setUTCDate(date.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1))
  return Math.ceil((((date - yearStart) / 86400000) + 1) / 7)
}
