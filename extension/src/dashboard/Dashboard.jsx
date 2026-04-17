import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase.js'
import JobsTable   from './components/JobsTable.jsx'
import KanbanBoard from './components/KanbanBoard.jsx'
import Analytics   from './components/Analytics.jsx'
import AITools     from './components/AITools.jsx'
import AddJobModal from './components/AddJobModal.jsx'

const NAV = [
  { id: 'table',    icon: '☰',  label: 'All Jobs' },
  { id: 'kanban',   icon: '⬜', label: 'Kanban' },
  { id: 'analytics',icon: '📊', label: 'Analytics' },
  { id: 'ai',       icon: '✨', label: 'AI Tools' },
]

const INPUT = 'w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-sm text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500'

export default function Dashboard() {
  const [user, setUser]               = useState(null)
  const [session, setSession]         = useState(null)
  const [loading, setLoading]         = useState(true)
  const [jobs, setJobs]               = useState([])
  const [jobsLoading, setJobsLoading] = useState(false)
  const [nav, setNav]                 = useState('table')
  const [showAddModal, setShowAddModal] = useState(false)
  const [authForm, setAuthForm]       = useState({ email: '', password: '' })
  const [authView, setAuthView]       = useState('login')
  const [authError, setAuthError]     = useState('')
  const [authLoading, setAuthLoading] = useState(false)

  useEffect(() => { init() }, [])

  async function init() {
    const { data: { session } } = await supabase.auth.getSession()
    if (session?.user) { setUser(session.user); setSession(session); await loadJobs(session.user.id) }
    setLoading(false)
  }

  async function loadJobs(userId) {
    setJobsLoading(true)
    const { data, error } = await supabase.from('jobs').select('*').eq('user_id', userId).order('created_at', { ascending: false })
    if (!error) setJobs(data || [])
    setJobsLoading(false)
  }

  async function handleAuth(e) {
    e.preventDefault(); setAuthError(''); setAuthLoading(true)
    try {
      if (authView === 'login') {
        const { error } = await supabase.auth.signInWithPassword(authForm)
        if (error) { setAuthError(error.message); return }
      } else {
        const { error } = await supabase.auth.signUp(authForm)
        if (error) { setAuthError(error.message); return }
        setAuthError('Check your email to confirm your account, then sign in.')
        return
      }
      const { data: { session } } = await supabase.auth.getSession()
      setUser(session.user); setSession(session)
      await loadJobs(session.user.id)
    } finally { setAuthLoading(false) }
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    setUser(null); setSession(null); setJobs([])
  }

  if (loading) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-500" />
    </div>
  )

  if (!user) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-indigo-900/50">
            <span className="text-white text-2xl font-black">JT</span>
          </div>
          <h1 className="text-2xl font-black text-gray-100">JobTrail</h1>
          <p className="text-sm text-gray-500 mt-1">Your personal job application manager</p>
        </div>

        <div className="bg-gray-900 border border-gray-700/50 rounded-2xl p-6">
          <div className="flex bg-gray-800 rounded-xl p-1 mb-5">
            {['login', 'signup'].map(v => (
              <button key={v} onClick={() => { setAuthView(v); setAuthError('') }}
                className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${authView === v ? 'bg-indigo-600 text-white' : 'text-gray-500 hover:text-gray-300'}`}
              >{v === 'login' ? 'Sign In' : 'Sign Up'}</button>
            ))}
          </div>
          <form onSubmit={handleAuth} className="space-y-3">
            <input type="email" placeholder="Email address" required autoFocus
              value={authForm.email} onChange={e => setAuthForm(p => ({ ...p, email: e.target.value }))} className={INPUT} />
            <input type="password" placeholder="Password" required
              value={authForm.password} onChange={e => setAuthForm(p => ({ ...p, password: e.target.value }))} className={INPUT} />
            {authError && <p className="text-sm text-red-400">{authError}</p>}
            <button type="submit" disabled={authLoading}
              className="w-full bg-indigo-600 text-white py-3 rounded-xl text-sm font-bold hover:bg-indigo-500 disabled:opacity-50 transition-colors"
            >{authLoading ? 'Please wait…' : authView === 'login' ? 'Sign In' : 'Create Account'}</button>
          </form>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-950 flex">
      {/* Sidebar */}
      <aside className="w-56 bg-gray-900 border-r border-gray-800 flex flex-col flex-shrink-0">
        <div className="px-5 py-5 border-b border-gray-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-900/50">
              <span className="text-white text-xs font-black">JT</span>
            </div>
            <div>
              <p className="font-bold text-gray-100 text-sm">JobTrail</p>
              <p className="text-xs text-gray-600">Job Hunt Tracker</p>
            </div>
          </div>
        </div>

        <div className="px-5 py-4 border-b border-gray-800">
          <p className="text-3xl font-black text-gray-100">{jobs.length}</p>
          <p className="text-xs text-gray-600">jobs tracked</p>
        </div>

        <nav className="flex-1 px-3 py-3 space-y-1">
          {NAV.map(item => (
            <button key={item.id} onClick={() => setNav(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${nav === item.id ? 'bg-indigo-950 text-indigo-400 border border-indigo-900' : 'text-gray-500 hover:bg-gray-800 hover:text-gray-300'}`}
            >
              <span>{item.icon}</span>
              {item.label}
              {item.id === 'ai' && <span className="ml-auto text-[10px] bg-indigo-900 text-indigo-400 px-1.5 py-0.5 rounded-full font-bold">AI</span>}
            </button>
          ))}
        </nav>

        <div className="px-4 py-4 border-t border-gray-800">
          <p className="text-xs text-gray-700 truncate mb-2">{user.email}</p>
          <button onClick={handleLogout} className="text-xs text-gray-700 hover:text-red-400 transition-colors">Sign out</button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 flex flex-col min-w-0">
        <header className="bg-gray-900 border-b border-gray-800 px-6 py-4 flex items-center justify-between flex-shrink-0">
          <div>
            <h1 className="text-lg font-bold text-gray-100">{NAV.find(n => n.id === nav)?.label}</h1>
            {nav === 'table' && <p className="text-xs text-gray-600">{jobs.length} total applications</p>}
          </div>
          {(nav === 'table' || nav === 'kanban') && (
            <button onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-indigo-500 transition-colors shadow-lg shadow-indigo-900/30"
            >+ Add Job</button>
          )}
        </header>

        <div className="flex-1 p-6 overflow-auto">
          {jobsLoading ? (
            <div className="flex items-center justify-center h-40">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500" />
            </div>
          ) : (
            <>
              {nav === 'table'     && <JobsTable   jobs={jobs} onRefresh={() => loadJobs(user.id)} />}
              {nav === 'kanban'    && <KanbanBoard jobs={jobs} onRefresh={() => loadJobs(user.id)} />}
              {nav === 'analytics' && <Analytics   jobs={jobs} />}
              {nav === 'ai'        && <AITools     token={session?.access_token} user={user} />}
            </>
          )}
        </div>
      </main>

      {showAddModal && (
        <AddJobModal userId={user.id} onClose={() => setShowAddModal(false)} onSaved={() => loadJobs(user.id)} />
      )}
    </div>
  )
}
