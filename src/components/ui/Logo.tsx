/** FitR mark: a rounded-square badge with a stylised "F" built from a barbell bar and plate. */
export function LogoMark({ size = 72 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 96 96" role="img" aria-label="FitR logo">
      <defs>
        <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#b8f500" /><stop offset="1" stopColor="#3fcf6b" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="88" height="88" rx="26" fill="#0b130d" stroke="url(#lg)" strokeWidth="3" />
      <path d="M33 70V28h30" stroke="url(#lg)" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M33 48h22" stroke="url(#lg)" strokeWidth="9" strokeLinecap="round" />
      <circle cx="68" cy="66" r="7" fill="url(#lg)" />
    </svg>
  )
}

export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`font-extrabold tracking-tight ${className}`}>
      Fit<span className="text-accent-ink">R</span>
    </span>
  )
}
