/** Small vector covers keep the launcher independent of the example bundles. */
export const featured = [
  ["home", "Smart home", "Controls"],
  ["portfolio", "Studio Nila", "Portfolio"],
  ["analytics", "Delivery analytics", "Dashboard"],
  ["blog", "Field Notes", "Blog"],
] as const;

type Cover =
  | (typeof featured)[number][0]
  | "dashboard"
  | "departures"
  | "music"
  | "projects"
  | "shop";
const colors = {
  projects: "#122624",
  shop: "#ce8b45",
  home: "#28231c",
  portfolio: "#344bcf",
  analytics: "#102124",
  blog: "#494c3d",
  dashboard: "#201830",
  departures: "#191b1d",
  music: "#5d2641",
};

export function ExampleArt({ id }: { id: Cover }) {
  return (
    <svg
      viewBox="0 0 360 208"
      width="360"
      height="208"
      aria-hidden="true"
      style={{ background: colors[id] }}
    >
      {id === "shop" && (
        <>
          <path d="M0 166H360V208H0Z" fill="#96532a" />
          <ellipse cx="156" cy="162" rx="54" ry="13" fill="#482716" />
          <ellipse cx="156" cy="158" rx="54" ry="13" fill="#ffce60" />
          <path
            d="M156 157V73a37 37 0 0 1 37-37h9"
            fill="none"
            stroke="#603a24"
            strokeWidth="10"
          />
          <path
            d="M170 85a48 48 0 0 1 96 0Z"
            fill="#ffcb55"
            stroke="#58351d"
            strokeWidth="3"
          />
          <ellipse
            cx="218"
            cy="85"
            rx="48"
            ry="10"
            fill="#fff0a5"
            stroke="#58351d"
            strokeWidth="3"
          />
          <path
            d="M198 105l-10 16m30-13v21m20-24 10 16"
            stroke="#ffe686"
            strokeWidth="4"
          />
        </>
      )}
      {id === "projects" && (
        <g>
          {["#ffc067", "#dbb6ff", "#94e1bd"].map((fill, i) => (
            <g key={fill} transform={`translate(${30 + i * 104} 33)`}>
              <path d="M0 0h92v6H0" fill={fill} />
              {Array.from({ length: [2, 3, 1][i] }, (_, j) => (
                <g key={j} transform={`translate(0 ${14 + 44 * j})`}>
                  <rect width="92" height="38" fill="#294440" />
                  <circle cx="14" cy="13" r="5" fill={fill} />
                  <path
                    stroke="#b9c7bb"
                    d="M26 13h51M26 22h32"
                    strokeWidth="2"
                  />
                </g>
              ))}
            </g>
          ))}
        </g>
      )}
      {id === "home" && (
        <>
          <path fill="#493724" d="M49 34h154v140H49zM203 104h108v70H203z" />
          <g fill="none" stroke="#f6c784" strokeWidth="2">
            <path d="M50 90V34h260v140H50v-50m152-90v41m0 24v75m0-70h37m23 0h48" />
            <path
              opacity=".6"
              d="M68 59h74v24H68zM68 85h24v27H68zM111 109h41v22h-41zM224 52h65v16h-65zM248 68v11h17V68M221 124h70v33h-70zM52 124a34 34 0 0 0 34-34H52"
            />
            {[
              [162, 63],
              [255, 140],
              [277, 83],
            ].map(([x, y], i) => (
              <g key={x} transform={`translate(${x} ${y})`}>
                <circle r="16" opacity=".35" />
                <circle r="10" opacity=".7" />
                <circle r="4" fill={i === 2 ? "none" : "#ffd888"} />
              </g>
            ))}
          </g>
        </>
      )}
      {id === "portfolio" && (
        <>
          <path
            d="M24 52H336 M24 156H336 M92 16V192 M268 16V192 M180 16V192"
            stroke="#7486ef"
            strokeDasharray="2 4"
          />
          <g fill="none" stroke="#edff98" strokeWidth="10">
            {[0, 1, 2, 3, 4].map((i) => (
              <path
                key={i}
                d={`M${36 + i * 14} 106a${72 - i * 14} ${72 - i * 14} 0 0 1 ${144 - i * 28} 0 M${180 + i * 14} 102a${72 - i * 14} ${72 - i * 14} 0 0 0 ${144 - i * 28} 0`}
              />
            ))}
          </g>
        </>
      )}
      {id === "blog" && (
        <>
          <circle cx="256" cy="55" r="32" fill="#efbc76" />
          <path
            d="M0 115L52 86v26l38-9V85h22v15l30-10V55h21v51l38 7V88h18v31l50 11V99h24v34l67 9v66H0"
            fill="#292a25"
          />
          <path d="M0 169L360 129v14L0 184" fill="#9d633d" />
          <path
            d="M0 177L360 136M42 173v35m64-42v42m71-51v51m68-59v59m65-66v66"
            stroke="#e8b979"
            strokeWidth="2"
          />
          <path d="M116 157v-17q0-6 6-7l66-7 15 10v11Z" fill="#ead9a9" />
          <path
            d="M126 140l62-7"
            stroke="#292a25"
            strokeWidth="5"
            strokeDasharray="8 4"
          />
        </>
      )}
      {id === "analytics" && (
        <>
          {[44, 84, 124, 164].map((y) => (
            <path
              key={y}
              d={`M26 ${y}h308`}
              stroke="#45605e"
              strokeDasharray="3 5"
            />
          ))}
          {[68, 84, 59, 110, 90, 138, 121].map((v, i) => (
            <rect
              key={i}
              x={38 + i * 43}
              y={176 - v}
              width="26"
              height={v}
              fill={i === 5 ? "#a0f9d5" : "#237667"}
            />
          ))}
          <path
            d="M51 86L94 71 137 101 180 46 223 68 266 19 309 37"
            stroke="#cefff2"
            strokeWidth="2"
            fill="none"
          />
          <circle cx="266" cy="19" r="5" fill="#cefff2" />
        </>
      )}
      {id === "dashboard" && (
        <>
          <path fill="#633ca1" d="M65 20h230v80H65z" />
          <path fill="#036c60" d="M65 106h112v82H65z" />
          <path fill="#92395e" d="M183 106h112v82H183z" />
          <g stroke="#e9defa" fill="none" strokeWidth="3">
            <circle cx="112" cy="60" r="22" />
            <path d="M112 44v17l12 5M159 52h105m-105 15h67M103 146l13 13 24-26M220 136h38m-38 11h38m-38 11h23" />
          </g>
        </>
      )}
      {id === "departures" && (
        <g fontFamily="monospace" fontSize="19" fill="#ffd177">
          {[
            "08:05   CPH   A04",
            "08:09   LIS   A08",
            "08:14   DUB   A12",
            "08:22   HEL   B03",
          ].map((line, i) => (
            <g key={i} transform={`translate(31 ${32 + i * 38})`}>
              {[...line].map((c, j) => (
                <g key={j}>
                  <rect fill="#2e3031" x={j * 17.5} width="16" height="31" />
                  <text x={j * 17.5 + 2} y="22">
                    {c}
                  </text>
                </g>
              ))}
            </g>
          ))}
        </g>
      )}
      {id === "music" && (
        <>
          <circle cx="233" cy="104" r="82" fill="#201420" />
          {[40, 48, 56, 64, 72].map((r) => (
            <circle
              cx="233"
              cy="104"
              key={r}
              r={r}
              fill="none"
              stroke="#73435c"
            />
          ))}
          <circle cx="233" cy="104" r="30" fill="#ffd8b7" />
          <circle cx="233" cy="104" r="5" fill="#201420" />
          <path fill="#ff825b" d="M46 22h164v164H46z" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <ellipse
              key={i}
              cx="128"
              cy="104"
              rx="39"
              ry="70"
              transform={`rotate(${i * 30} 128 104)`}
              fill="none"
              stroke="#391b36"
              strokeWidth="2"
            />
          ))}
        </>
      )}
    </svg>
  );
}
