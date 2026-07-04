import pino from 'pino'

const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
})

export type AuditEvent =
  | 'login'
  | 'issue'
  | 'refresh'
  | 'failure'
  | 'logout'
  | 'access_denied'
  | 'change-password'
  | 'forgot-password'
  | 'forgot-authenticator'

export function audit(event: AuditEvent, data: Record<string, unknown> = {}) {
  logger.info({ audit: true, event, ...data }, `audit:${event}`)
}

export default logger
