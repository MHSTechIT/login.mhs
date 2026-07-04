import 'dotenv/config'
import { pool } from '../src/db.js'
async function main() {
  await pool.query(`ALTER TABLE employees
    ADD COLUMN IF NOT EXISTS totp_secret TEXT,
    ADD COLUMN IF NOT EXISTS totp_enrolled BOOLEAN NOT NULL DEFAULT false`)
  const { rows } = await pool.query(`SELECT count(*)::int n FROM employees WHERE mhs_email IS NOT NULL AND mhs_email <> ''`)
  console.log('✅ totp columns ready. employees with email:', rows[0].n)
  await pool.end()
}
main().catch((e) => { console.error(e.message); process.exit(1) })
