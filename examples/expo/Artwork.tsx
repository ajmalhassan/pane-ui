// Native SVG versions of the Start artwork in examples/shared/start.
import Svg, {
  Path,
  G,
  Rect,
  Circle,
  Ellipse,
  Text as SvgText,
} from "react-native-svg";
export const mark = "M3 0h20v17H9v8H3V0Zm6 6v5h8V6H9Z";
export const github =
  "M12 .6a11.7 11.7 0 0 0-3.7 22.8c.6.1.8-.3.8-.6v-2.3c-3.3.7-4-1.4-4-1.4-.5-1.4-1.3-1.8-1.3-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.3-3.2-.2-.3-.6-1.5.1-3.2 0 0 1-.3 3.3 1.2a11 11 0 0 1 6 0C17.5 4.6 18.5 5 18.5 5c.7 1.7.3 2.9.1 3.2.8.8 1.3 1.9 1.3 3.2 0 4.6-2.8 5.6-5.5 5.9.5.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A11.7 11.7 0 0 0 12 .6Z";
export function Glyph({
  name,
  size = 44,
}: {
  name:
    | "messaging"
    | "mail"
    | "people"
    | "arrow"
    | "code"
    | "photo"
    | "music"
    | "sun"
    | "examples"
    | "accessibility"
    | "motion"
    | "buttons"
    | "book"
    | "components"
    | "palette";
  size?: number;
}) {
  const paths = {
    messaging: (
      <Path
        fill="white"
        fillRule="evenodd"
        d="M3 5H45V36H21L11 45V36H3ZM16 13v5h3v-5ZM29 13v5h3v-5ZM13 23q11 13 22 0l-2-2q-9 10-18 0Z"
      />
    ),
    mail: (
      <>
        <Rect x="4" y="9" width="40" height="29" />
        <Path d="m5 10 19 16 19-16" />
      </>
    ),
    people: (
      <>
        <Circle cx="17" cy="16" r="7" />
        <Circle cx="34" cy="18" r="5" />
        <Path d="M4 40v-7c0-7 26-7 26 0v7M32 28c8-1 12 2 12 6v6" />
      </>
    ),
    arrow: <Path d="M8 24h32M27 11l13 13-13 13" />,
    code: (
      <>
        <Path d="m17 12-12 12 12 12m14-24 12 12-12 12M27 6l-6 36" />
      </>
    ),
    photo: (
      <>
        <Rect x="5" y="7" width="38" height="34" />
        <Circle cx="32" cy="17" r="4" />
        <Path d="m5 34 12-13 12 13 7-6 7 7" />
      </>
    ),
    music: (
      <>
        <Path d="M19 34V10l21-4v24M19 16l21-4" />
        <Ellipse cx="12" cy="35" rx="7" ry="5" />
        <Ellipse cx="33" cy="31" rx="7" ry="5" />
      </>
    ),
    sun: (
      <>
        <Circle cx="24" cy="24" r="9" />
        <Path d="M24 2v7m0 30v7M2 24h7m30 0h7M8 8l5 5m22 22 5 5M8 40l5-5m22-22 5-5" />
      </>
    ),

    examples: (
      <G fill="white" fillRule="evenodd">
        <Path d="M4 6h40v29H4zM7 12v20h34V12zM7 38h34v3H7z" />
        <Path d="m21 15 2 2-5 5 5 5-2 2-7-7zm6 0 7 7-7 7-2-2 5-5-5-5z" />
      </G>
    ),
    accessibility: (
      <G fill="white">
        <Circle cx="24" cy="9" r="5" />
        <Path d="M5 13c14 5 24 5 38 0l1 4-15 5v7l6 14h-6l-5-11-5 11h-6l6-14v-7L4 17z" />
      </G>
    ),
    motion: (
      <G fill="white">
        <Path d="m5 9 17 15L5 39z" opacity=".5" />
        <Path d="m18 9 17 15-17 15z" opacity=".8" />
        <Path d="m29 9 17 15-17 15z" />
      </G>
    ),
    buttons: (
      <Path
        fill="white"
        fillRule="evenodd"
        d="M3 6h42v23H34v-3h8V9H6v17h8v3H3zM18 15l19 12-8 2 6 11-5 3-6-12-6 6z"
      />
    ),
    book: (
      <Path
        fill="white"
        fillRule="evenodd"
        d="M2 8q10-4 20 1v32Q12 36 2 40zm44 0q-10-4-20 1v32q10-5 20-1zM6 13q6-2 12 1v2q-6-3-12-1zm0 6q6-2 12 1v2q-6-3-12-1zm0 6q6-2 12 1v2q-6-3-12-1zm24-11q6-3 12-1v2q-6-2-12 1zm0 6q6-3 12-1v2q-6-2-12 1zm0 6q6-3 12-1v2q-6-2-12 1z"
      />
    ),
    components: (
      <G fill="white">
        <Path d="M4 4h18v18H4zm0 22h18v18H4zm22 0h18v18H26z" />
        <Path d="m35 1 12 12-12 12-12-12z" opacity=".76" />
      </G>
    ),
    palette: (
      <Path
        fill="white"
        fillRule="evenodd"
        d="M24 4C12 4 3 13 3 25c0 10 8 19 19 19 5 0 7-4 5-8-2-3 0-6 4-6h6c14 0 9-26-13-26ZM12 27a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 1 1 6.4 0zm5-10a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 1 1 6.4 0zm10-5a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 1 1 6.4 0zm10 5a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 1 1 6.4 0z"
      />
    ),
  };
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" accessible={false}>
      {["mail", "people", "arrow", "code", "photo", "music", "sun"].includes(
        name,
      ) ? (
        <G stroke="white" strokeWidth="2.2" fill="none">
          {paths[name]}
        </G>
      ) : (
        paths[name]
      )}
    </Svg>
  );
}

