import { Router } from 'express'
import Anthropic from '@anthropic-ai/sdk'
import { authenticate } from '../middleware/auth.js'

const router = Router()
const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

// POST /api/ai/cover-letter
router.post('/cover-letter', authenticate, async (req, res) => {
  const { jobTitle, company, jobDescription, userBackground } = req.body

  if (!jobTitle || !company || !jobDescription) {
    return res.status(400).json({ error: 'jobTitle, company, and jobDescription are required' })
  }

  try {
    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      system: 'You are an expert career coach who writes compelling, personalized cover letters. Keep letters to 3-4 paragraphs. Be genuine, not generic.',
      messages: [{
        role: 'user',
        content: `Write a professional cover letter for this role:

**Job Title:** ${jobTitle}
**Company:** ${company}
**Job Description:**
${jobDescription}
${userBackground ? `\n**My Background:**\n${userBackground}` : ''}

Write a compelling cover letter that shows genuine interest in this specific role at this company.`,
      }],
    })

    res.json({ coverLetter: message.content[0].text })
  } catch (err) {
    console.error('Cover letter error:', err.message)
    res.status(500).json({ error: 'Failed to generate cover letter' })
  }
})

// POST /api/ai/interview-prep
router.post('/interview-prep', authenticate, async (req, res) => {
  const { jobTitle, company, jobDescription } = req.body

  if (!jobTitle || !jobDescription) {
    return res.status(400).json({ error: 'jobTitle and jobDescription are required' })
  }

  try {
    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1500,
      system: 'You are an expert interview coach. Provide practical, actionable interview preparation.',
      messages: [{
        role: 'user',
        content: `Generate interview preparation for this role:

**Job Title:** ${jobTitle}
**Company:** ${company || 'the company'}
**Job Description:**
${jobDescription}

Provide:
1. 5 likely technical/role-specific questions with answer tips
2. 3 behavioral questions (STAR format tips)
3. 2 questions I should ask the interviewer
Keep each answer tip to 2-3 sentences.`,
      }],
    })

    res.json({ prep: message.content[0].text })
  } catch (err) {
    console.error('Interview prep error:', err.message)
    res.status(500).json({ error: 'Failed to generate interview prep' })
  }
})

// POST /api/ai/summarize
router.post('/summarize', authenticate, async (req, res) => {
  const { jobDescription } = req.body

  if (!jobDescription) {
    return res.status(400).json({ error: 'jobDescription is required' })
  }

  try {
    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 600,
      system: 'You are a concise job description analyst. Extract only the key information.',
      messages: [{
        role: 'user',
        content: `Summarize this job description in a structured format:

${jobDescription}

Extract:
- **Role in one line**
- **Key responsibilities** (3-5 bullets)
- **Must-have skills** (3-5 bullets)
- **Nice-to-have skills** (2-3 bullets)
- **Perks/culture highlights** (2-3 bullets)`,
      }],
    })

    res.json({ summary: message.content[0].text })
  } catch (err) {
    console.error('Summarize error:', err.message)
    res.status(500).json({ error: 'Failed to summarize job description' })
  }
})

// POST /api/ai/resume-tips
router.post('/resume-tips', authenticate, async (req, res) => {
  const { jobDescription, resumeSummary } = req.body

  if (!jobDescription) {
    return res.status(400).json({ error: 'jobDescription is required' })
  }

  try {
    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 800,
      system: 'You are an expert resume coach. Give specific, actionable advice.',
      messages: [{
        role: 'user',
        content: `Give resume tailoring tips for this job:

**Job Description:**
${jobDescription}

${resumeSummary ? `**My Current Resume Summary:**\n${resumeSummary}` : ''}

Provide:
1. Top 5 keywords to include from this JD
2. Which experience/skills to highlight most prominently
3. Any gaps to address in the cover letter instead`,
      }],
    })

    res.json({ tips: message.content[0].text })
  } catch (err) {
    console.error('Resume tips error:', err.message)
    res.status(500).json({ error: 'Failed to generate resume tips' })
  }
})

export default router
