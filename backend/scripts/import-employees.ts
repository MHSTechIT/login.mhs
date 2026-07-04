import 'dotenv/config'
import { readFileSync } from 'node:fs'
import * as XLSX from 'xlsx'
import { pool } from '../src/db.js'

const FILE = 'C:/Users/PRO SERV 3/Downloads/Copy of Active Employee List.xlsx'
const SHEET = 'ACTIVE EMPLOYEE LIST'
const HEADER_ROW = 2 // 0-based; data starts at HEADER_ROW + 1

function serialToISO(n: number): string | null {
  if (typeof n !== 'number' || !isFinite(n) || n <= 0) return null
  const d = new Date(Math.round((n - 25569) * 86400000))
  return isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10)
}
function dateISO(rawV: any, fmtV: any): string | null {
  if (typeof rawV === 'number') return serialToISO(rawV)
  const s = String(fmtV ?? '').trim()
  if (!s) return null
  const m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/)
  if (m) {
    let [, a, b, c] = m
    if (c.length === 2) c = '20' + c
    return `${c}-${b.padStart(2, '0')}-${a.padStart(2, '0')}` // assume DD-MM-YYYY
  }
  const d = new Date(s)
  return isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10)
}
const txt = (v: any): string | null => {
  const s = String(v ?? '').trim()
  return s === '' ? null : s
}

async function main() {
  const wb = XLSX.read(readFileSync(FILE), { type: 'buffer' })
  const ws = wb.Sheets[SHEET]
  const raw: any[] = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' })
  const fmt: any[] = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' })

  // find-or-create caches for FK lookups
  const cache: Record<string, Map<string, number>> = { companies: new Map(), departments: new Map(), designations: new Map() }
  async function fk(table: 'companies' | 'departments' | 'designations', name: string | null): Promise<number | null> {
    if (!name) return null
    const key = name.toLowerCase()
    if (cache[table].has(key)) return cache[table].get(key)!
    let res = await pool.query(`SELECT id FROM ${table} WHERE lower(name) = lower($1) LIMIT 1`, [name])
    let id: number | undefined = res.rows[0]?.id
    if (!id) {
      res = await pool.query(`INSERT INTO ${table} (name) VALUES ($1) RETURNING id`, [name])
      id = res.rows[0].id
    }
    cache[table].set(key, id!)
    return id!
  }

  let imported = 0, skipped = 0
  for (let i = HEADER_ROW + 1; i < raw.length; i++) {
    const r = raw[i], f = fmt[i] || []
    // prefer the raw full-precision value for numbers (avoids scientific-notation display);
    // fall back to the formatted text for everything else.
    const cell = (idx: number): string | null => {
      const rv = r[idx]
      if (typeof rv === 'number' && isFinite(rv)) return String(rv)
      const s = String(f[idx] ?? '').trim()
      return s === '' ? null : s
    }
    const emp_code = cell(2)
    const name = cell(3)
    if (!emp_code || !name || emp_code.toLowerCase() === 'emp.id') { skipped++; continue }

    const ageNum = parseInt(String(cell(18) ?? '').replace(/[^\d]/g, ''), 10)
    const data: Record<string, any> = {
      emp_code,
      first_name: name,
      status: cell(1) || 'Active',
      date_of_joining: dateISO(r[4], f[4]),
      confirmation_date: dateISO(r[5], f[5]),
      employment_type: cell(6),
      company_id: await fk('companies', cell(7)),
      department_id: await fk('departments', cell(8)),
      designation_id: await fk('designations', cell(9)),
      gender: cell(10),
      dob: dateISO(r[11], f[11]),
      reporting_manager: cell(12),
      location: cell(13),
      educational_qualifications: cell(14),
      degree: cell(15),
      total_experience: cell(16),
      experience_mhs: cell(17),
      age: isNaN(ageNum) ? null : ageNum,
      spouse_name: cell(19),
      spouse_dob: dateISO(r[20], f[20]),
      father_mother_name: cell(21),
      blood_group: cell(22),
      personal_mobile: cell(23),
      mhs_email: cell(24),
      personal_email: cell(25),
      local_address: cell(26),
      permanent_address: cell(27),
      employment_mode: cell(28),
      emergency_contact_name: cell(29),
      emergency_contact_number: cell(30),
      pan: cell(31),
      aadhar_no: cell(32),
      uan_no: cell(33),
      ctc: cell(34),
      bank_account: cell(35),
      ifsc_code: cell(36),
      bank_name: cell(37),
    }

    const cols = Object.keys(data)
    const vals = Object.values(data)
    const ph = cols.map((_, j) => '$' + (j + 1))
    const updates = cols.filter((c) => c !== 'emp_code').map((c) => `${c} = EXCLUDED.${c}`).join(', ')
    await pool.query(
      `INSERT INTO employees (${cols.join(', ')}) VALUES (${ph.join(', ')})
       ON CONFLICT (emp_code) DO UPDATE SET ${updates}`,
      vals
    )
    imported++
  }

  console.log(`✅ imported/updated ${imported} employees (skipped ${skipped} blank rows)`)
  const tot = await pool.query('SELECT count(*)::int n FROM employees')
  console.log(`total employees now: ${tot.rows[0].n}`)
  await pool.end()
}

main().catch((e) => {
  console.error('import failed:', e.message)
  process.exit(1)
})
