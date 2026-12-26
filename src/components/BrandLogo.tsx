import React from "react";

interface BrandLogoProps {
  className?: string;
}

export function BrandLogo({ className = "h-8 w-8" }: BrandLogoProps) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`drop-shadow-[0_0_10px_rgba(168,85,247,0.45)] ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="mwAuroraGrad" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E0F2FE" />
          <stop offset="48%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#A855F7" />
        </linearGradient>
        <linearGradient id="mwRingGrad" x1="2" y1="2" x2="38" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C084FC" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#00D4FF" stopOpacity="0.65" />
        </linearGradient>
      </defs>
      <circle cx="20" cy="20" r="18" stroke="url(#mwRingGrad)" strokeWidth="1.35" />
      <circle cx="20" cy="20" r="15.5" fill="rgba(124, 58, 237, 0.14)" />
      {/* Crescent moon */}
      <path
        d="M23.5 10.5C18.5 11.4 15 15.8 15.4 20.9C15.8 25.9 19.9 29.8 25 29.8C26.4 29.8 27.8 29.5 29 28.9C26.8 31.3 23.6 32.8 20.1 32.8C13.4 32.8 8 27.4 8 20.7C8 14 13.4 8.6 20.1 8.6C21.3 8.6 22.4 8.8 23.5 9.1V10.5Z"
        fill="url(#mwAuroraGrad)"
      />
      {/* 4-point electric starburst */}
      <path
        d="M27.5 7.5L28.6 11.4L32.5 12.5L28.6 13.6L27.5 17.5L26.4 13.6L22.5 12.5L26.4 11.4L27.5 7.5Z"
        fill="#E0F2FE"
      />
      {/* Tiny glowing sparks */}
      <circle cx="31.5" cy="18.8" r="1.2" fill="#38BDF8" />
      <circle cx="23.2" cy="19.5" r="0.95" fill="#C084FC" fillOpacity="0.95" />
    </svg>
  );
}
