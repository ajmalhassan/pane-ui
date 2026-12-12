const colours = [
  ["#ff654c", "#ffdfa6", "#77163d", "#2d1136"],
  ["#7432ce", "#ffd4eb", "#ff5cc9", "#1a113c"],
  ["#9edaea", "#fff083", "#2973d9", "#17215b"],
  ["#281c60", "#ff96cd", "#7254ff", "#100b25"],
  ["#06acaa", "#fefbb9", "#02668a", "#0c2f58"],
  ["#f7b948", "#fff3cf", "#ec5838", "#74283a"],
];
const motifs = [0, 1, 2, 3, 4, 5, 2, 3, 1, 5, 0, 4, 5, 0, 2, 4, 1, 3];

export function Poster({ index }: { index: number }) {
  const [sky, sun, mid, ink] = colours[(index + Math.floor(index / 6) * 2) % 6];
  const repeat = (n: number, draw: (i: number) => React.ReactNode) =>
    Array.from({ length: n }, (_, i) => draw(i));
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 360 190"
      preserveAspectRatio="xMidYMid slice"
      width="100%"
      height="100%"
    >
      <rect width="360" height="190" fill={sky} />
      {
        [
          <g>
            <circle cx="222" cy="95" r="78" fill={sun} />
            <path fill={mid} d="M0 45 197 117H0ZM360 68 201 117H360Z" />
            <path fill={ink} d="M0 81 153 117H0ZM360 93 249 117H360Z" />
            {repeat(9, (i) => (
              <rect
                key={i}
                y={117 + i * 9}
                width="360"
                height={2 + i * 0.85}
                fill={mid}
              />
            ))}
            {repeat(7, (i) => (
              <rect
                key={i}
                x={156 + i * 7 + (i % 2) * 11}
                y={117 + i * 9}
                width={136 - i * 14}
                height={3 + i * 0.65}
                fill={sun}
              />
            ))}
            <path
              d="M90 138h100l-14 9h-76zm10-4v-10h40v-6h16v6h10v10zM151 118v-15h2v15z"
              fill={ink}
            />
            <path
              stroke={ink}
              strokeWidth="2"
              fill="none"
              d="M140 39q6 0 10 6q3-6 10-6m-52 10q4 0 7 4q2-4 7-4"
            />
          </g>,
          <g>
            {repeat(18, (i) => (
              <circle
                key={i}
                cx="180"
                cy="95"
                r={20 + i * 11}
                fill="none"
                stroke={mid}
                strokeWidth="5"
              />
            ))}
            <path d="M42 95Q180 -42 318 95Q180 232 42 95Z" fill={ink} />
            <path d="M66 95Q180 -10 294 95Q180 200 66 95Z" fill={sun} />
            <circle cx="180" cy="95" r="52" fill={sky} />
            <circle cx="180" cy="95" r="32" fill={ink} />
            <circle cx="201" cy="76" r="13" fill={sun} />
          </g>,
          <g>
            <circle cx="189" cy="73" r="43" fill={sun} />
            {repeat(6, (i) => (
              <path
                key={i}
                fill={mid}
                d={`M${i * 70 - 18} 190v-${i % 2 ? 92 : 69}l60 -18v140Z`}
              />
            ))}
            {[0, 1].map((i) => (
              <g key={i} transform={i ? "translate(360 20) scale(-1 1)" : ""}>
                <path fill={ink} d="M0 0 82 57V220H0ZM93 94 146 118V220H93Z" />
                {repeat(7, (j) => (
                  <path
                    key={j}
                    stroke={j === 3 ? sun : mid}
                    strokeWidth="5"
                    d={`M2 ${22 + j * 24}l69 ${44 - j * 7}`}
                  />
                ))}
              </g>
            ))}
            <path d="M135 190 177 140H203L242 190Z" fill={sun} />
          </g>,
          <g transform="translate(180 95) rotate(-22)">
            {repeat(38, (i) => (
              <circle
                key={i}
                cx={((i * 101) % 372) - 186}
                cy={((i * 159) % 306) - 153}
                r={(i % 3) + 0.3}
                fill={sun}
              />
            ))}
            <circle r="84" fill={sun} />
            <circle cx="-17" cy="9" r="75" fill={mid} />
            <circle cx="-35" cy="13" r="57" fill={ink} />
            <path
              d="M-78 -13C-240 -9 -165 38 0 38S240 -9 78 -13C163 -5 148 16 0 16S-163 -5 -78 -13"
              fill={sun}
            />
            <circle cx="116" cy="69" r="13" fill={sun} />
          </g>,
          <g>
            <circle cx="113" cy="78" r="58" fill={sun} />
            {repeat(10, (i) => (
              <path
                key={i}
                fill={[mid, sky, ink][i % 3]}
                d={`M-30 ${71 + i * 15}q60 -44 120 0t120 0t120 0t120 0v100h-480Z`}
              />
            ))}
            <path d="M200 79 260 28 235 79Z" fill={ink} />
          </g>,
          <g>
            <circle cx="174" cy="69" r="53" fill={sun} />
            <path d="M-20 190 73 64 129 120 209 18 369 190" fill={mid} />
            <path d="M209 18 157 84 192 67 200 88 219 57 263 76Z" fill={sun} />
            <path
              d="M0 84 99 173 140 115 206 178 326 55 360 100V190H0Z"
              fill={ink}
            />
            <path d="M196 190 326 55 279 150Z" fill={sky} />
          </g>,
        ][motifs[index]]
      }
    </svg>
  );
}

export function Mark() {
  return (
    <svg
      width="46"
      height="30"
      viewBox="0 0 46 30"
      aria-hidden="true"
      fill="currentColor"
    >
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          d="M0 0 20 15 0 30Z"
          transform={`translate(${i * 13})`}
          opacity={0.4 + i * 0.3}
        />
      ))}
    </svg>
  );
}
