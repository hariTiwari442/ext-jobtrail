const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3000'

async function post(path, body, token) {
  const res = await fetch(`${BACKEND_URL}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Request failed')
  return data
}

export const generateCoverLetter = (body, token) =>
  post('/api/ai/cover-letter', body, token)

export const generateInterviewPrep = (body, token) =>
  post('/api/ai/interview-prep', body, token)

export const summarizeJD = (body, token) =>
  post('/api/ai/summarize', body, token)

export const generateResumeTips = (body, token) =>
  post('/api/ai/resume-tips', body, token)
