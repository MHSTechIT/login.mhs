import crypto from 'node:crypto'

// RFC 4648 base32 (no padding) — the format authenticator apps expect.
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

function base32Encode(buf: Buffer): string {
  let bits = 0
  let value = 0
  let out = ''
  for (const byte of buf) {
    value = (value << 8) | byte
    bits += 8
    while (bits >= 5) {
      out += B32[(value >>> (bits - 5)) & 31]
      bits -= 5
    }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31]
  return out
}

function base32Decode(s: string): Buffer {
  let bits = ''
  for (const c of s.replace(/=+$/, '').toUpperCase()) {
    const v = B32.indexOf(c)
    if (v < 0) continue
    bits += v.toString(2).padStart(5, '0')
  }
  const out: number[] = []
  for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2))
  return Buffer.from(out)
}

const APP_LABEL = 'MHS HRMS'

// A fresh random TOTP secret (160 bits, base32).
export function generateSecret(): string {
  return base32Encode(crypto.randomBytes(20))
}

// otpauth:// URI for the QR code.
export function otpauthUrl(secret: string, email: string): string {
  const label = encodeURIComponent(`${APP_LABEL}:${email}`)
  const issuer = encodeURIComponent(APP_LABEL)
  return `otpauth://totp/${label}?secret=${secret}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`
}

// One 6-digit code for a given time-step.
function codeForCounter(secret: string, counter: number): string {
  const key = base32Decode(secret)
  const buf = Buffer.alloc(8)
  buf.writeUInt32BE(Math.floor(counter / 0x100000000), 0)
  buf.writeUInt32BE(counter >>> 0, 4)
  const h = crypto.createHmac('sha1', key).update(buf).digest()
  const o = h[h.length - 1] & 0xf
  const num = ((h[o] & 0x7f) << 24) | ((h[o + 1] & 0xff) << 16) | ((h[o + 2] & 0xff) << 8) | (h[o + 3] & 0xff)
  return String(num % 1_000_000).padStart(6, '0')
}

// Verify a code, allowing ±`window` 30-second steps for clock drift.
export function verifyTotp(secret: string, code: string, window = 1): boolean {
  const clean = String(code || '').replace(/\D/g, '')
  if (clean.length !== 6) return false
  const counter = Math.floor(Date.now() / 1000 / 30)
  for (let w = -window; w <= window; w++) {
    if (codeForCounter(secret, counter + w) === clean) return true
  }
  return false
}
