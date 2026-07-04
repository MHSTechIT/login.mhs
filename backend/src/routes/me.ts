import { Router } from 'express'
import { getSession, sessionFresh } from '../session.js'
import { ALL_CARDS } from '../roles.js'
import { audit } from '../audit.js'

const router = Router()

// Returns the authenticated user (NO tokens) + the catalog of all cards
// so the SPA can render allowed vs. (optionally) locked apps.
router.get('/me', async (req, res) => {
  const session = await getSession(req, res)

  if (!session.user || !sessionFresh(session)) {
    if (session.user) {
      audit('failure', { stage: 'session-expired', username: session.user.username })
      session.destroy()
    }
    return res.status(401).json({ authenticated: false })
  }

  // sliding idle window
  session.lastSeen = Date.now()
  await session.save()

  const { user } = session
  res.json({
    authenticated: true,
    user: {
      username: user.username,
      name: user.name,
      email: user.email,
      profile: user.profile,
      picture: user.picture,
      groups: user.groups,
      roleid: user.roleid,
      roles: user.roles,
      cards: user.cards,
    },
    catalog: ALL_CARDS,
  })
})

export default router
