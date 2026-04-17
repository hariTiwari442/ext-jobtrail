// Content script — save any job page with a quick-confirm popup

const SUPABASE_URL      = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY

// ── Session ────────────────────────────────────────────────────────────────────
async function getSession() {
  return new Promise((resolve) => {
    chrome.storage.local.get(null, (items) => {
      const key = Object.keys(items).find(k => k.includes('auth-token'))
      if (!key) { resolve(null); return }
      try {
        const val    = items[key]
        const parsed = typeof val === 'string' ? JSON.parse(val) : val
        resolve(parsed || null)
      } catch { resolve(null) }
    })
  })
}

// ── Save to Supabase ───────────────────────────────────────────────────────────
async function saveJob(jobData) {
  const session = await getSession()
  if (!session?.access_token) {
    return { error: 'Not signed in. Click the extension icon to sign in.' }
  }
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/jobs`, {
      method: 'POST',
      headers: {
        'Content-Type':  'application/json',
        'apikey':        SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${session.access_token}`,
        'Prefer':        'return=minimal',
      },
      body: JSON.stringify({
        title:      jobData.title   || 'Untitled Job',
        company:    jobData.company || null,
        url:        jobData.url,
        status:     jobData.status  || 'wishlist',
        notes:      jobData.notes   || null,
        user_id:    session.user.id,
        applied_at: jobData.status === 'applied' ? new Date().toISOString() : null,
      }),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      return { error: err.message || 'Failed to save' }
    }
    return { success: true }
  } catch (err) {
    return { error: err.message || 'Network error' }
  }
}

// ── Try to extract job title from DOM (site-specific) ─────────────────────────
function getDOMJobTitle() {
  const selectors = [
    // LinkedIn job detail panel (listing page & direct job page)
    'h1.job-details-jobs-unified-top-card__job-title',
    'h1[class*="job-title"]',
    '.job-details-jobs-unified-top-card__job-title h1',
    '.jobs-unified-top-card__job-title h1',
    // Indeed
    'h1.jobsearch-JobInfoHeader-title',
    'h1[data-testid="jobsearch-JobInfoHeader-title"]',
    // Glassdoor
    'h1[data-test="job-title"]',
    // Naukri
    'h1.jd-header-title',
    // Generic fallback
    'h1[class*="job"][class*="title"]',
    'h1[class*="title"][class*="job"]',
  ]
  for (const sel of selectors) {
    const el = document.querySelector(sel)
    if (el?.textContent?.trim()) return el.textContent.trim()
  }
  return null
}

// ── Clean up page title ────────────────────────────────────────────────────────
function getCleanTitle() {
  // Prefer DOM-extracted title over page title
  const domTitle = getDOMJobTitle()
  if (domTitle) return domTitle

  let title = document.title || ''

  // Strip leading notification counts like "(19) " or "[3] "
  title = title.replace(/^[\(\[]\d+[\)\]]\s*/, '')

  // Remove known job site suffixes (order matters — longer first)
  const suffixes = [
    ' | LinkedIn', ' - LinkedIn',
    ' | Indeed', ' - Indeed',
    ' | Glassdoor', ' - Glassdoor',
    ' | Naukri.com', ' - Naukri.com', ' | Naukri', ' - Naukri',
    ' | Internshala', ' - Internshala',
    ' | Wellfound', ' | AngelList', ' - AngelList',
    ' | Shine', ' | Monster', ' - Monster',
    ' | Foundit', ' | Instahyre', ' | Cutshort',
    ' | Hirect', ' | Apna',
  ]
  suffixes.forEach(s => { title = title.replace(s, '') })

  // Remove trailing " | SomeSite" or " - SomeSite" patterns (catch-all)
  title = title.replace(/\s*[\|\-]\s*[^|\-]{2,40}$/, '')

  // Collapse duplicate segments like "Amazon | Amazon" → "Amazon"
  const parts = title.split(/\s*[\|\-]\s*/).map(p => p.trim()).filter(Boolean)
  const unique = parts.filter((p, i) => parts.indexOf(p) === i)
  title = unique.length > 0 ? unique[0] : title

  return title.trim()
}

