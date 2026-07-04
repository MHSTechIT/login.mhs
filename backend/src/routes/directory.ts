import { Router } from 'express'
import { query } from '../db.js'
import { SSO_SECRET } from '../config.js'

/*
 * Read-only employee DIRECTORY for trusted server-to-server callers (e.g. the
 * MHS CRM's Users page pulls the central user list from here). This does NOT
 * touch login/identity — it's a plain roster read.
 *
 * Auth: the shared SSO secret presented in the `x-service-secret` header. Only
 * a backend that already knows the secret (the CRM server) can call it; browsers
 * are additionally blocked by CORS. No session/cookie involved.
 */
const router = Router()

router.get('/employees', async (req, res) => {
  const secret = String(req.headers['x-service-secret'] || '')
  if (!secret || secret !== SSO_SECRET) return res.status(401).json({ error: 'unauthorized' })
  try {
    const { rows } = await query(
      `SELECT e.emp_code, e.first_name, e.last_name, e.email, e.mhs_email, e.phone, e.status,
              r.name  AS role,
              des.name AS designation,
              dep.name AS department,
              e.team_leader,
              COALESCE(NULLIF(e.manager, ''), e.reporting_manager) AS manager
         FROM employees e
         LEFT JOIN roles        r   ON r.id   = e.role_id
         LEFT JOIN designations des ON des.id = e.designation_id
         LEFT JOIN departments  dep ON dep.id = e.department_id
        ORDER BY e.emp_code`
    )
    res.json({ users: rows, count: rows.length })
  } catch (e: any) {
    res.status(500).json({ error: 'query_failed', detail: e?.message })
  }
})

export default router
