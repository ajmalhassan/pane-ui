import { StyleSheet } from "react-native";
import Svg, { Circle, G, Path } from "react-native-svg";
import type { ListDetailBar } from "@pane-ui/react-native";

// Decorative command chrome for the read-only samples.
export function phoneBar(
  buttons: string[],
  disabled = false,
  light = false,
): ListDetailBar {
  return {
    style: {
      backgroundColor: light ? "#e4e5e5" : "#191b1a",
    },
    background: (
      <Svg
        style={StyleSheet.absoluteFill}
        width="100%"
        height="100%"
        viewBox="0 0 210 31"
      >
        {[190, 194.5, 199].map((x) => (
          <Circle
            key={x}
            cx={x}
            cy={6.5}
            r={1}
            fill={light ? "#222" : "white"}
          />
        ))}
      </Svg>
    ),
    actions: (
      <Svg width="100%" height="100%" viewBox="0 0 210 31">
        {buttons.map((d, i) => (
          <G
            key={d}
            x={105 - 18.5 * (buttons.length - 1) + 37 * i}
            y={16}
            stroke={disabled ? "#888" : light ? "#222" : "white"}
            fill="none"
            strokeWidth={1.3}
          >
            <Circle r={9.6} />
            <Path d={d} strokeWidth={i === 1 ? 1 : 1.4} />
          </G>
        ))}
      </Svg>
    ),
  };
}
