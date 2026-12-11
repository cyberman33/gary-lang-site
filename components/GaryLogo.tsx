export function GaryLogo({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient id="garyg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8ec7ff" />
          <stop offset="1" stopColor="#2f8bff" />
        </linearGradient>
        <linearGradient id="garyg2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#57a9ff" />
          <stop offset="1" stopColor="#1a6fe0" />
        </linearGradient>
      </defs>
      {/* ears — blue */}
      <polygon points="9,5 30,23 13,35" fill="url(#garyg)" />
      <polygon points="55,5 34,23 51,35" fill="url(#garyg)" />
      {/* inner ears — black */}
      <polygon points="15,12 25,21 17,27" fill="#0b1420" />
      <polygon points="49,12 39,21 47,27" fill="#0b1420" />
      {/* face — blue */}
      <polygon points="13,24 51,24 32,52" fill="url(#garyg2)" />
      {/* muzzle — black */}
      <polygon points="23,36 41,36 32,52" fill="#0c1118" />
      <polygon points="29,44 35,44 32,50" fill="#05080d" />
    </svg>
  );
}