export function Lumia({ size }: { size: number }) {
  return (
    <Svg
      accessible={false}
      viewBox="0 0 138 186"
      width={size}
      height={(size * 186) / 138}
    >
      <G transform="rotate(16 81 96)">
        <Rect x="55" y="20" width="77" height="146" rx="7" fill="#027ba7" />
        <Rect x="57" y="20" width="71" height="145" rx="6" fill="#0ec3ef" />
        <Path d="M61 21h62l4 4H58Z" fill="#7cf5ff" />
        <Circle cx="92" cy="54" r="6" fill="#142432" />
        <Circle cx="92" cy="54" r="3" fill="#040c19" stroke="#424a55" />
        <Circle cx="93" cy="53" r=".9" fill="#739bd2" />
        <SvgText
          x="92"
          y="105"
          fill="#034c68"
          fontFamily="Arial"
          fontSize="5.5"
          fontWeight="bold"
          transform="rotate(-90 92 105)"
        >
          NOKIA
        </SvgText>
        <Rect x="111" y="144" width="2.5" height="6" rx="1" fill="#03131a" />
      </G>
      <G transform="rotate(-10 49 87)">
        <Rect
          x="7"
          y="7"
          width="83"
          height="158"
          rx="6"
          fill="#0005"
          transform="translate(3 3)"
        />
        <Rect
          x="6"
          y="6"
          width="83"
          height="158"
          rx="5"
          fill="#0a0c10"
          stroke="#00d3ff"
          strokeWidth="2"
        />
        <Path d="M8 9h51L30 160H8Z" fill="white" opacity=".07" />
        <SvgText
          x="47"
          y="17"
          fill="#ddd"
          textAnchor="middle"
          fontFamily="Arial"
          fontSize="5"
          fontWeight="bold"
        >
          NOKIA
        </SvgText>
        <Path d="M43 9h10" stroke="black" strokeWidth="2" />
        <Path d="M13 23h69v115H13z" fill="#030508" />
        <Path
          d="M14 26h32v32H14zM48 26h16v15H48zM66 26h15v15H66zM48 43h33v15H48zM48 60h33v32H48zM14 94h32v32H14zM48 111h16v15H48zM14 128h67v8H14z"
          fill="#0099dc"
        />
        <Path d="M14 60h32v32H14z" fill="#e76826" />
        <Path d="M48 94h16v15H48z" fill="#80ba25" />
        <Path d="M66 94h15v15H66z" fill="#a74283" />
        <Path d="M66 111h15v15H66z" fill="#e13929" />
        <G fill="none" stroke="white" strokeWidth="1.6">
          <Path d="M22 36h16v11H22zM22 36l8 6 8-6M53 31h6v5h-4l-2 2zM70 31l6 6M57 71h15v11H57zm1 10 5-6 4 4 2-2 3 4M22 81q8-7 16 0v4H22Z" />
          <Circle cx="30" cy="72" r="4" />
          <Circle cx="30" cy="109" r="7" />
          <Path d="m28 106 5 3-5 3zM69 101h8m-4-4v8m-20 17 5-6" />
        </G>
        <Path
          fill="white"
          d="M26 149h-6l2-2h-1l-3 2.5 3 2.5h1l-2-2h6zm24-3-6 1v5l6 1zm19 4a2 2 0 1 1 0 .2l-2 2-1-1z"
        />
      </G>
    </Svg>
  );
}

