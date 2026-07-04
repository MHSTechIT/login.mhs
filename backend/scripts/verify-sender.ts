import 'dotenv/config'
import { SESv2Client, CreateEmailIdentityCommand, GetEmailIdentityCommand } from '@aws-sdk/client-sesv2'
const region = process.env.AWS_REGION || 'ap-south-1'
const SENDER = process.argv[2]!
const ses = new SESv2Client({ region, credentials: { accessKeyId: process.env.AWS_ACCESS_KEY_ID!, secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY! } })
async function main() {
  try {
    await ses.send(new CreateEmailIdentityCommand({ EmailIdentity: SENDER }))
    console.log('✅ registered', SENDER, '— AWS emailed a verification link (from no-reply-aws@amazon.com)')
  } catch (e: any) {
    if (e.name === 'AlreadyExistsException') console.log('· already registered:', SENDER)
    else { console.log('FAIL:', e.name, '-', e.message); return }
  }
  const g = await ses.send(new GetEmailIdentityCommand({ EmailIdentity: SENDER }))
  console.log('   verified for sending:', g.VerifiedForSendingStatus, '(false until you click the link)')
}
main()
