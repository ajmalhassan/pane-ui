import { useId } from "react";
import Svg, {
  G,
  Path,
  Defs,
  Circle,
  LinearGradient,
  Stop,
} from "react-native-svg";

// Native rendering of the original Airwaves covers in examples/shared/airwaves.
export type Station = "coast" | "forest" | "train" | "orbit";

// Deterministic marks keep every copy of a cover identical through hydration.
const marks = (n: number, draw: (i: number) => React.ReactNode) =>
  Array.from({ length: n }, (_, i) => <G key={i}>{draw(i)}</G>);
const skies = {
  coast: ["#6838a4", "#fc6b69", "#ffd480", "#ec5470"],
  forest: ["#0b6876", "#69c7b2", "#ffecad", "#3fabb1"],
  train: ["#101568", "#2646cd", "#679efa", "#f88b89"],
  orbit: ["#160c38", "#59208e", "#b44096", "#ffc99b"],
};

export function Scene({ station }: { station: Station }) {
  const id = "sky" + useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <Svg
      accessible={false}
      width="100%"
      height="100%"
      viewBox="0 0 300 240"
      preserveAspectRatio="xMidYMid slice"
    >
      <Defs>
        <LinearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%">
          {skies[station].map((color, i) => (
            <Stop key={i} offset={[0, 0.38, 0.6, 1][i]} stopColor={color} />
          ))}
        </LinearGradient>
      </Defs>
      <Path fill={`url(#${id})`} d="M0 0h300v240H0z" />
      {station === "coast" ? (
        <Coast />
      ) : station === "forest" ? (
        <Forest />
      ) : station === "train" ? (
        <Train />
      ) : (
        <Orbit />
      )}
    </Svg>
  );
}

function Coast() {
  return (
    <>
      <Circle cx="123" cy="113" r="51" fill="#ffb563" opacity=".3" />
      <Circle cx="123" cy="113" r="42" fill="#fff3ae" />
      <Path
        fill="#ffab80"
        d="M0 91h79l24 3H0M174 76h126v5h-85l-7-2h-53M62 114h82l-34 2H49"
      />
      <Path
        d="M0 108l34 17 20-3 28 12 27 7H0M300 92l-48 33-26-3-12 6-41 14h127"
        fill="#b55186"
      />
      <Path fill="#532973" d="M0 120l87 22H0m300-32-82 19-23 10-35 5h140" />
      <Path fill="#492675" d="M0 141h300v110H0z" />
      <Path fill="#ff6171" d="M0 141h300v6l-97 2-32 9-37 5-134-9z" />
      {marks(60, (i) => (
        <Path
          fill={i % 3 === 1 ? "#ff8a63" : "#ffdf90"}
          d={`M${123 + Math.sin(13 * i) * (10 + i * 0.4)} ${142 + i * 1.1}h${(65 - i) * (i % 2 ? -0.68 : 0.66)}v1.5h-17z`}
        />
      ))}
      <Path
        fill="#241748"
        d="M300 113l-26 4-17 13-39-2-24 17-10 2-9 9h28l11 4 31 4-38 4-25 12-43 15-34 21L0 194v50h300z"
      />
      <Path
        fill="#10102f"
        d="M300 133l-20 17-9 27-30 6-20 19-35 9-15 28h129M0 164l42 10 4 9 24 4 23 23 42 31H0"
      />
      <G transform="translate(218 73)">
        <Path
          fill="#211639"
          d="M-8 62l4-48h-3v-3h2V3h-2L0-2l7 5H5v8h2v3H4l8 48zM0-9v9h1v-9"
        />
        <Path fill="#ffd4ad" d="M-4 15h4v16h-5m-1 10h6v17h-8" />
        <Path fill="#ffffc8" d="M-3 4h6v6h-6z" />
        <Path fill="#ffefa5" opacity=".35" d="M-3 4v6l-78 8z" />
      </G>
      <Path
        fill="none"
        stroke="#39184e"
        strokeWidth="1.6"
        d="M53 58q6 0 9 4 2-6 9-7m2-9q4-1 7 2 2-4 6-5m78 10q5 0 7 3 1-4 6-5"
      />
    </>
  );
}

