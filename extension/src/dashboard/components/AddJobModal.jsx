import { useState } from 'react'
import { supabase, STATUS_META, STATUS_OPTIONS } from '../../lib/supabase.js'

const EMPTY = { title: '', company: '', url: '', status: 'wishlist', notes: '', salary_range: '', location: '', job_type: 'onsite' }
const INPUT = 'w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500'

export default function AddJobModal({ userId, onClose, onSaved, prefill = null }) {
  const [form, setForm]   = useState(prefill ? { ...EMPTY, ...prefill } : EMPTY)
  const [saving, setSaving] = useState(false)
  const [error, setError]   = useState('')

  const set = (f) => (e) => setForm(p => ({ ...p, [f]: e.target.value }))

  async function handleSubmit(e) {
    e.preventDefault(); setSaving(true); setError('')
    try {
      const { error } = await supabase.from('jobs').insert([{
        ...form, user_id: userId,
        applied_at: form.status === 'applied' ? new Date().toISOString() : null,
      }])
      if (error) { setError(error.message); return }
      onSaved(); onClose()
    } finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-gray-900 border border-gray-700/50 rounded-2xl w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800">
          <h2 className="text-lg font-bold text-gray-100">Add Job</h2>
          <button onClick={onClose} className="text-gray-600 hover:text-gray-300 text-xl">×</button>
        </div>
        <form onSubmit={handleSubmit} className="px-6 py-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="text-xs font-semibold text-gray-500 mb-1 block">Job Title *</label>
              <input type="text" required autoFocus value={form.title} onChange={set('title')} className={INPUT} />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 mb-1 block">Company *</label>
              <input type="text" required value={form.company} onChange={set('company')} className={INPUT} />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 mb-1 block">Status</label>
              <select value={form.status} onChange={set('status')} className={INPUT + ' cursor-pointer'}>
                {STATUS_OPTIONS.map(s => <option key={s} value={s}>{STATUS_META[s].label}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <label className="text-xs font-semibold text-gray-500 mb-1 block">Job URL</label>
              <input type="url" value={form.url} onChange={set('url')} className={INPUT} />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 mb-1 block">Location</label>
              <input type="text" value={form.location} onChange={set('location')} placeholder="e.g. Bangalore" className={INPUT} />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 mb-1 block">Salary Range</label>
              <input type="text" value={form.salary_range} onChange={set('salary_range')} placeholder="e.g. 12-18 LPA" className={INPUT} />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 mb-1 block">Work Type</label>
              <select value={form.job_type} onChange={set('job_type')} className={INPUT + ' cursor-pointer'}>
                <option value="onsite">On-site</option>
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="text-xs font-semibold text-gray-500 mb-1 block">Notes</label>
              <textarea value={form.notes} onChange={set('notes')} rows={3} className={INPUT + ' resize-none'} />
            </div>
          </div>
          {error && <p className="text-red-400 text-xs">{error}</p>}
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose}
              className="flex-1 py-2 border border-gray-700 rounded-lg text-sm text-gray-400 hover:bg-gray-800 transition-colors"
            >Cancel</button>
            <button type="submit" disabled={saving}
              className="flex-1 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-500 disabled:opacity-50 transition-colors"
            >{saving ? 'Saving…' : 'Save Job'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}
