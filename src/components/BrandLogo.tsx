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
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="mwGoldGrad" x1="6" y1="6" x2="34" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF2C2" />
          <stop offset="50%" stopColor="#F5D076" />
          <stop offset="100%" stopColor="#C8922F" />
        </linearGradient>
      </defs>
      <circle cx="20" cy="20" r="18" stroke="url(#mwGoldGrad)" strokeWidth="1.25" strokeOpacity="0.4" />
      {/* Crescent moon */}
      <path
        d="M23.5 10.5C18.5 11.4 15 15.8 15.4 20.9C15.8 25.9 19.9 29.8 25 29.8C26.4 29.8 27.8 29.5 29 28.9C26.8 31.3 23.6 32.8 20.1 32.8C13.4 32.8 8 27.4 8 20.7C8 14 13.4 8.6 20.1 8.6C21.3 8.6 22.4 8.8 23.5 9.1V10.5Z"
        fill="url(#mwGoldGrad)"
      />
      {/* 4-point firework burst */}
      <path
        d="M27.5 7.5L28.6 11.4L32.5 12.5L28.6 13.6L27.5 17.5L26.4 13.6L22.5 12.5L26.4 11.4L27.5 7.5Z"
        fill="#FFF3C4"
      />
      {/* Tiny sparks */}
      <circle cx="31.5" cy="18.8" r="1.1" fill="#F5D076" />
      <circle cx="23.2" cy="19.5" r="0.9" fill="#FFF3C4" fillOpacity="0.85" />
    </svg>
  );
}
