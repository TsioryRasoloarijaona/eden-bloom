/** Le X croisé : un trait par société. sombre : posé sur le bleu nuit. */
export function Logo({ sombre = false, className = '' }: { sombre?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 108.5 100" aria-hidden="true" className={`shrink-0 ${className}`}>
      <path
        className={sombre ? 'fill-white' : 'fill-nuit'}
        d="M0.00 0.00 37.69 0.00 63.89 37.02 58.12 45.17 33.05 9.74 18.43 9.74 37.99 37.38 32.22 45.53ZM0.00 100.00 45.09 36.29 50.85 44.44 18.43 90.26 33.05 90.26 45.38 72.83 51.15 80.98 37.69 100.00Z"
      />
      <path
        className={sombre ? 'fill-[#5cb585]' : 'fill-[#21774a]'}
        d="M18.43 9.74 33.05 9.74 45.30 27.05 37.99 37.38ZM50.85 44.44 54.74 49.94 41.97 68.00 45.38 72.83 33.05 90.26 18.43 90.26Z"
      />
      <path
        className={sombre ? 'fill-[#8fb4e6]' : 'fill-action'}
        d="M70.77 0.00 108.46 0.00 63.33 63.77 57.56 55.62 90.03 9.74 75.41 9.74 63.08 27.17 57.31 19.02ZM108.46 100.00 70.77 100.00 45.04 63.65 50.81 55.50 75.41 90.26 90.03 90.26 70.43 62.56 76.20 54.41Z"
      />
    </svg>
  )
}
