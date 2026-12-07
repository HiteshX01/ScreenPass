import React from 'react'

const BrandLogo = ({ className = '' }) => {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width="32"
        height="32"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="spLogoGrad" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF7A91" />
            <stop offset="100%" stopColor="#F84565" />
          </linearGradient>
        </defs>
        <rect x="2" y="5" width="28" height="22" rx="6" fill="url(#spLogoGrad)" />
        <path
          d="M13 11.5L21 16L13 20.5V11.5Z"
          fill="white"
        />
      </svg>
      <span className="text-xl sm:text-2xl font-bold tracking-tight text-white">
        Screen<span className="text-primary">Pass</span>
      </span>
    </div>
  )
}

export default BrandLogo
