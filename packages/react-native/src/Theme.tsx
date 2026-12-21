import {
  phoneAccents,
  phoneAccentText,
  accentInk,
  type PhoneAccent,
} from "./phoneKit.generated.js";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  AccessibilityInfo,
  useColorScheme,
  View,
  type ViewProps,
} from "react-native";
import { tokens } from "./tokens.generated.js";

export type Accent = keyof typeof tokens.accents;
export interface ThemeProps extends ViewProps {
  mode?: "dark" | "light" | "system";
  accent?: Accent;
  phoneAccent?: PhoneAccent;
  /** Force reduced motion. A system preference always wins. */
  reduceMotion?: boolean;
}
function resolveTheme(
  mode: "dark" | "light",
  accent: Accent,
  reduceMotion: boolean,
  phoneAccent?: PhoneAccent,
) {
  const { fill, text } = tokens.accents[accent];
  return {
    mode,
    accent,
    phoneAccent,
    reduceMotion,
    spacing: tokens.spacing,
    colors: {
      ...tokens[mode],
      // The phone frame uses the original solid canvas in both SDKs.
      ...(phoneAccent &&
        (mode === "dark"
          ? { background: "#000", foreground: "#fff" }
          : { background: "#fff", foreground: "#000" })),
      accent: phoneAccent ? phoneAccents[phoneAccent] : fill,
      onAccent: phoneAccent
        ? accentInk(phoneAccents[phoneAccent])
        : tokens.onAccent,
      accentText: phoneAccent
        ? phoneAccentText(phoneAccent, mode)
        : mode === "light"
          ? fill
          : text,
    },
  };
}
const fallback = resolveTheme("dark", "blue", true);
const Context = createContext<ReturnType<typeof resolveTheme> | null>(null);
export function useTheme() {
  return useContext(Context) ?? fallback;
}

export function Theme({
  mode,
  accent,
  phoneAccent,
  reduceMotion = false,
  style,
  ...props
}: ThemeProps) {
  const parent = useContext(Context);
  const nested = parent !== null;
  const system = useColorScheme();
  const tint = accent ?? parent?.accent ?? "blue";
  const resolved =
    mode === "system"
      ? system === "light"
        ? "light"
        : "dark"
      : mode ?? parent?.mode ?? "dark";
  // Stay still while querying the OS. Never let a stale promise override an event.
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    if (nested) return;
    let pending = true;
    const subscription = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      (value) => {
        pending = false;
        setReduced(value);
      },
    );
    AccessibilityInfo.isReduceMotionEnabled().then(
      (value) => {
        if (pending) setReduced(value);
      },
      () => {},
    );
    return () => {
      pending = false;
      subscription.remove();
    };
  }, [nested]);
  const still = (parent?.reduceMotion ?? reduced) || reduceMotion;
  const phoneTint = phoneAccent ?? (accent ? undefined : parent?.phoneAccent);
  const value = useMemo(
    () => resolveTheme(resolved, tint, still, phoneTint),
    [resolved, tint, still, phoneTint],
  );
  return (
    <Context.Provider value={value}>
      <View
        {...props}
        style={[{ backgroundColor: value.colors.background }, style]}
      />
    </Context.Provider>
  );
}
