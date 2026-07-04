import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import pinoHttp from 'pino-http'
import { PORT, SPA_ORIGIN } from './config.js'
import logger from './audit.js'
import authRoutes from './routes/auth.js'
import meRoutes from './routes/me.js'
import directoryRoutes from './routes/directory.js'

const app = express()
app.set('trust proxy', 1)
app.use(helmet({ contentSecurityPolicy: false }))
app.use(cors({ origin: SPA_ORIGIN, credentials: true }))
app.use(express.json())
app.use(pinoHttp({ logger, autoLogging: { ignore: (req) => req.url === '/healthz' } }))

app.get('/healthz', (_req, res) => {
  res.json({ ok: true, app: 'portal', mode: 'totp+sso' })
})

// Portal = authentication (TOTP) + identity + SSO token issuer
app.use('/auth', authRoutes)
app.use('/api', meRoutes)
// Read-only employee directory for trusted server-to-server callers (CRM).
app.use('/api/directory', directoryRoutes)

app.listen(PORT, '127.0.0.1', () => {
  logger.info(`Portal BFF listening on http://127.0.0.1:${PORT}  ·  auth=TOTP, issues SSO tokens`)
})