// ── Toast ──────────────────────────────────────────────────────────────────────
function showToast(message, type = 'success') {
  document.getElementById('jht-toast')?.remove()
  const toast = document.createElement('div')
  toast.id = 'jht-toast'
  Object.assign(toast.style, {
    position: 'fixed', bottom: '24px', right: '24px', zIndex: '2147483647',
    background: type === 'success' ? 'linear-gradient(135deg,#6366f1,#7c3aed)' : '#ef4444',
    color: 'white', padding: '12px 18px', borderRadius: '12px',
    fontFamily: '-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif',
    fontSize: '13px', fontWeight: '600',
    boxShadow: type === 'success' ? '0 4px 20px rgba(99,102,241,0.4)' : '0 4px 20px rgba(239,68,68,0.4)',
    transition: 'opacity 0.3s ease', maxWidth: '280px',
  })
  toast.textContent = type === 'success' ? `✓ ${message}` : `✗ ${message}`
  document.body.appendChild(toast)
  setTimeout(() => { toast.style.opacity = '0'; setTimeout(() => toast.remove(), 300) }, 3000)
}

// ── Quick-confirm popup ────────────────────────────────────────────────────────
function showConfirmPopup() {
  // Remove existing
  document.getElementById('jht-popup')?.remove()
  document.getElementById('jht-fab')?.remove()

  const cleanTitle = getCleanTitle()

  const wrapper = document.createElement('div')
  wrapper.id = 'jht-popup'
  Object.assign(wrapper.style, {
    position: 'fixed', bottom: '80px', right: '20px', zIndex: '2147483647',
    width: '320px', borderRadius: '16px', overflow: 'hidden',
    fontFamily: '-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif',
    boxShadow: '0 8px 40px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.08)',
    background: '#13131f',
    animation: 'jht-slide-in 0.2s ease',
  })

  // Inject keyframe animation once
  if (!document.getElementById('jht-styles')) {
    const style = document.createElement('style')
    style.id = 'jht-styles'
    style.textContent = `
      @keyframes jht-slide-in {
        from { opacity: 0; transform: translateY(12px) scale(0.97); }
        to   { opacity: 1; transform: translateY(0) scale(1); }
      }
    `
    document.head.appendChild(style)
  }

  wrapper.innerHTML = `
    <!-- Accent bar -->
    <div style="height:3px;background:linear-gradient(90deg,#6366f1,#8b5cf6);"></div>

    <!-- Header -->
    <div style="display:flex;align-items:center;justify-content:space-between;padding:14px 16px 10px;">
      <div style="display:flex;align-items:center;gap:8px;">
        <div style="width:28px;height:28px;border-radius:8px;background:linear-gradient(135deg,#6366f1,#8b5cf6);display:flex;align-items:center;justify-content:center;box-shadow:0 0 10px rgba(99,102,241,0.4);">
          <span style="color:white;font-size:11px;font-weight:800;">JT</span>
        </div>
        <span style="font-size:13px;font-weight:700;color:white;">Save to JobTrail</span>
      </div>
      <button id="jht-close" style="background:none;border:none;color:#4b5563;cursor:pointer;font-size:18px;line-height:1;padding:2px 4px;">×</button>
    </div>

    <!-- Form -->
    <div style="padding:0 16px 16px;display:flex;flex-direction:column;gap:10px;">

      <!-- Title -->
      <div>
        <label style="display:block;font-size:11px;font-weight:600;color:#4b5563;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:5px;">Job Title</label>
        <input id="jht-title" type="text" value="${cleanTitle.replace(/"/g, '&quot;')}" placeholder="e.g. Senior Developer"
          style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:10px;color:white;font-size:13px;outline:none;box-sizing:border-box;font-family:inherit;"
        />
      </div>

      <!-- Company -->
      <div>
        <label style="display:block;font-size:11px;font-weight:600;color:#4b5563;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:5px;">Company</label>
        <input id="jht-company" type="text" placeholder="e.g. Google" autofocus
          style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:10px;color:white;font-size:13px;outline:none;box-sizing:border-box;font-family:inherit;"
        />
      </div>

      <!-- Status -->
      <div>
        <label style="display:block;font-size:11px;font-weight:600;color:#4b5563;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:5px;">Status</label>
        <select id="jht-status"
          style="width:100%;padding:9px 12px;background:#1e1e30;border:1px solid rgba(255,255,255,0.1);border-radius:10px;color:white;font-size:13px;outline:none;box-sizing:border-box;cursor:pointer;font-family:inherit;"
        >
          <option value="wishlist">Wishlist</option>
          <option value="applied">Applied</option>
          <option value="interview">Interview</option>
          <option value="offer">Offer</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      <!-- Buttons -->
      <div style="display:flex;gap:8px;margin-top:2px;">
        <button id="jht-cancel"
          style="flex:1;padding:9px;border-radius:10px;border:1px solid rgba(255,255,255,0.08);background:rgba(255,255,255,0.04);color:#6b7280;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit;"
        >Cancel</button>
        <button id="jht-save"
          style="flex:2;padding:9px;border-radius:10px;border:none;background:linear-gradient(135deg,#6366f1,#7c3aed);color:white;font-size:13px;font-weight:700;cursor:pointer;box-shadow:0 4px 12px rgba(99,102,241,0.35);font-family:inherit;"
        >Save Job →</button>
      </div>

    </div>
  `

  document.body.appendChild(wrapper)

  // Focus company field
  setTimeout(() => wrapper.querySelector('#jht-company')?.focus(), 50)

  // Close
  wrapper.querySelector('#jht-close').onclick  = () => wrapper.remove()
  wrapper.querySelector('#jht-cancel').onclick = () => wrapper.remove()

  // Save
  wrapper.querySelector('#jht-save').onclick = async () => {
    const title   = wrapper.querySelector('#jht-title').value.trim()
    const company = wrapper.querySelector('#jht-company').value.trim()
    const status  = wrapper.querySelector('#jht-status').value
    const saveBtn = wrapper.querySelector('#jht-save')

    saveBtn.textContent = 'Saving…'
    saveBtn.style.opacity = '0.7'
    saveBtn.disabled = true

    const result = await saveJob({ title, company, status, url: window.location.href })

    if (result.success) {
      wrapper.remove()
      showToast('Job saved to your tracker!')
    } else {
      saveBtn.textContent = 'Save Job →'
      saveBtn.style.opacity = '1'
      saveBtn.disabled = false
      showToast(result.error, 'error')
    }
  }

  // Also save on Enter key
  wrapper.querySelectorAll('input').forEach(input => {
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') wrapper.querySelector('#jht-save').click()
    })
  })

  // ── Auto-update title when user switches jobs (e.g. LinkedIn listing page) ──
  const titleSelectors = [
    'h1.job-details-jobs-unified-top-card__job-title',
    'h1[class*="job-title"]',
    '.job-details-jobs-unified-top-card__job-title h1',
    '.jobs-unified-top-card__job-title h1',
    'h1.jobsearch-JobInfoHeader-title',
    'h1[data-testid="jobsearch-JobInfoHeader-title"]',
    'h1[data-test="job-title"]',
    'h1.jd-header-title',
  ]

  function getJobTitleEl() {
    for (const sel of titleSelectors) {
      const el = document.querySelector(sel)
      if (el) return el
    }
    return null
  }

  let lastSeenTitle = wrapper.querySelector('#jht-title').value
  const observer = new MutationObserver(() => {
    const newTitle = getDOMJobTitle()
    if (newTitle && newTitle !== lastSeenTitle) {
      lastSeenTitle = newTitle
      const titleInput = wrapper.querySelector('#jht-title')
      if (titleInput && document.activeElement !== titleInput) {
        titleInput.value = newTitle
        // Flash the field so user notices it updated
        titleInput.style.borderColor = 'rgba(99,102,241,0.6)'
        setTimeout(() => { titleInput.style.borderColor = 'rgba(255,255,255,0.1)' }, 800)
      }
    }
  })

  const targetEl = getJobTitleEl()?.closest('[class*="job"]') || document.body
  observer.observe(targetEl, { childList: true, subtree: true, characterData: true })

  // Stop observing when popup closes
  const origRemove = wrapper.remove.bind(wrapper)
  wrapper.remove = () => { observer.disconnect(); origRemove() }
}

// ── Messages from background ───────────────────────────────────────────────────
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'GET_JOB_DETAILS') {
    sendResponse({ title: getCleanTitle(), url: window.location.href })
    return false
  }
  if (message.type === 'TRIGGER_SAVE') {
    showConfirmPopup()
    sendResponse({ received: true })
    return false
  }
})

// Trigger only via right-click context menu
