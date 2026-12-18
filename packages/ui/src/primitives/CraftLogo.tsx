import React from 'react';

interface CraftHexLogoProps {
  size?: number;
  glow?: boolean;
  className?: string;
}

export const CraftHexLogo: React.FC<CraftHexLogoProps> = ({
  size = 28,
  glow = false,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 48 48"
    fill="none"
    aria-hidden="true"
    className={className}
    style={
      glow
        ? { filter: 'drop-shadow(0 0 12px rgba(212, 255, 0, 0.72))' }
        : undefined
    }
  >
    <path
      d="M36 14.5L24 7.5L10.5 15.25V32.75L24 40.5L36 33.5"
      stroke="#D4FF00"
      strokeWidth="4.5"
      strokeLinecap="square"
      strokeLinejoin="miter"
    />
    <path
      d="M31 18.5L24 14.5L16.5 18.8V29.2L24 33.5L31 29.5"
      stroke="#F2FF7A"
      strokeWidth="3"
      strokeLinecap="square"
      strokeLinejoin="miter"
    />
    <rect x="23" y="21.5" width="9" height="5" fill="#D4FF00" />
  </svg>
);

interface SparklineProps {
  data: number[];
  color: string;
}

export const Sparkline: React.FC<SparklineProps> = ({ data, color }) => {
  if (data.length < 2) return null;
  const width = 46;
  const height = 18;
  const max = Math.max(...data, 100);
  const min = Math.min(...data, 0);
  const range = Math.max(max - min, 1);

  const points = data
    .map((val, idx) => {
      const x = (idx / (data.length - 1)) * width;
      const y = height - ((val - min) / range) * (height - 4) - 2;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      fill="none"
      aria-hidden="true"
      className="shrink-0 overflow-visible"
    >
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ filter: `drop-shadow(0 0 4px ${color}80)` }}
      />
    </svg>
  );
};
