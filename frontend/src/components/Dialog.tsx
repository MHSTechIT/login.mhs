interface DialogProps {
  open: boolean
  title?: string
  message: string
  icon?: string
  danger?: boolean
  confirmText?: string
  cancelText?: string
  onConfirm: () => void
  onClose: () => void
}

export default function Dialog({
  open,
  title,
  message,
  icon,
  danger,
  confirmText = 'OK',
  cancelText,
  onConfirm,
  onClose,
}: DialogProps) {
  if (!open) return null
  const accent = danger ? '#dc2626' : 'var(--primary)'
  return (
    <div className="dialog-overlay" onClick={onClose}>
      <div className="card dialog-card" onClick={(e) => e.stopPropagation()} role="alertdialog">
        {icon && (
          <div className="dialog-icon" style={{ background: (danger ? '#dc2626' : '#7c3aed') + '1a', color: accent }}>
            <i className={`bx ${icon}`} />
          </div>
        )}
        {title && <h5 className="page-title mb-1">{title}</h5>}
        <p className="text-muted mb-0">{message}</p>
        <div className="d-flex gap-2 justify-content-center mt-4">
          {cancelText && (
            <button className="btn btn-outline-secondary" onClick={onClose}>{cancelText}</button>
          )}
          <button className={'btn ' + (danger ? 'btn-danger' : 'btn-primary')} onClick={onConfirm} autoFocus>
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  )
}
