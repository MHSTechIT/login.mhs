import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { pool } from '../src/db.js'

// Sets a default password for every employee and flags them to change it on first login.
const DEFAULT_PW = 'mhs2026'

async function main() {
  const hash = await bcrypt.hash(DEFAULT_PW, 10)
  const res = await pool.query(
    `UPDATE employees SET password_hash = $1, must_change_password = true WHERE password_hash IS NULL`,
    [hash]
  )
  console.log(`✅ set default password ("${DEFAULT_PW}") on ${res.rowCount} employees (existing passwords kept)`)
  await pool.end()
}

main().catch((e) => {
  console.error('set-passwords failed:', e.message)
  process.exit(1)
})
