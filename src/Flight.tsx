// Folded paper plane and its flight path, shared by the careers and account pages.
export function Flight() {
  return (
    <svg className="flight" viewBox="0 0 630 480" aria-hidden="true" fill="none">
      <defs>
        <linearGradient id="wing" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#fff" />
          <stop offset=".58" stopColor="#9df6ff" />
          <stop offset="1" stopColor="#27bafa" />
        </linearGradient>
        <linearGradient id="fold" x1="0" x2=".8" y1=".6" y2=".3">
          <stop stopColor="#2573fb" />
          <stop offset="1" stopColor="#003a9f" />
        </linearGradient>
        <linearGradient id="blueWing" x1=".1" y1=".9" x2=".9" y2=".2">
          <stop stopColor="#0080ff" />
          <stop offset=".54" stopColor="#15d6ff" />
          <stop offset="1" stopColor="#c5ffff" />
        </linearGradient>
        <pattern id="points" width="25" height="25" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.1" fill="#98efff" opacity=".42" />
        </pattern>
      </defs>
      <circle cx="347" cy="229" r="217" fill="url(#points)" />
      {[145, 203, 263].map((r) => (
        <circle key={r} cx="347" cy="229" r={r} stroke="#7ceaff" opacity=".18" />
      ))}
      <path
        d="M-20 428 C178 433 199 294 130 312 S82 470 302 270"
        stroke="#a2f6ff"
        strokeWidth="2.5"
        strokeDasharray="5 10"
        strokeLinecap="round"
      />
      <g className="plane" strokeLinejoin="round">
        <path d="M109 185L541 63L282 239Z" fill="url(#wing)" />
        <path d="M282 239L541 63L306 351Z" fill="url(#fold)" />
        <path d="M306 351L338 266L416 286Z" fill="#83edff" />
        <path d="M338 266L541 63L462 378Z" fill="url(#blueWing)" />
        <path d="M109 185L541 63L338 266" stroke="white" opacity=".72" strokeWidth="1.7" />
      </g>
      {[
        [138, 102, 1],
        [561, 278, 0.65],
        [236, 402, 0.5],
        [390, 55, 0.48],
      ].map(([x, y, s]) => (
        <path
          key={x}
          transform={"translate(" + x + " " + y + ") scale(" + s + ")"}
          fill="#b7faff"
          d="M0 -23 Q2 -2 22 0 Q2 2 0 23 Q-2 2 -22 0 Q-2 -2 0 -23"
        />
      ))}
    </svg>
  );
}
