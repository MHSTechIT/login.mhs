import 'dotenv/config'
import {
  CognitoIdentityProviderClient,
  AdminCreateUserCommand,
  AdminSetUserPasswordCommand,
} from '@aws-sdk/client-cognito-identity-provider'
import { pool } from '../src/db.js'

const region = process.env.AWS_REGION || 'ap-south-1'
const UserPoolId = process.env.COGNITO_POOL_ID!
const INITIAL_PASSWORD = 'Mhs@2026' // meets Cognito default policy; users change later

const cog = new CognitoIdentityProviderClient({
  region,
  credentials: { accessKeyId: process.env.AWS_ACCESS_KEY_ID!, secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY! },
})

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function main() {
  const { rows } = await pool.query(
    `SELECT emp_code, first_name, last_name, mhs_email
       FROM employees
      WHERE mhs_email IS NOT NULL AND mhs_email <> ''
      ORDER BY emp_code`
  )
  console.log(`provisioning ${rows.length} work-email employees into Cognito…`)

  let created = 0, existed = 0, failed = 0
  const failures: string[] = []

  for (const e of rows) {
    const email = String(e.mhs_email).trim()
    const name = `${e.first_name || ''} ${e.last_name || ''}`.trim()
    try {
      await cog.send(
        new AdminCreateUserCommand({
          UserPoolId,
          Username: email,
          MessageAction: 'SUPPRESS', // no invite email
          UserAttributes: [
            { Name: 'email', Value: email },
            { Name: 'email_verified', Value: 'true' },
            ...(name ? [{ Name: 'name', Value: name }] : []),
          ],
        })
      )
      await cog.send(
        new AdminSetUserPasswordCommand({ UserPoolId, Username: email, Password: INITIAL_PASSWORD, Permanent: true })
      )
      created++
    } catch (err: any) {
      if (err.name === 'UsernameExistsException') {
        // ensure password is set even if user already exists
        try {
          await cog.send(new AdminSetUserPasswordCommand({ UserPoolId, Username: email, Password: INITIAL_PASSWORD, Permanent: true }))
        } catch {}
        existed++
      } else {
        failed++
        failures.push(`${e.emp_code} <${email}>: ${err.name}`)
      }
    }
    if ((created + existed + failed) % 25 === 0) console.log(`  …${created + existed + failed}/${rows.length}`)
    await sleep(60) // stay under Cognito rate limits
  }

  console.log(`\n✅ done — created ${created}, already existed ${existed}, failed ${failed}`)
  console.log(`   initial password for all: "${INITIAL_PASSWORD}" (users set up authenticator + can change)`)
  if (failures.length) {
    console.log('failures:')
    failures.slice(0, 30).forEach((f) => console.log('  - ' + f))
  }
  await pool.end()
}

main().catch((e) => {
  console.error('provision failed:', e.name, '-', e.message)
  process.exit(1)
})