export function Waves({ tint }: { tint: string }) {
  return (
    <Svg
      accessible={false}
      width="100%"
      height={730}
      viewBox="0 0 1600 920"
      preserveAspectRatio="none"
      fill="none"
    >
      {Array.from({ length: 38 }, (_, i) => (
        <Path
          key={i}
          d={`M-50 ${320 + i * 5} C440 ${990 - i * 8} 1030 ${1040 - i * 12} 1680 ${40 + i * 6}`}
          stroke={tint}
          strokeWidth=".85"
          opacity={0.16 - i * 0.003}
        />
      ))}
      <Path
        d="M-30 300 C420 966 1090 998 1640 47 L1640 368 C900 879 362 899 -30 300"
        fill={tint}
        opacity=".045"
      />
      <Path
        d="M-100 531 Q760 1055 1720 48 Q793 994 -100 531"
        fill={tint}
        opacity=".11"
      />
    </Svg>
  );
}

/** Small vector covers keep the launcher independent of the example bundles. */
export const featured = [
  ["home", "Smart home", "Controls"],
  ["portfolio", "Studio Nila", "Portfolio"],
  ["analytics", "Delivery analytics", "Dashboard"],
  ["blog", "Field Notes", "Blog"],
] as const;

type Cover = (typeof featured)[number][0];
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
    <Svg
      viewBox="0 0 360 208"
      width="100%"
      height="100%"
      accessible={false}
      style={{ backgroundColor: colors[id] }}
    >
      {id === "home" && (
        <>
          <Path fill="#493724" d="M49 34h154v140H49zM203 104h108v70H203z" />
          <G fill="none" stroke="#f6c784" strokeWidth="2">
            <Path d="M50 90V34h260v140H50v-50m152-90v41m0 24v75m0-70h37m23 0h48" />
            <Path
              opacity=".6"
              d="M68 59h74v24H68zM68 85h24v27H68zM111 109h41v22h-41zM224 52h65v16h-65zM248 68v11h17V68M221 124h70v33h-70zM52 124a34 34 0 0 0 34-34H52"
            />
            {[
              [162, 63],
              [255, 140],
              [277, 83],
            ].map(([x, y], i) => (
              <G key={x} transform={`translate(${x} ${y})`}>
                <Circle r="16" opacity=".35" />
                <Circle r="10" opacity=".7" />
                <Circle r="4" fill={i === 2 ? "none" : "#ffd888"} />
              </G>
            ))}
          </G>
        </>
      )}
      {id === "portfolio" && (
        <>
          <Path
            d="M24 52H336 M24 156H336 M92 16V192 M268 16V192 M180 16V192"
            stroke="#7486ef"
            strokeDasharray="2 4"
          />
          <G fill="none" stroke="#edff98" strokeWidth="10">
            {[0, 1, 2, 3, 4].map((i) => (
              <Path
                key={i}
                d={`M${36 + i * 14} 106a${72 - i * 14} ${72 - i * 14} 0 0 1 ${144 - i * 28} 0 M${180 + i * 14} 102a${72 - i * 14} ${72 - i * 14} 0 0 0 ${144 - i * 28} 0`}
              />
            ))}
          </G>
        </>
      )}
      {id === "blog" && (
        <>
          <Circle cx="256" cy="55" r="32" fill="#efbc76" />
          <Path
            d="M0 115L52 86v26l38-9V85h22v15l30-10V55h21v51l38 7V88h18v31l50 11V99h24v34l67 9v66H0"
            fill="#292a25"
          />
          <Path d="M0 169L360 129v14L0 184" fill="#9d633d" />
          <Path
            d="M0 177L360 136M42 173v35m64-42v42m71-51v51m68-59v59m65-66v66"
            stroke="#e8b979"
            strokeWidth="2"
          />
          <Path d="M116 157v-17q0-6 6-7l66-7 15 10v11Z" fill="#ead9a9" />
          <Path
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
            <Path
              key={y}
              d={`M26 ${y}h308`}
              stroke="#45605e"
              strokeDasharray="3 5"
            />
          ))}
          {[68, 84, 59, 110, 90, 138, 121].map((v, i) => (
            <Rect
              key={i}
              x={38 + i * 43}
              y={176 - v}
              width="26"
              height={v}
              fill={i === 5 ? "#a0f9d5" : "#237667"}
            />
          ))}
          <Path
            d="M51 86L94 71 137 101 180 46 223 68 266 19 309 37"
            stroke="#cefff2"
            strokeWidth="2"
            fill="none"
          />
          <Circle cx="266" cy="19" r="5" fill="#cefff2" />
        </>
      )}
    </Svg>
  );
}
