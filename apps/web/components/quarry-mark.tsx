export function QuarryMark({ size = 44 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label="Quarry"
    >
      <defs>
        <linearGradient id="quarry-stone" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f2b27e" />
          <stop offset="1" stopColor="#c97848" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="14" fill="#0b0c0e" />
      <path
        d="M32 7 55 19.5v25L32 57 9 44.5v-25Z"
        fill="none"
        stroke="#2a2420"
        strokeWidth="2"
      />
      <path d="M32 7 55 19.5 32 32 9 19.5Z" fill="#1b1714" />
      <path d="M55 19.5v25L32 57V32Z" fill="#141110" />
      <path d="M9 19.5 32 32v25L9 44.5Z" fill="#201a16" />
      <path d="M32 7 44 13.5 32 20 20 13.5Z" fill="url(#quarry-stone)" />
      <circle cx="32" cy="26" r="3.2" fill="#0b0c0e" />
      <circle cx="32" cy="26" r="1.6" fill="#f2b27e" />
      <path
        d="M41 42.5 46 39.5"
        stroke="#c97848"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
