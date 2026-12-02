import React, { useId } from 'react';

interface StarkBrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
  align?: 'left' | 'center';
}

export const StarkBrandLogo: React.FC<StarkBrandLogoProps> = ({
  size = 'md',
  showSubtitle = false,
  align = 'left',
}) => {
  const uid = useId().replace(/:/g, '');
  const swooshGradId = `starkSwooshGrad-${uid}`;
  const industriesGradId = `starkIndGrad-${uid}`;

  const logoSizeClass =
    size === 'lg'
      ? 'w-[248px] sm:w-[276px] h-auto'
      : size === 'sm'
      ? 'w-[104px] sm:w-[112px] h-auto'
      : 'w-[164px] sm:w-[180px] h-auto';

  return (
    <div
      className={`inline-flex flex-col shrink-0 ${
        align === 'center' ? 'items-center text-center' : 'items-start text-left'
      }`}
    >
      <svg
        viewBox="0 0 260 112"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${logoSizeClass} shrink-0`}
        role="img"
        aria-label="STARK Industries"
      >
        <defs>
          <linearGradient
            id={swooshGradId}
            x1="4"
            y1="14"
            x2="246"
            y2="48"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="48%" stopColor="#4F46E5" />
            <stop offset="100%" stopColor="#312E81" />
          </linearGradient>
          <linearGradient
            id={industriesGradId}
            x1="8"
            y1="82"
            x2="188"
            y2="82"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#312E81" />
            <stop offset="65%" stopColor="#4F46E5" />
            <stop offset="100%" stopColor="#0284C7" />
          </linearGradient>
        </defs>

        {/* Tapered Wing/Chevron Swoosh matching uploaded STARK Industries emblem */}
        <path
          d="M 4 14 L 253.5 2 Q 216 56 167 107 Q 198 64 223 18 Q 135 16 4 14 Z"
          fill={`url(#${swooshGradId})`}
        />

        {/* STARK Wordmark in Dark Slate (#0F172A) */}
        <g transform="translate(26, 25) skewX(-15)" fill="#0F172A">
          {/* S */}
          <path d="M 25.5 7.5 C 23 3.2 19 0 13.5 0 C 6 0 1.5 4.2 1.5 10.2 C 1.5 16.5 6.2 19.2 13.2 21.4 C 18.2 23 20.2 24.4 20.2 27.6 C 20.2 30.8 17.4 32.8 13.0 32.8 C 8.4 32.8 4.8 30.8 2.4 27.8 L 0 33.8 C 2.8 37.2 7.4 39.4 13.2 39.4 C 21.6 39.4 27.6 34.8 27.6 27.4 C 27.6 20.8 22.8 17.8 15.6 15.5 C 10.6 13.9 8.8 12.6 8.8 9.8 C 8.8 7.2 11.0 5.8 14.4 5.8 C 17.8 5.8 20.6 7.4 22.4 10.2 L 25.5 7.5 Z" />
          {/* T */}
          <path d="M 29.2 0.5 H 58.2 V 7.2 H 47.5 V 39 H 39.9 V 7.2 H 29.2 Z" />
          {/* A */}
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M 73.2 0.5 H 81.2 L 94.2 39 H 86.0 L 83.2 30.2 H 71.0 L 68.2 39 H 60.0 L 73.2 0.5 Z M 77.2 9.4 L 72.9 23.8 H 81.3 L 77.2 9.4 Z"
          />
          {/* R */}
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M 99 0.5 H 115.5 C 124.5 0.5 129.5 5.0 129.5 12.0 C 129.5 17.4 126.4 21.2 121.0 22.8 L 130.5 39 H 121.7 L 113.2 23.8 H 106.6 V 39 H 99 V 0.5 Z M 106.6 6.8 V 17.8 H 114.8 C 119.4 17.8 121.8 15.6 121.8 12.2 C 121.8 8.8 119.4 6.8 114.8 6.8 H 106.6 Z"
          />
          {/* K */}
          <path d="M 136 0.5 H 143.6 V 17.5 L 158.8 0.5 H 168.2 L 152.8 17.8 L 168.8 39 H 159.2 L 147.2 22.4 L 143.6 26.2 V 39 H 136 V 0.5 Z" />
        </g>

        {/* INDUSTRIES Sub-wordmark in Indigo-Cyan */}
        <g transform="translate(10, 73) skewX(-15)" fill={`url(#${industriesGradId})`}>
          {/* I */}
          <path d="M 0 0 H 4.2 V 20 H 0 Z" />
          {/* N */}
          <path d="M 9 0 H 12.9 L 20.5 12.8 V 0 H 24.3 V 20 H 20.4 L 12.8 7.0 V 20 H 9 Z" />
          {/* D */}
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M 29.2 0 H 36.2 C 41.4 0 44.4 3.8 44.4 10 C 44.4 16.2 41.4 20 36.2 20 H 29.2 V 0 Z M 33.0 3.4 V 16.6 H 36.0 C 39.0 16.6 40.5 14.3 40.5 10 C 40.5 5.7 39.0 3.4 36.0 3.4 H 33.0 Z"
          />
          {/* U */}
          <path d="M 49.0 0 H 52.8 V 12.2 C 52.8 15.2 54.1 16.7 56.2 16.7 C 58.3 16.7 59.6 15.2 59.6 12.2 V 0 H 63.4 V 12.4 C 63.4 17.4 60.7 20.3 56.2 20.3 C 51.7 20.3 49.0 17.4 49.0 12.4 V 0 Z" />
          {/* S */}
          <path d="M 80.5 3.7 C 79.3 1.6 77.3 0 74.5 0 C 70.7 0 68.5 2.1 68.5 5.2 C 68.5 8.4 70.8 9.8 74.4 10.9 C 76.9 11.7 77.9 12.4 77.9 14.0 C 77.9 15.6 76.5 16.7 74.3 16.7 C 72.0 16.7 70.2 15.6 69.0 14.1 L 67.7 17.2 C 69.1 19.0 71.4 20.2 74.4 20.2 C 78.7 20.2 81.7 17.8 81.7 13.9 C 81.7 10.5 79.3 9.0 75.6 7.8 C 73.1 7.0 72.2 6.3 72.2 4.9 C 72.2 3.6 73.3 2.9 75.0 2.9 C 76.7 2.9 78.1 3.7 79.0 5.1 L 80.5 3.7 Z" />
          {/* T */}
          <path d="M 82.8 0 H 97.0 V 3.5 H 91.8 V 20 H 88.0 V 3.5 H 82.8 Z" />
          {/* R */}
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M 101.4 0 H 109.6 C 114.0 0 116.5 2.3 116.5 5.9 C 116.5 8.6 115.0 10.6 112.3 11.4 L 117.0 20 H 112.7 L 108.5 12.0 H 105.2 V 20 H 101.4 V 0 Z M 105.2 3.3 V 8.8 H 109.2 C 111.5 8.8 112.7 7.7 112.7 6.0 C 112.7 4.3 111.5 3.3 109.2 3.3 H 105.2 Z"
          />
          {/* I */}
          <path d="M 121.6 0 H 125.8 V 20 H 121.6 Z" />
          {/* E */}
          <path d="M 130.8 0 H 143.4 V 3.5 H 134.6 V 8.2 H 142.0 V 11.6 H 134.6 V 16.5 H 143.8 V 20 H 130.8 V 0 Z" />
          {/* S */}
          <path d="M 161.0 3.7 C 159.8 1.6 157.8 0 155.0 0 C 151.2 0 149.0 2.1 149.0 5.2 C 149.0 8.4 151.3 9.8 154.9 10.9 C 157.4 11.7 158.4 12.4 158.4 14.0 C 158.4 15.6 157.0 16.7 154.8 16.7 C 152.5 16.7 150.7 15.6 149.5 14.1 L 148.2 17.2 C 149.6 19.0 151.9 20.2 154.9 20.2 C 159.2 20.2 162.2 17.8 162.2 13.9 C 162.2 10.5 159.8 9.0 156.1 7.8 C 153.6 7.0 152.7 6.3 152.7 4.9 C 152.7 3.6 153.8 2.9 155.5 2.9 C 157.2 2.9 158.6 3.7 159.5 5.1 L 161.0 3.7 Z" />
        </g>
      </svg>

      {showSubtitle && (
        <p className="mt-2 font-tech text-xs font-semibold tracking-[0.18em] text-slate-500 uppercase whitespace-nowrap">
          Human Resource Management
        </p>
      )}
    </div>
  );
};
