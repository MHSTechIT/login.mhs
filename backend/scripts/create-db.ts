import 'dotenv/config'
import { Client } from 'pg'

// Creates the target database (PGDATABASE) by connecting to the default `postgres` db.
const dbName = process.env.PGDATABASE || 'Hrms'
const ssl = process.env.PGSSL === 'true' ? { rejectUnauthorized: false } : undefined

async function main() {
  const client = new Client({
    host: process.env.PGHOST,
    port: Number(process.env.PGPORT || 5432),
    user: process.env.PGUSER,
    password: process.env.PGPASSWORD,
    database: 'postgres',
    ssl,
  })
  await client.connect()
  const exists = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName])
  if (exists.rowCount === 0) {
    await client.query(`CREATE DATABASE "${dbName}"`)
    console.log(`✅ created database "${dbName}"`)
  } else {
    console.log(`ℹ️  database "${dbName}" already exists`)
  }
  await client.end()
}

main().catch((e) => {
  console.error('create-db failed:', e.message)
  process.exit(1)
})
