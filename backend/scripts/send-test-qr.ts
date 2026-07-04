import 'dotenv/config'
import QRCode from 'qrcode'
import { generateSecret, otpauthUrl } from '../src/totp.js'
import { authenticatorEmail, sendEmail } from '../src/email.js'
const to = 'info@myhealthschool.in'
async function main() {
  const secret = generateSecret()
  const qr = await QRCode.toDataURL(otpauthUrl(secret, to), { width: 200, margin: 1 })
  const { subject, text, html } = authenticatorEmail('Test User', secret, qr)
  await sendEmail(to, subject, html, text)
  console.log('✅ sent authenticator QR email to', to, '| key:', secret)
}
main().catch(e => { console.log('SEND FAIL:', e.name, '-', e.message); process.exit(1) })
