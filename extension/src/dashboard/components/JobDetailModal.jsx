import { useState } from 'react'
import { supabase, STATUS_META, STATUS_OPTIONS } from '../../lib/supabase.js'
import StatusBadge from './StatusBadge.jsx'

const INPUT = 'w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500'

export default function JobDetailModal({ job, onClose, onUpdated, onDeleted }) {
  const [editing, setEditing]   = useState(false)
  const [form, setForm]         = useState({ ...job })
  const [saving, setSaving]     = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError]       = useState('')

  const set = (f) => (e) => setForm(p => ({ ...p, [f]: e.target.value }))

  async function handleSave() {
    setSaving(true); setError('')
    const { error } = await supabase.from('jobs').update({
      title: form.title, company: form.company, url: form.url,
      status: form.status, notes: form.notes, salary_range: form.salary_range,
      location: form.location, job_type: form.job_type,
      updated_at: new Date().toISOString(),
      applied_at: form.status === 'applied' && !job.applied_at ? new Date().toISOString() : job.applied_at,
    }).eq('id', job.id)
    setSaving(false)
    if (error) { setError(error.message); return }
    setEditing(false); onUpdated()
  }

  async function handleDelete() {
    if (!confirm('Delete this job?')) return
    setDeleting(true)
    await supabase.from('jobs').delete().eq('id', job.id)
    onDeleted(); onClose()
  }

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-gray-900 border border-gray-700/50 rounded-2xl w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-start justify-between px-6 py-4 border-b border-gray-800">
          <div className="flex-1 min-w-0 pr-4">
            {editing
              ? <input value={form.title} onChange={set('title')} className="w-full text-xl font-bold text-gray-100 bg-transparent border-b border-indigo-500 focus:outline-none pb-1" />
              : <h2 className="text-xl font-bold text-gray-100 truncate">{job.title}</h2>
            }
            <div className="flex items-center gap-2 mt-1">
              {editing
                ? <input value={form.company} onChange={set('company')} className="text-sm text-gray-400 bg-transparent border-b border-gray-700 focus:outline-none" />
                : <p className="text-sm text-gray-400">{job.company}</p>
              }
              {!editing && <StatusBadge status={job.status} />}
            </div>
          </div>
          <button onClick={onClose} className="text-gray-600 hover:text-gray-300 text-xl flex-shrink-0">×</button>
        </div>

        <div className="px-6 py-4 space-y-4">
          {editing && (
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1 block">Status</label>
                <select value={form.status} onChange={set('status')} className={INPUT + ' cursor-pointer'}>
                  {STATUS_OPTIONS.map(s => <option key={s} value={s}>{STATUS_META[s].label}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1 block">Work Type</label>
                <select value={form.job_type || 'onsite'} onChange={set('job_type')} className={INPUT + ' cursor-pointer'}>
                  <option value="onsite">On-site</option>
                  <option value="remote">Remote</option>
                  <option value="hybrid">Hybrid</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1 block">Salary</label>
                <input value={form.salary_range || ''} onChange={set('salary_range')} placeholder="e.g. 12-18 LPA" className={INPUT} />
              </div>
            </div>
          )}

          {!editing && (
            <div className="flex flex-wrap gap-2">
              {job.job_type    && <span className="text-xs bg-gray-800 text-gray-400 px-2 py-1 rounded-full capitalize">{job.job_type}</span>}
              {job.location    && <span className="text-xs bg-gray-800 text-gray-400 px-2 py-1 rounded-full">📍 {job.location}</span>}
              {job.salary_range&& <span className="text-xs bg-gray-800 text-gray-400 px-2 py-1 rounded-full">💰 {job.salary_range}</span>}
              {job.applied_at  && <span className="text-xs bg-gray-800 text-gray-400 px-2 py-1 rounded-full">Applied {new Date(job.applied_at).toLocaleDateString()}</span>}
            </div>
          )}

          {(job.url || editing) && (
            <div>
              <label className="text-xs font-semibold text-gray-500 mb-1 block">Job URL</label>
              {editing
                ? <input type="url" value={form.url || ''} onChange={set('url')} className={INPUT} />
                : <a href={job.url} target="_blank" rel="noreferrer" className="text-sm text-indigo-400 hover:underline truncate block">{job.url}</a>
              }
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-gray-500 mb-1 block">Notes</label>
            {editing
              ? <textarea value={form.notes || ''} onChange={set('notes')} rows={5} className={INPUT + ' resize-none'} />
              : <p className="text-sm text-gray-300 whitespace-pre-wrap min-h-[40px]">
                  {job.notes || <span className="text-gray-700 italic">No notes added</span>}
                </p>
            }
          </div>

          {error && <p className="text-red-400 text-xs">{error}</p>}
          <p className="text-xs text-gray-700">Added {new Date(job.created_at).toLocaleDateString()}</p>
        </div>

        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-800">
          <button onClick={handleDelete} disabled={deleting} className="text-sm text-gray-600 hover:text-red-400 transition-colors disabled:opacity-50">
            {deleting ? 'Deleting…' : 'Delete Job'}
          </button>
          <div className="flex gap-2">
            {editing ? (
              <>
                <button onClick={() => { setEditing(false); setForm({ ...job }) }}
                  className="px-4 py-2 border border-gray-700 rounded-lg text-sm text-gray-400 hover:bg-gray-800 transition-colors"
                >Cancel</button>
                <button onClick={handleSave} disabled={saving}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-500 disabled:opacity-50 transition-colors"
                >{saving ? 'Saving…' : 'Save Changes'}</button>
              </>
            ) : (
              <>
                {job.url && <a href={job.url} target="_blank" rel="noreferrer" className="px-4 py-2 border border-gray-700 rounded-lg text-sm text-gray-400 hover:bg-gray-800 transition-colors">View Job</a>}
                <button onClick={() => setEditing(true)} className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-500 transition-colors">Edit</button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
