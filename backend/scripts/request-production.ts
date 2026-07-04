import 'dotenv/config'
import { SESv2Client, PutAccountDetailsCommand, GetAccountCommand } from '@aws-sdk/client-sesv2'
const region = process.env.AWS_REGION || 'ap-south-1'
const ses = new SESv2Client({ region, credentials: { accessKeyId: process.env.AWS_ACCESS_KEY_ID!, secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY! } })
async function main() {
  const acct = await ses.send(new GetAccountCommand({}))
  if (acct.ProductionAccessEnabled) { console.log('· already in production'); return }
  await ses.send(new PutAccountDetailsCommand({
    MailType: 'TRANSACTIONAL',
    WebsiteURL: 'https://myhealthschool.in',
    UseCaseDescription: 'Transactional 2FA/authenticator setup keys and account-recovery emails sent only to our own employees who use the My Health School HRMS portal. Recipient-initiated, low volume.',
    ContactLanguage: 'EN',
    ProductionAccessEnabled: true,
  }))
  console.log('✅ production-access request submitted — AWS review ~24h')
}
main().catch(e => { console.log('FAIL:', e.name, '-', e.message); process.exit(1) })