function Forest() {
  return (
    <>
      <Path
        d="M0 96L57 61l16 7 37-27 28 32 34-19 39 34 35-36 54 24v109H0"
        fill="#409d9a"
      />
      <Path d="M0 76l51 10 27-4 74 32 53-23 26-4 69-45v117H0" fill="#72c5af" />
      <Path d="M0 58l59 48 18-2 103 46 91-52 29-4v114H0" fill="#267c78" />
      <Path d="M0 130l116 19 120-52 64-11v140H0" fill="#104f54" />
      {["#196461", "#103f46", "#082d37"].map((fill, index) => (
        <G fill={fill} key={fill}>
          {marks(28, (i) => {
            const x = i * 11,
              y = 155 + index * 32 - Math.abs(x - 145) * 0.34;
            const height = 18 + ((i * 17) % 29) + index * 7;
            return (
              <Path
                transform={`translate(${x} ${y}) scale(${height / 50})`}
                d="M0-50l-7 22h3l-7 13h4l-8 18h30L7-15h4L4-28h3z"
              />
            );
          })}
        </G>
      ))}
      <Path fill="#082d37" d="M0 159l105 34 104-14 91-39v100H0" />
      <Path fill="#07222f" d="M115 188v-33l38-20h31l24 25v28z" />
      <Path fill="#bd5744" d="M115 156h40l26-24h-44z" />
      <Path
        fill="#ffb24c"
        d="M124 164h9v12h-9zm15 0h9v12h-9zm34-6h8v13h-8zm11 0h8v13h-8z"
      />
      <Path fill="#fcd17a" d="M168 144l14-13 22 24-23-18z" />
      <Path fill="#001f2b" d="M0 202l167-19 133 10v47H0" />
      {marks(67, (i) => (
        <Path
          stroke="#e1ffe6"
          opacity=".38"
          d={`M${(i * 97) % 301} ${(i * 39) % 213}l-3 10`}
        />
      ))}
    </>
  );
}

function Stars() {
  return (
    <G fill="#ffeed5">
      {marks(78, (i) => (
        <Circle
          cx={(i * 53) % 291}
          cy={(i * i * 37) % 144}
          r={i % 9 === 0 ? 1.3 : 0.55}
        />
      ))}
    </G>
  );
}

function Train() {
  return (
    <>
      <Stars />
      <Circle cx="190" cy="57" r="22" fill="#ffdfb4" />
      {marks(21, (i) => (
        <G transform={`translate(${i * 15} ${130 - ((i * 19) % 57)})`}>
          <Path
            fill={i % 2 ? "#182273" : "#243892"}
            d="M0 0h17v90H0zM5 0v-6h3v6"
          />
          {marks(5, (j) => (
            <Path
              fill={j % 2 ? "#ffc086" : "#799ae8"}
              d={`M${(j * i) % 10} ${5 + j * 6}h4v2h-4`}
            />
          ))}
        </G>
      ))}
      <G transform="rotate(-7 150 134)">
        <Path
          stroke="#11134c"
          fill="none"
          strokeWidth="2"
          d="M47 182V76h-8m8 0h38m139 97V72h38M0 77q146 25 300-6M0 100q130 5 300-8"
        />
        <Path fill="#ff7855" d="M0 106h207q26 0 38 28H0z" />
        <Path fill="#fcdaaf" d="M0 112h213l17 12H0" />
        {marks(14, (i) => (
          <Path d={`M${i * 15} 112h4v12h-4z`} fill="#401f4d" />
        ))}
        <Path
          fill="#141245"
          d="M215 111h10l13 12h-11zM0 134h300v16H0zM60 144h18v103H60m149-103h18v103h-18z"
        />
        <Path fill="#ffffdb" d="M234 127h7l2 4h-9z" />
        <Path fill="#ffb263" opacity=".4" d="M242 127l58-4v12l-58-4z" />
      </G>
      <Path fill="#0e0b36" d="M0 218l65-22 39 18 104-19 35-23 57-12v80H0" />
    </>
  );
}

function Orbit() {
  return (
    <>
      <Stars />
      <G transform="rotate(-24 148 107)">
        <Circle cx="148" cy="107" r="65" fill="#ffb388" />
        <Circle cx="140" cy="110" r="62" fill="#471577" />
        <Path
          d="M86 90A65 65 0 0 1 213 107l-6 27q-3-75-121-44"
          fill="#ee6793"
        />
        <Path
          d="M83 104C38 110-21 124 147 124s106-14 66-20"
          stroke="#ffb594"
          strokeWidth="7"
          fill="none"
        />
        <Path
          d="M83 97C-13 113 6 135 147 135s163-22 66-38"
          stroke="#fffbbb"
          fill="none"
        />
      </G>
      <Circle cx="74" cy="60" r="9" fill="#ffccb4" />
      <Path fill="#5a1d67" d="M0 179l95 15 58-12 29 4 59-22 59 14v62H0" />
      <Path fill="#210f41" d="M0 170l52 13 42 23 44-5 33 7 77-21 52 16v37H0" />
    </>
  );
}
