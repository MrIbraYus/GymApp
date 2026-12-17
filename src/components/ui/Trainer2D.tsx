import { motion, useReducedMotion } from 'framer-motion'

export type TrainerPose = 'standing' | 'greeting' | 'celebrating'

/**
 * Original static/2D trainer ("Coach Rio"). This is the permanent fallback for devices
 * that cannot render 3D; the Blender/GLB trainer replaces it in Milestone 3.
 */
export function Trainer2D({ pose = 'standing', size = 220 }: { pose?: TrainerPose; size?: number }) {
  const reduce = useReducedMotion()
  const armR = pose === 'standing' ? 0 : pose === 'greeting' ? -150 : -165
  const armL = pose === 'celebrating' ? 165 : 0
  const wave = pose === 'greeting' && !reduce
  return (
    <svg width={size} height={size * 1.15} viewBox="0 0 200 230" role="img" aria-label="Coach Rio, your trainer">
      <defs>
        <linearGradient id="shirt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b8f500" /><stop offset="1" stopColor="#5fd97f" /></linearGradient>
      </defs>
      <ellipse cx="100" cy="222" rx="52" ry="6" fill="#000" opacity=".25" />
      {/* legs */}
      <rect x="76" y="140" width="20" height="74" rx="10" fill="#17201a" />
      <rect x="104" y="140" width="20" height="74" rx="10" fill="#17201a" />
      <rect x="72" y="206" width="28" height="12" rx="6" fill="#f4f7f4" />
      <rect x="100" y="206" width="28" height="12" rx="6" fill="#f4f7f4" />
      {/* left arm */}
      <motion.g style={{ originX: '68px', originY: '84px' }} animate={{ rotate: armL }} transition={{ type: 'spring', stiffness: 80 }}>
        <rect x="52" y="82" width="18" height="58" rx="9" fill="#c98b64" />
      </motion.g>
      {/* torso */}
      <path d="M66 82h68l-6 66H72l-6-66Z" fill="url(#shirt)" />
      <path d="M72 148h56v8a6 6 0 0 1-6 6H78a6 6 0 0 1-6-6v-8Z" fill="#17201a" />
      {/* right arm */}
      <motion.g style={{ originX: '132px', originY: '84px' }}
        animate={{ rotate: wave ? [armR, armR + 18, armR] : armR }}
        transition={wave ? { repeat: Infinity, duration: 1 } : { type: 'spring', stiffness: 80 }}>
        <rect x="130" y="82" width="18" height="58" rx="9" fill="#c98b64" />
      </motion.g>
      {/* head */}
      <rect x="92" y="68" width="16" height="16" rx="6" fill="#c98b64" />
      <circle cx="100" cy="52" r="26" fill="#c98b64" />
      <path d="M74 50c0-18 12-26 26-26s26 8 26 26c-6-9-16-12-26-12s-20 3-26 12Z" fill="#1a1410" />
      <circle cx="91" cy="55" r="2.6" fill="#1a1410" /><circle cx="109" cy="55" r="2.6" fill="#1a1410" />
      <path d="M92 66c4 5 12 5 16 0" stroke="#1a1410" strokeWidth="2.6" strokeLinecap="round" fill="none" />
    </svg>
  )
}
