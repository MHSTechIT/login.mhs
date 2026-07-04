import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import AppCarousel, { type CarouselItem } from '../components/AppCarousel'
import { ssoAppByCard, ssoRedirect } from '../apps'

export default function Home() {
  const { user, catalog } = useAuth()
  const navigate = useNavigate()
  if (!user) return null

  const allowed = new Set(user.cards)
  const items = catalog.map((c) => ({ ...c, allowed: allowed.has(c.key) }))

  const open = async (it: CarouselItem) => {
    // Card is wired to a separate app → SSO hand-off; otherwise in-portal placeholder.
    const app = ssoAppByCard(it.key)
    if (app) {
      if (await ssoRedirect(app.slug)) return
      window.location.href = '/login'
      return
    }
    navigate(it.url)
  }

  return <AppCarousel items={items} onOpen={open} />
}
