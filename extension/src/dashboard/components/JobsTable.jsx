import { useState } from 'react'
import StatusBadge from './StatusBadge.jsx'
import JobDetailModal from './JobDetailModal.jsx'
import { STATUS_OPTIONS, STATUS_META } from '../../lib/supabase.js'

const INPUT = 'px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500'

export default function JobsTable({ jobs, onRefresh }) {
  const [selectedJob, setSelectedJob] = useState(null)
  const [filter, setFilter]   = useState('all')
  const [search, setSearch]   = useState('')
  const [sortBy, setSortBy]   = useState('created_at')

  const filtered = jobs
    .filter(j => filter === 'all' || j.status === filter)
    .filter(j => !search || j.title.toLowerCase().includes(search.toLowerCase()) || j.company.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      if (sortBy === 'created_at') return new Date(b.created_at) - new Date(a.created_at)
      if (sortBy === 'company')    return a.company.localeCompare(b.company)
      if (sortBy === 'title')      return a.title.localeCompare(b.title)
      return 0
    })

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <input type="text" placeholder="Search jobs or companies…" value={search} onChange={e => setSearch(e.target.value)}
          className={INPUT + ' w-64'}
        />
        <div className="flex gap-1.5 flex-wrap">
          <button onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filter === 'all' ? 'bg-gray-100 text-gray-900' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
          >All ({jobs.length})</button>
          {STATUS_OPTIONS.map(s => (
            <button key={s} onClick={() => setFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filter === s ? `${STATUS_META[s].color}` : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
            >{STATUS_META[s].label} ({jobs.filter(j => j.status === s).length})</button>
          ))}
        </div>
        <select value={sortBy} onChange={e => setSortBy(e.target.value)} className={INPUT + ' ml-auto cursor-pointer'}>
          <option value="created_at">Newest First</option>
          <option value="company">Company A–Z</option>
          <option value="title">Title A–Z</option>
        </select>
      </div>

      <div className="flex-1 overflow-y-auto">
        {filtered.length === 0 ? (
          <div className="text-center py-16 text-gray-600">
            <p className="text-lg mb-1">No jobs found</p>
            <p className="text-sm">{search ? 'Try a different search' : 'Start adding jobs!'}</p>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-800">
                {['Job Title', 'Company', 'Status', 'Location', 'Added'].map(h => (
                  <th key={h} className="text-left text-xs font-semibold text-gray-600 uppercase tracking-wide pb-3 pr-4">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(job => (
                <tr key={job.id} onClick={() => setSelectedJob(job)}
                  className="border-b border-gray-800/50 hover:bg-gray-800/50 cursor-pointer transition-colors"
                >
                  <td className="py-3 pr-4">
                    <p className="text-sm font-semibold text-gray-200">{job.title}</p>
                    {job.salary_range && <p className="text-xs text-gray-600">{job.salary_range}</p>}
                  </td>
                  <td className="py-3 pr-4 text-sm text-gray-400">{job.company}</td>
                  <td className="py-3 pr-4"><StatusBadge status={job.status} /></td>
                  <td className="py-3 pr-4 text-sm text-gray-600">
                    {job.location || '—'}
                    {job.job_type && <span className="ml-1 text-xs text-gray-700 capitalize">({job.job_type})</span>}
                  </td>
                  <td className="py-3 text-xs text-gray-600">{new Date(job.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {selectedJob && (
        <JobDetailModal job={selectedJob} onClose={() => setSelectedJob(null)}
          onUpdated={() => { setSelectedJob(null); onRefresh() }}
          onDeleted={() => { setSelectedJob(null); onRefresh() }}
        />
      )}
    </div>
  )
}
