import React from "react";
const palettes = {
  Music: ["#202055", "#ff7854", "#ffb076"],
  Theatre: ["#8b1835", "#ffb5a6", "#ec4c47"],
  Sports: ["#114c42", "#dbfb74", "#45aa86"],
  Conference: ["#413388", "#f0e1ff", "#a094ff"],
};
export default function Poster({ event: e }) {
  const [bg, ink, accent] = palettes[e.category] || palettes.Conference;
  return (
    <svg
      viewBox="0 0 360 172"
      className="w-full"
      aria-hidden="true"
      style={{ background: bg }}
    >
      <g fill={ink}>
        {e.category === "Music" ? (
          Array.from({ length: 39 }, (_, i) => (
            <ellipse
              key={i}
              cx={180 + i * 2}
              cy={85 + Math.sin(i / 8) * 33}
              rx={50 + i * 1.8}
              ry={65 - i * 0.9}
              transform={"rotate(" + i * 3 + " 205 85)"}
              fill="none"
              stroke={i % 3 ? ink : accent}
              strokeWidth="2"
            />
          ))
        ) : e.category === "Theatre" ? (
          <>
            <circle cx="185" cy="88" r="79" />
            <path
              fill={bg}
              d="M114 43Q185 93 255 43Q258 147 185 157Q113 147 114 43"
            />
            <path d="M133 79l38 14q-29 14-38-14m104 0-38 14q29 14 38-14m-84 35q32 14 64 0-32 48-64 0" />
            {[0, 1, 2, 3].map((i) => (
              <path
                key={i}
                fill={accent}
                d={
                  "M" +
                  i * 14 +
                  " 0l80 172h-7L" +
                  (i * 14 - 7) +
                  " 0 M" +
                  (360 - i * 14) +
                  " 0l-80 172h7L" +
                  (367 - i * 14) +
                  " 0"
                }
              />
            ))}
          </>
        ) : e.category === "Sports" ? (
          <g transform="rotate(-28 180 86)">
            {[0, 1, 2, 3, 4].map((i) => (
              <rect
                key={i}
                x="-50"
                y={40 + i * 22}
                width="260"
                height="6"
                fill={accent}
              />
            ))}
            <circle cx="218" cy="86" r="77" />
            <path
              d="M170 20Q240 75 170 150M266 20Q196 75 266 150"
              stroke={bg}
              fill="none"
              strokeWidth="6"
            />
          </g>
        ) : (
          Array.from({ length: 12 }, (_, i) => (
            <rect
              key={i}
              x={60 + 12 * i}
              y="16"
              width="140"
              height="140"
              rx="28"
              transform={"rotate(" + i * 8 + " 180 86)"}
              fill={i % 2 ? accent : ink}
              stroke={bg}
              strokeWidth="3"
            />
          ))
        )}
      </g>
    </svg>
  );
}
