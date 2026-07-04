import 'dotenv/config'
import pg, { Pool, type QueryResultRow } from 'pg'

// Return DATE columns as plain 'YYYY-MM-DD' strings (avoids timezone shifting in the UI).
pg.types.setTypeParser(1082, (v) => v)

const ssl = process.env.PGSSL === 'true' ? { rejectUnauthorized: false } : undefined

export const pool = new Pool({
  host: process.env.PGHOST,
  port: Number(process.env.PGPORT || 5432),
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  database: process.env.PGDATABASE || 'Hrms',
  ssl,
  max: 10,
  idleTimeoutMillis: 30000,
})

export function query<T extends QueryResultRow = any>(text: string, params?: any[]) {
  return pool.query<T>(text, params)
}
