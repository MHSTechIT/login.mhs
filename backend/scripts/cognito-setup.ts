import 'dotenv/config'
import {
  CognitoIdentityProviderClient,
  DescribeUserPoolClientCommand,
  UpdateUserPoolClientCommand,
  SetUserPoolMfaConfigCommand,
} from '@aws-sdk/client-cognito-identity-provider'

const region = process.env.AWS_REGION || 'ap-south-1'
const UserPoolId = process.env.COGNITO_POOL_ID!
const ClientId = process.env.COGNITO_CLIENT_ID!

const cog = new CognitoIdentityProviderClient({
  region,
  credentials: { accessKeyId: process.env.AWS_ACCESS_KEY_ID!, secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY! },
})

async function main() {
  // 1) Enable USER_PASSWORD_AUTH on the app client (preserve all other settings)
  const { UserPoolClient: c } = await cog.send(new DescribeUserPoolClientCommand({ UserPoolId, ClientId }))
  if (!c) throw new Error('app client not found')
  const flows = new Set(c.ExplicitAuthFlows || [])
  flows.add('ALLOW_USER_PASSWORD_AUTH')
  flows.add('ALLOW_REFRESH_TOKEN_AUTH')

  await cog.send(
    new UpdateUserPoolClientCommand({
      UserPoolId,
      ClientId,
      ClientName: c.ClientName,
      ExplicitAuthFlows: [...flows],
      // preserve existing config so nothing else changes
      RefreshTokenValidity: c.RefreshTokenValidity,
      AccessTokenValidity: c.AccessTokenValidity,
      IdTokenValidity: c.IdTokenValidity,
      TokenValidityUnits: c.TokenValidityUnits,
      ReadAttributes: c.ReadAttributes,
      WriteAttributes: c.WriteAttributes,
      SupportedIdentityProviders: c.SupportedIdentityProviders,
      CallbackURLs: c.CallbackURLs,
      LogoutURLs: c.LogoutURLs,
      AllowedOAuthFlows: c.AllowedOAuthFlows,
      AllowedOAuthScopes: c.AllowedOAuthScopes,
      AllowedOAuthFlowsUserPoolClient: c.AllowedOAuthFlowsUserPoolClient,
      PreventUserExistenceErrors: c.PreventUserExistenceErrors,
      EnableTokenRevocation: c.EnableTokenRevocation,
      EnablePropagateAdditionalUserContextData: c.EnablePropagateAdditionalUserContextData,
      AuthSessionValidity: 15, // minutes — generous window to scan the QR + enter a code
    })
  )
  console.log('✅ app client: enabled ALLOW_USER_PASSWORD_AUTH + 15-min auth session')

  // 2) Turn on TOTP (authenticator app) MFA = Required (no SES needed)
  await cog.send(
    new SetUserPoolMfaConfigCommand({
      UserPoolId,
      MfaConfiguration: 'ON',
      SoftwareTokenMfaConfiguration: { Enabled: true },
    })
  )
  console.log('✅ pool: TOTP (authenticator app) MFA set to REQUIRED')
}

main().catch((e) => {
  console.error('cognito-setup failed:', e.name, '-', e.message)
  process.exit(1)
})
