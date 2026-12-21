import {
  createContext,
  useContext,
  type Ref,
  type ComponentRef,
  type ReactNode,
} from "react";
import {
  Text as NativeText,
  View,
  type TextProps as NativeTextProps,
  type ViewProps,
} from "react-native";
import { useTheme } from "./Theme.js";
import { tokens } from "./tokens.generated.js";

export const OnAccent = createContext(false);

const sizes = {
  caption: 14,
  body: 16,
  lead: 18,
  title: 30,
  metric: 42,
  display: 54,
};
export interface TextProps extends NativeTextProps {
  ref?: Ref<ComponentRef<typeof NativeText>>;
  variant?: keyof typeof sizes;
  tone?: keyof ReturnType<typeof useTheme>["colors"];
}
export function Text({ variant = "body", tone, style, ...props }: TextProps) {
  const { colors } = useTheme();
  const onAccent = useContext(OnAccent);
  const fontSize = sizes[variant];
  const display = fontSize >= sizes.title;
  return (
    <NativeText
      {...props}
      style={[
        {
          fontSize,
          color:
            colors[
              tone ??
                (onAccent
                  ? "onAccent"
                  : variant === "caption"
                    ? "muted"
                    : "foreground")
            ],
          fontWeight: display ? "300" : "400",
          letterSpacing: display ? fontSize * tokens.displaySpacing : 0,
          fontVariant: variant === "metric" ? ["tabular-nums"] : undefined,
        },
        style,
      ]}
    />
  );
}

export interface StackProps extends ViewProps {
  gap?: keyof typeof tokens.spacing;
  inset?: boolean;
}
export function Stack({
  gap = "normal",
  inset = false,
  style,
  ...props
}: StackProps) {
  return (
    <View
      {...props}
      style={[
        {
          gap: tokens.spacing[gap],
          padding: inset ? tokens.spacing.normal : 0,
        },
        style,
      ]}
    />
  );
}
