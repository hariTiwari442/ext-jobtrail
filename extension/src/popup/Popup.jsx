import { useState, useEffect } from 'react'
import { supabase, STATUS_META, STATUS_OPTIONS } from '../lib/supabase.js'

const EMPTY_FORM = { title: '', company: '', url: '', status: 'wishlist', notes: '' }

const INPUT = `
  w-full px-3.5 py-2.5 rounded-xl text-sm text-gray-100 placeholder-gray-600
  bg-white/5 border border-white/10
  focus:outline-none focus:border-indigo-500/60
  transition-all duration-200
`

const GRADIENT = { background: 'linear-gradient(135deg, #6366f1, #7c3aed)', boxShadow: '0 4px 15px rgba(99,102,241,0.3)' }
const ACCENT_LINE = <div className="h-1 w-full" style={{ background: 'linear-gradient(90deg, #6366f1, #8b5cf6, #6366f1)' }} />

export default function Popup() {
  const [user, setUser]               = useState(null)
  const [loading, setLoading]         = useState(true)
  const [onboarding, setOnboarding]   = useState(false)
  const [jobs, setJobs]               = useState([])
  const [detectedJob, setDetectedJob] = useState(null)
  const [view, setView]               = useState('home')
  const [authForm, setAuthForm]       = useState({ email: '', password: '' })
  const [addForm, setAddForm]         = useState(EMPTY_FORM)
  const [error, setError]             = useState('')
  const [success, setSuccess]         = useState('')
  const [saving, setSaving]           = useState(false)
  const [authLoading, setAuthLoading] = useState(false)

  useEffect(() => { init() }, [])

  async function init() {
    try {
      // Check if user has seen onboarding before
      const seen = await new Promise(r => chrome.storage.local.get('jht_onboarded', d => r(d.jht_onboarded)))

      const { data: { session } } = await supabase.auth.getSession()
      if (session?.user) {
        setUser(session.user)
        await loadJobs(session.user.id)
        await detectCurrentPage()
        setView('home')
      } else if (!seen) {
        // First time — show onboarding instead of login
        setOnboarding(true)
      } else {
        setView('login')
      }
    } finally { setLoading(false) }
  }

  async function detectCurrentPage() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
      if (!tab?.id) return
      const job = await chrome.tabs.sendMessage(tab.id, { type: 'GET_JOB_DETAILS' })
      if (job?.title || job?.company) {
        setDetectedJob(job)
        setAddForm({ title: job.title || '', company: job.company || '', url: job.url || tab.url || '', status: 'wishlist', notes: '' })
      }
    } catch { }
  }

  async function loadJobs(userId) {
    const { data } = await supabase
      .from('jobs').select('id, title, company, status')
      .eq('user_id', userId).order('created_at', { ascending: false }).limit(5)
    setJobs(data || [])
  }

  function clear() { setError(''); setSuccess('') }

  function goToAuth(v = 'login') {
    // Mark as seen so onboarding doesn't show again
    chrome.storage.local.set({ jht_onboarded: true })
    setOnboarding(false)
    setView(v)
  }

  async function handleAuth(e) {
    e.preventDefault(); clear(); setAuthLoading(true)
    try {
      if (view === 'login') {
        const { error } = await supabase.auth.signInWithPassword(authForm)
        if (error) { setError(error.message); return }
        const { data: { session } } = await supabase.auth.getSession()
        setUser(session.user)
        await loadJobs(session.user.id)
        await detectCurrentPage()
        setView('home')
      } else {
        const { error } = await supabase.auth.signUp(authForm)
        if (error) { setError(error.message); return }
        setSuccess('Check your email to confirm your account.')
      }
    } finally { setAuthLoading(false) }
  }

  async function handleSaveJob(e) {
    e.preventDefault(); clear(); setSaving(true)
    try {
      const { error } = await supabase.from('jobs').insert([{
        ...addForm, user_id: user.id,
        applied_at: addForm.status === 'applied' ? new Date().toISOString() : null,
      }])
      if (error) { setError(error.message); return }
      setSuccess('Job saved!')
      setAddForm(EMPTY_FORM)
      await loadJobs(user.id)
      setTimeout(() => { setView('home'); clear() }, 1000)
    } finally { setSaving(false) }
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    setUser(null); setJobs([]); setDetectedJob(null)
    setOnboarding(false); setView('login')
  }

  function openDashboard() {
    chrome.tabs.create({ url: chrome.runtime.getURL('dashboard.html') })
    window.close()
  }

  // ── Loading ────────────────────────────────────────────────────────────────
  if (loading) return (
    <div className="w-[380px] h-48 flex items-center justify-center" style={{ background: '#0d0d14' }}>
      <div className="w-8 h-8 rounded-full border-2 border-indigo-500/30 border-t-indigo-500 animate-spin" />
    </div>
  )

  // ── Onboarding ────────────────────────────────────────────────────────────
  if (onboarding) return (
    <div className="w-[380px]" style={{ background: '#0d0d14' }}>
      {ACCENT_LINE}

      {/* Hero */}
      <div className="px-5 pt-6 pb-4 text-center">
        <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4"
          style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', boxShadow: '0 0 30px rgba(99,102,241,0.4)' }}
        >
          <span className="text-white text-xl font-black">JT</span>
        </div>
        <h1 className="text-xl font-black text-white mb-1">JobTrail</h1>
        <p className="text-sm text-gray-500 leading-relaxed">
          Your job hunt, organized.<br/>Save, track and land your next role.
        </p>
      </div>

      {/* Features */}
      <div className="px-4 pb-4 space-y-2">
        {[
          { icon: '💼', title: 'Save any job in one click',      desc: 'Right-click any job page to save it instantly' },
          { icon: '📊', title: 'Track your application status',  desc: 'Wishlist → Applied → Interview → Offer' },
          { icon: '🗂️', title: 'Kanban & table dashboard',       desc: 'Full dashboard to manage all your applications' },
          { icon: '📈', title: 'Analytics & insights',           desc: 'See your response rate, interview rate and more' },
        ].map(f => (
          <div key={f.title} className="flex items-center gap-3 px-3 py-2.5 rounded-xl"
            style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}
          >
            <span className="text-xl flex-shrink-0">{f.icon}</span>
            <div>
              <p className="text-sm font-semibold text-gray-200 leading-tight">{f.title}</p>
              <p className="text-xs text-gray-600 mt-0.5">{f.desc}</p>
            </div>
          </div>
        ))}
      </div>

      {/* CTAs */}
      <div className="px-4 pb-5 space-y-2">
        <button onClick={() => goToAuth('signup')}
          className="w-full py-3 rounded-xl text-sm font-bold text-white"
          style={GRADIENT}
        >Get Started — It's Free</button>
        <button onClick={() => goToAuth('login')}
          className="w-full py-2.5 rounded-xl text-sm font-semibold transition-colors"
          style={{ background: 'rgba(255,255,255,0.04)', color: '#6b7280', border: '1px solid rgba(255,255,255,0.08)' }}
        >Already have an account? Sign In</button>
      </div>
    </div>
  )

  // ── Auth ──────────────────────────────────────────────────────────────────
  if (view === 'login' || view === 'signup') return (
    <div className="w-[380px]" style={{ background: '#0d0d14' }}>
      {ACCENT_LINE}
      <div className="p-5">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', boxShadow: '0 0 20px rgba(99,102,241,0.4)' }}
          >
            <span className="text-white text-sm font-black">JT</span>
          </div>
          <div>
            <p className="font-bold text-white text-base leading-tight">JobTrail</p>
            <p className="text-xs text-gray-500">Track your job hunt</p>
          </div>
        </div>

        <div className="flex gap-1 mb-5 p-1 rounded-xl" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
          {['login', 'signup'].map(v => (
            <button key={v} onClick={() => { setView(v); clear() }}
              className="flex-1 py-2 text-sm font-semibold rounded-lg transition-all duration-200"
              style={view === v ? GRADIENT : { color: '#6b7280' }}
            >{v === 'login' ? 'Sign In' : 'Sign Up'}</button>
          ))}
        </div>

        <form onSubmit={handleAuth} className="space-y-3">
          <input type="email" placeholder="Email address" required autoFocus
            value={authForm.email} onChange={e => setAuthForm(p => ({ ...p, email: e.target.value }))}
            className={INPUT}
          />
          <input type="password" placeholder="Password" required
            value={authForm.password} onChange={e => setAuthForm(p => ({ ...p, password: e.target.value }))}
            className={INPUT}
          />
          {error   && <p className="text-red-400 text-xs px-1">{error}</p>}
          {success && <p className="text-emerald-400 text-xs px-1">{success}</p>}
          <button type="submit" disabled={authLoading}
            className="w-full py-2.5 rounded-xl text-sm font-bold text-white transition-all duration-200 disabled:opacity-50"
            style={GRADIENT}
          >
            {authLoading ? 'Please wait…' : view === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <button onClick={() => setOnboarding(true)}
          className="w-full mt-3 text-xs text-gray-700 hover:text-gray-500 transition-colors text-center"
        >← Back</button>

        <div className="mt-4 flex items-center gap-2 px-3 py-2.5 rounded-xl"
          style={{ background: 'rgba(99,102,241,0.07)', border: '1px solid rgba(99,102,241,0.15)' }}
        >
          <span className="text-base flex-shrink-0">🖱️</span>
          <p className="text-xs text-indigo-400 leading-snug">
            <span className="font-semibold">Tip:</span> On any job page, right-click → <span className="font-semibold">Save to JobTrail</span> to instantly save it.
          </p>
        </div>
      </div>
    </div>
  )

  // ── Add Job ───────────────────────────────────────────────────────────────
  if (view === 'add') return (
    <div className="w-[380px]" style={{ background: '#0d0d14' }}>
      {ACCENT_LINE}
      <div className="flex items-center gap-3 px-4 py-3.5" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <button onClick={() => { setView('home'); clear() }}
          className="text-gray-500 hover:text-gray-200 transition-colors text-lg w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white/5"
        >←</button>
        <h2 className="font-bold text-white">Save Job</h2>
      </div>
      <form onSubmit={handleSaveJob} className="p-4 space-y-3">
        {[
          { placeholder: 'Job Title *', field: 'title',   type: 'text', required: true },
          { placeholder: 'Company',     field: 'company', type: 'text', required: false },
          { placeholder: 'Job URL',     field: 'url',     type: 'url',  required: false },
        ].map(({ placeholder, field, type, required }) => (
          <input key={field} type={type} placeholder={placeholder} required={required}
            value={addForm[field]} onChange={e => setAddForm(p => ({ ...p, [field]: e.target.value }))}
            className={INPUT}
          />
        ))}
        <select value={addForm.status} onChange={e => setAddForm(p => ({ ...p, status: e.target.value }))}
          className={INPUT + ' cursor-pointer'} style={{ background: 'rgba(255,255,255,0.05)' }}
        >
          {STATUS_OPTIONS.map(s => <option key={s} value={s} style={{ background: '#1a1a2e' }}>{STATUS_META[s].label}</option>)}
        </select>
        <textarea placeholder="Notes (optional)" rows={3} value={addForm.notes}
          onChange={e => setAddForm(p => ({ ...p, notes: e.target.value }))}
          className={INPUT + ' resize-none'}
        />
        {error   && <p className="text-red-400 text-xs px-1">{error}</p>}
        {success && <p className="text-emerald-400 text-xs px-1">{success}</p>}
        <button type="submit" disabled={saving}
          className="w-full py-2.5 rounded-xl text-sm font-bold text-white transition-all disabled:opacity-50"
          style={GRADIENT}
        >{saving ? 'Saving…' : 'Save Job'}</button>
      </form>
    </div>
  )

  // ── Home ──────────────────────────────────────────────────────────────────
  return (
    <div className="w-[380px]" style={{ background: '#0d0d14' }}>
      {ACCENT_LINE}
      <div className="flex items-center justify-between px-4 py-3.5" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', boxShadow: '0 0 12px rgba(99,102,241,0.35)' }}
          >
            <span className="text-white text-xs font-black">JT</span>
          </div>
          <span className="font-bold text-white text-sm">JobTrail</span>
        </div>
        <button onClick={openDashboard}
          className="text-xs font-semibold px-3 py-1.5 rounded-lg transition-all duration-200 hover:scale-105"
          style={{ background: 'rgba(99,102,241,0.15)', color: '#a5b4fc', border: '1px solid rgba(99,102,241,0.25)' }}
        >Dashboard →</button>
      </div>

      {detectedJob?.title && (
        <div className="mx-4 mt-4 p-3.5 rounded-2xl" style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)' }}>
          <span className="text-xs font-bold" style={{ color: '#818cf8' }}>✦ Job detected</span>
          <p className="text-sm font-bold text-white truncate mt-1">{detectedJob.title}</p>
          {detectedJob.company && <p className="text-xs text-gray-500 mt-0.5 mb-2.5">{detectedJob.company}</p>}
          <button onClick={() => setView('add')}
            className="w-full py-2 rounded-xl text-xs font-bold text-white"
            style={GRADIENT}
          >Save This Job</button>
        </div>
      )}

      <div className="px-4 pt-3">
        <button onClick={() => { setAddForm(EMPTY_FORM); setView('add') }}
          className="w-full py-2.5 rounded-xl text-sm font-bold transition-all duration-200"
          style={detectedJob?.title
            ? { background: 'rgba(255,255,255,0.04)', color: '#6b7280', border: '1px solid rgba(255,255,255,0.08)' }
            : GRADIENT
          }
        >+ Add Job Manually</button>
      </div>

      <div className="px-4 pt-4 pb-3">
        <div className="flex items-center justify-between mb-3">
          <p className="text-[11px] font-bold text-gray-600 uppercase tracking-widest">Recent</p>
          <span className="text-[11px] px-2 py-0.5 rounded-full"
            style={{ background: 'rgba(255,255,255,0.05)', color: '#4b5563' }}
          >{jobs.length} jobs</span>
        </div>
        {jobs.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-2xl mb-2">🎯</p>
            <p className="text-sm text-gray-600">No jobs saved yet</p>
          </div>
        ) : (
          <div className="space-y-1.5">
            {jobs.map(job => <JobRow key={job.id} job={job} />)}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between px-4 py-3" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
        <span className="text-xs text-gray-700 truncate max-w-[220px]">{user?.email}</span>
        <button onClick={handleLogout} className="text-xs text-gray-700 hover:text-red-400 transition-colors">Sign out</button>
      </div>
    </div>
  )
}

function JobRow({ job }) {
  const meta = STATUS_META[job.status] || STATUS_META.wishlist
  const bgColors   = { wishlist: 'rgba(96,165,250,0.1)',  applied: 'rgba(251,191,36,0.1)', interview: 'rgba(167,139,250,0.1)', offer: 'rgba(52,211,153,0.1)',  rejected: 'rgba(248,113,113,0.1)' }
  const textColors = { wishlist: '#93c5fd',               applied: '#fcd34d',              interview: '#c4b5fd',               offer: '#6ee7b7',               rejected: '#fca5a5' }

  return (
    <div className="flex items-center justify-between px-3 py-2.5 rounded-xl"
      style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)', cursor: 'default' }}
      onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.06)'}
      onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.03)'}
    >
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-gray-200 truncate">{job.title}</p>
        <p className="text-xs text-gray-600 truncate mt-0.5">{job.company}</p>
      </div>
      <span className="text-[11px] font-bold px-2.5 py-1 rounded-full ml-2 flex-shrink-0"
        style={{ background: bgColors[job.status], color: textColors[job.status] }}
      >{meta.label}</span>
    </div>
  )
}
