import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2'
import nodemailer from 'nodemailer'

const region = process.env.AWS_REGION || 'ap-south-1'

// ── Preferred: Gmail / Google Workspace SMTP (sends to ANY recipient, no AWS sandbox) ──
const SMTP_USER = process.env.SMTP_USER || '' // e.g. info@myhealthschool.in
const SMTP_PASS = process.env.SMTP_PASS || '' // 16-char Google App Password
const SMTP_FROM = process.env.SMTP_FROM || (SMTP_USER ? `MHS HRMS <${SMTP_USER}>` : '')
const smtpReady = !!(SMTP_USER && SMTP_PASS)
const transporter = smtpReady
  ? nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: SMTP_USER, pass: SMTP_PASS } })
  : null

// ── Fallback: Amazon SES (sandbox → only verified recipients until production access) ──
const SES_FROM = process.env.SES_FROM || ''
const ses = new SESv2Client({
  region,
  credentials:
    process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY
      ? { accessKeyId: process.env.AWS_ACCESS_KEY_ID, secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY }
      : undefined,
})

export const emailConfigured = () => smtpReady || !!SES_FROM

// attachments: nodemailer format, e.g. [{ filename, content: Buffer, cid }] for inline images.
export async function sendEmail(to: string, subject: string, html: string, text: string, attachments?: any[]): Promise<void> {
  if (transporter) {
    await transporter.sendMail({ from: SMTP_FROM, to, subject, html, text, attachments })
    return
  }
  if (SES_FROM) {
    await ses.send(
      new SendEmailCommand({
        FromEmailAddress: SES_FROM,
        Destination: { ToAddresses: [to] },
        Content: { Simple: { Subject: { Data: subject }, Body: { Html: { Data: html }, Text: { Data: text } } } },
      })
    )
    return
  }
  throw new Error('No email transport configured (set SMTP_USER/SMTP_PASS or SES_FROM)')
}

// A 6-digit verification code email (used to confirm identity before resetting the authenticator).
export function resetCodeEmail(name: string, code: string) {
  const subject = `Your MHS HRMS verification code: ${code}`
  const text = `Hi ${name},

Your authenticator reset code is: ${code}

Enter this code in the HRMS portal to reset your authenticator. It expires in 15 minutes.
If you didn't request this, you can ignore this email.`
  const html = `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#3B0764">
    <h2 style="color:#5B21B6">Authenticator reset code</h2>
    <p>Hi ${name},</p>
    <p>Enter this code in the HRMS portal to reset your authenticator:</p>
    <p style="text-align:center"><span style="font-size:32px;letter-spacing:8px;font-weight:bold;color:#5B21B6;background:#f3f0ff;padding:12px 20px;border-radius:8px;display:inline-block">${code}</span></p>
    <p style="color:#888;font-size:13px">This code expires in 15 minutes. If you didn't request this, ignore this email.</p>
  </div>`
  return { subject, text, html }
}

// Build the "set up your authenticator" email. The QR is an inline (cid) image so
// it renders in Gmail; the manual key is always there as a fallback.
export function authenticatorEmail(name: string, secret: string) {
  const subject = 'Set up your MHS HRMS authenticator'
  const text = `Hi ${name},

Open Google Authenticator, Microsoft Authenticator, or Authy, choose "Enter a setup key", and add:

  Account: MHS HRMS (${name})
  Key:     ${secret}
  Type:    Time-based

Then sign in with the 6-digit code it shows. If you didn't request this, contact HR.`
  const html = `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#3B0764">
    <h2 style="color:#5B21B6">Set up your authenticator</h2>
    <p>Hi ${name},</p>
    <p>Scan this QR in <b>Google Authenticator</b>, <b>Microsoft Authenticator</b>, or <b>Authy</b>, then sign in with the 6-digit code it shows.</p>
    <p style="text-align:center"><img src="cid:qrcode" alt="Authenticator QR" width="200" height="200" style="border:1px solid #eee;border-radius:8px"/></p>
    <p>Can't scan it? Enter this setup key manually:<br><code style="font-size:16px;letter-spacing:1px;background:#f3f0ff;padding:8px 12px;border-radius:6px;display:inline-block;margin-top:6px">${secret}</code></p>
    <p style="color:#888;font-size:13px">If you didn't request this, contact HR.</p>
  </div>`
  return { subject, text, html }
}
