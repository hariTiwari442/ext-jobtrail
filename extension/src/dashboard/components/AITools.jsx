import { useState } from 'react'

export default function AITools({ user }) {
  const features = [
    {
      icon: '✍️',
      title: 'Cover Letter Generator',
      desc: 'Generate a tailored cover letter for any job in seconds.',
      color: 'rgba(99,102,241,0.15)',
      border: 'rgba(99,102,241,0.25)',
      tag: 'Most requested',
    },
    {
      icon: '🎯',
      title: 'Interview Prep',
      desc: 'Get likely interview questions + tips based on the job description.',
      color: 'rgba(139,92,246,0.15)',
      border: 'rgba(139,92,246,0.25)',
      tag: null,
    },
    {
      icon: '📋',
      title: 'JD Summarizer',
      desc: 'Too long to read? Get a TL;DR of any job description instantly.',
      color: 'rgba(59,130,246,0.15)',
      border: 'rgba(59,130,246,0.25)',
      tag: null,
    },
    {
      icon: '📄',
      title: 'Resume Tips',
      desc: 'Find out exactly what to highlight on your resume for each role.',
      color: 'rgba(16,185,129,0.15)',
      border: 'rgba(16,185,129,0.25)',
      tag: null,
    },
  ]

  return (
    <div className="max-w-2xl mx-auto">
      {/* Header */}
      <div className="text-center mb-10">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full mb-5 text-xs font-bold uppercase tracking-widest"
          style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)', color: '#a5b4fc' }}
        >
          ✦ Coming Soon
        </div>

        <h1 className="text-3xl font-black text-white mb-3">AI Career Tools</h1>
        <p className="text-gray-500 text-base max-w-md mx-auto leading-relaxed">
          We're building AI-powered tools to supercharge your job hunt.
          Powered by Claude — the world's most capable AI.
        </p>
      </div>

      {/* Feature cards */}
      <div className="grid grid-cols-1 gap-3 mb-10">
        {features.map((f) => (
          <div key={f.title}
            className="flex items-start gap-4 p-4 rounded-2xl relative overflow-hidden"
            style={{ background: f.color, border: `1px solid ${f.border}` }}
          >
            <div className="text-2xl flex-shrink-0 mt-0.5">{f.icon}</div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-bold text-white text-sm">{f.title}</h3>
                {f.tag && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                    style={{ background: 'rgba(99,102,241,0.3)', color: '#a5b4fc' }}
                  >{f.tag}</span>
                )}
              </div>
              <p className="text-xs text-gray-400 leading-relaxed">{f.desc}</p>
            </div>
            {/* Blur lock icon */}
            <div className="flex-shrink-0 text-gray-700 text-lg">🔒</div>
          </div>
        ))}
      </div>

      {/* Notify CTA */}
      <div className="rounded-2xl p-6 text-center"
        style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}
      >
        <p className="text-white font-bold mb-1">Want early access?</p>
        <p className="text-gray-500 text-sm mb-4">AI tools are in development. We'll notify you when they launch.</p>
        <NotifyForm userEmail={user?.email} />
      </div>
    </div>
  )
}

function NotifyForm({ userEmail }) {
  const [status, setStatus]   = useState('idle')
  const [message, setMessage] = useState('')

  async function handleSubmit() {
    setStatus('loading')

    const { error } = await import('../../lib/supabase.js').then(m =>
      m.supabase.from('waitlist').insert([{ email: userEmail }])
    )

    if (error) {
      if (error.code === '23505') {
        // Unique violation — already signed up
        setStatus('done')
        setMessage('You\'re already on the list!')
      } else {
        setStatus('error')
        setMessage(error.message)
      }
      return
    }

    setStatus('done')
    setMessage('You\'re on the list! We\'ll notify you when AI tools launch.')
  }

  if (status === 'done') return (
    <div className="flex items-center justify-center gap-2 py-2">
      <span className="text-emerald-400 font-bold text-sm">✓ {message}</span>
    </div>
  )

  return (
    <div className="text-center">
      <p className="text-sm text-gray-500 mb-3">
        We'll notify <span className="text-gray-300 font-medium">{userEmail}</span> when AI tools launch.
      </p>
      <button
        onClick={handleSubmit}
        disabled={status === 'loading'}
        className="px-6 py-2.5 rounded-xl text-sm font-bold text-white transition-all disabled:opacity-60"
        style={{ background: 'linear-gradient(135deg, #6366f1, #7c3aed)', boxShadow: '0 4px 12px rgba(99,102,241,0.3)' }}
      >
        {status === 'loading' ? 'Saving…' : 'Notify Me'}
      </button>
      {status === 'error' && <p className="text-red-400 text-xs mt-2">{message}</p>}
    </div>
  )
}
