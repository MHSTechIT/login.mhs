import 'dotenv/config'
import {
  CognitoIdentityProviderClient,
  AdminDeleteUserCommand,
  AdminCreateUserCommand,
  AdminSetUserPasswordCommand,
} from '@aws-sdk/client-cognito-identity-provider'

const region = process.env.AWS_REGION || 'ap-south-1'
const UserPoolId = process.env.COGNITO_POOL_ID!
const PASSWORD = 'Mhs@2026'
const email = process.argv[2]

if (!email) {
  console.error('usage: tsx scripts/reset-mfa.ts <email>')
  process.exit(1)
}

const cog = new CognitoIdentityProviderClient({
  region,
  credentials: { accessKeyId: process.env.AWS_ACCESS_KEY_ID!, secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY! },
})

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function main() {
  // Hard reset: delete + recreate so no authenticator is registered → next login
  // restarts at "Set up authenticator". The HR link is by email, so it's unaffected.
  try {
    await cog.send(new AdminDeleteUserCommand({ UserPoolId, Username: email }))
    console.log(`· deleted ${email}`)
  } catch (e: any) {
    if (e.name !== 'UserNotFoundException') throw e
  }
  await sleep(400)
  await cog.send(
    new AdminCreateUserCommand({
      UserPoolId,
      Username: email,
      MessageAction: 'SUPPRESS',
      UserAttributes: [
        { Name: 'email', Value: email },
        { Name: 'email_verified', Value: 'true' },
      ],
    })
  )
  await cog.send(new AdminSetUserPasswordCommand({ UserPoolId, Username: email, Password: PASSWORD, Permanent: true }))
  console.log(`✅ ${email}: recreated, password "${PASSWORD}", MFA not set — next login shows "Set up authenticator"`)
}

main().catch((e) => {
  console.error('reset failed:', e.name, '-', e.message)
  process.exit(1)
})
