import 'dotenv/config'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { pool } from '../src/db.js'

const __dirname = dirname(fileURLToPath(import.meta.url))

async function main() {
  const schema = readFileSync(join(__dirname, '..', 'db', 'schema.sql'), 'utf8')
  await pool.query(schema)
  console.log('✅ schema applied')

  // seed only when empty
  const { rows } = await pool.query('SELECT count(*)::int AS n FROM employees')
  if (rows[0].n === 0) {
    const seed = readFileSync(join(__dirname, '..', 'db', 'seed.sql'), 'utf8')
    await pool.query(seed)
    console.log('🌱 seed data inserted')
  } else {
    console.log(`ℹ️  employees already present (${rows[0].n}), skipping seed`)
  }
  await pool.end()
}

main().catch((e) => {
  console.error('migrate failed:', e.message)
  process.exit(1)
})
