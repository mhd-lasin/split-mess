import React, { useId } from 'react';

interface BrandMarkProps {
  size?: number;
  className?: string;
  showShadow?: boolean;
}

/**
 * Split Mess bespoke app logo:
 * Signature cyan-to-royal-blue squircle housing a bold geometric "S"
 * cleanly split diagonally through the center to symbolize equal shared splits.
 */
export const BrandMark: React.FC<BrandMarkProps> = ({
  size = 48,
  className = '',
  showShadow = true,
}) => {
  const uid = useId().replace(/:/g, '');
  const bgGradId = `sm-bg-${uid}`;
  const sheenGradId = `sm-sheen-${uid}`;
  const strokeGradId = `sm-s-${uid}`;
  const maskId = `sm-mask-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${
        showShadow ? 'drop-shadow-[0_8px_18px_rgba(14,51,243,0.28)]' : ''
      } ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={bgGradId}
          x1="88"
          y1="6"
          x2="8"
          y2="92"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#2FDAFF" />
          <stop offset="48%" stopColor="#1262FB" />
          <stop offset="100%" stopColor="#0E33F3" />
        </linearGradient>
        <linearGradient
          id={sheenGradId}
          x1="14"
          y1="4"
          x2="66"
          y2="66"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <linearGradient
          id={strokeGradId}
          x1="30"
          y1="20"
          x2="66"
          y2="76"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E2F2FF" />
        </linearGradient>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="96" height="96">
          <rect x="0" y="0" width="96" height="96" fill="white" />
          <line x1="36" y1="55.5" x2="60" y2="40.5" stroke="black" strokeWidth="5.6" />
        </mask>
      </defs>

      <rect x="4" y="4" width="88" height="88" rx="24" fill={`url(#${bgGradId})`} />
      <rect
        x="4.75"
        y="4.75"
        width="86.5"
        height="86.5"
        rx="23.25"
        stroke={`url(#${sheenGradId})`}
        strokeWidth="1.5"
      />

      <path
        mask={`url(#${maskId})`}
        d="M62.5 31C60.4 25.8 54.8 23 47.2 23C37.2 23 30.8 28 30.8 35.2C30.8 42.2 36.8 45.6 48 48C59.2 50.4 65.2 53.8 65.2 60.8C65.2 68 58.8 73 48.8 73C41.2 73 35.6 70.2 33.5 65"
        stroke={`url(#${strokeGradId})`}
        strokeWidth="10.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
