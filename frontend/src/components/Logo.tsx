// MHS CRM brand mark — the violet leaf favicon + wordmark.
export default function Logo({
  light = false,
  size = 38,
  showText = true,
}: {
  light?: boolean
  size?: number
  showText?: boolean
}) {
  const titleColor = light ? '#fff' : 'var(--ink)'
  const subColor = light ? 'rgba(255,255,255,0.75)' : 'var(--muted)'
  return (
    <span className="d-inline-flex align-items-center gap-2">
      <span
        style={{
          display: 'inline-flex',
          padding: light ? 5 : 0,
          background: light ? 'rgba(255,255,255,0.16)' : 'transparent',
          borderRadius: 10,
        }}
      >
        <img src="/img/favicon.png" alt="MHS CRM" width={size} height={size} style={{ display: 'block', objectFit: 'contain' }} />
      </span>
      {showText && (
        <span className="lh-1">
          <span style={{ display: 'block', fontWeight: 800, fontSize: '1rem', color: titleColor, letterSpacing: '.01em' }}>
            HRMS
          </span>
          <span style={{ display: 'block', fontSize: '.66rem', fontWeight: 600, color: subColor, letterSpacing: '.04em', textTransform: 'uppercase' }}>
            Admin Panel
          </span>
        </span>
      )}
    </span>
  )
}
