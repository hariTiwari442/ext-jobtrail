import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import rateLimit from 'express-rate-limit'
import aiRouter from './routes/ai.js'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 3000

app.use(cors({
  origin: (origin, callback) => {
    const allowed = process.env.ALLOWED_ORIGINS?.split(',') || []
    // Allow chrome extensions and configured origins
    if (!origin || origin.startsWith('chrome-extension://') || allowed.includes(origin)) {
      callback(null, true)
    } else {
      callback(new Error('Not allowed by CORS'))
    }
  },
  credentials: true,
}))

app.use(express.json({ limit: '10kb' }))

// Rate limiting — stricter for AI routes (they cost money)
const generalLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 200 })
const aiLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 20, message: { error: 'Too many AI requests. Limit: 20/hour.' } })

app.use(generalLimiter)
app.use('/api/ai', aiLimiter)
app.use('/api/ai', aiRouter)

app.get('/health', (_, res) => res.json({ status: 'ok', time: new Date().toISOString() }))

app.use((err, req, res, next) => {
  console.error(err.message)
  res.status(500).json({ error: 'Internal server error' })
})

app.listen(PORT, () => console.log(`Backend running on http://localhost:${PORT}`))
