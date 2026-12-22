import { useRef, useState, type ComponentRef, type Ref } from "react";
import {
  Pressable as NativePressable,
  View,
  type ViewProps,
  type PressableProps as NativeProps,
} from "react-native";
import { useTheme } from "./Theme.js";
import { Text, type TextProps } from "./Typography.js";

export interface PressableProps extends NativeProps {
  ref?: Ref<ComponentRef<typeof NativePressable>>;
  /** Disable tilt while another interaction owns the pressed surface. */
  pressFeedback?: boolean;
}
export function Pressable({
  pressFeedback = true,
  style,
  disabled,
  onLayout,
  onPressIn,
  accessibilityState,
  ...props
}: PressableProps) {
  const { reduceMotion } = useTheme();
  const bounds = useRef({ width: 0, height: 0 });
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const inactive = disabled ?? accessibilityState?.disabled ?? false;
  return (
    <NativePressable
      accessibilityRole="button"
      {...props}
      disabled={inactive}
      accessibilityState={{ ...accessibilityState, disabled: inactive }}
      onLayout={(event) => {
        bounds.current = event.nativeEvent.layout;
        onLayout?.(event);
      }}
      onPressIn={(event) => {
        const { width, height } = bounds.current;
        const { locationX, locationY } = event.nativeEvent;
        if (pressFeedback && !reduceMotion && width && height) {
          const angle = (position: number, length: number) =>
            Number.isFinite(position)
              ? Math.max(-2, Math.min(2, 4 * (position / length - 0.5)))
              : 0;
          setTilt({ x: -angle(locationY, height), y: angle(locationX, width) });
        }
        onPressIn?.(event);
      }}
      style={(state) => [
        { minHeight: 48, minWidth: 48 },
        typeof style === "function" ? style(state) : style,
        inactive
          ? { opacity: 0.45 }
          : pressFeedback &&
            state.pressed && {
              opacity: 0.8,
              ...(!reduceMotion && {
                transform: [
                  { perspective: 800 },
                  { rotateX: tilt.x + "deg" },
                  { rotateY: tilt.y + "deg" },
                  { scale: 0.97 },
                ],
              }),
            },
      ]}
    />
  );
}

export interface ButtonProps
  extends Omit<PressableProps, "children" | "style"> {
  label: string;
  variant?: "accent" | "subtle";
}
export function Button({ label, variant = "accent", ...props }: ButtonProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityLabel={label}
      {...props}
      style={{
        paddingHorizontal: 16,
        paddingVertical: 10,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: variant === "accent" ? colors.accent : colors.surface,
      }}
    >
      <Text tone={variant === "accent" ? "onAccent" : "foreground"}>
        {label}
      </Text>
    </Pressable>
  );
}

export interface CheckboxProps
  extends Pick<
    PressableProps,
    "disabled" | "style" | "testID" | "accessibilityHint"
  > {
  label: string;
  checked: boolean;
  onValueChange: (checked: boolean) => void;
  labelStyle?: TextProps["style"];
}

/** A controlled checkbox with one accessible target for both mark and label. */
export function Checkbox({
  label,
  checked,
  onValueChange,
  labelStyle,
  style,
  ...props
}: CheckboxProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      {...props}
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked }}
      onPress={() => onValueChange(!checked)}
      style={(state) => [
        { flexDirection: "row", alignItems: "center", gap: 14 },
        typeof style === "function" ? style(state) : style,
      ]}
    >
      <View
        style={{
          width: 26,
          height: 26,
          borderWidth: 2,
          borderColor: checked ? colors.accentText : colors.foreground,
          backgroundColor: checked ? colors.accent : "transparent",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {checked && (
          <View
            style={{
              width: 8,
              height: 14,
              marginBottom: 3,
              borderRightWidth: 2,
              borderBottomWidth: 2,
              borderColor: colors.onAccent,
              transform: [{ rotate: "45deg" }],
            }}
          />
        )}
      </View>
      <Text style={[{ flexShrink: 1 }, labelStyle]}>{label}</Text>
    </Pressable>
  );
}

export function AppBar({ style, ...props }: ViewProps) {
  const { colors, spacing } = useTheme();
  return (
    <View
      {...props}
      style={[
        {
          backgroundColor: colors.surface,
          flexDirection: "row",
          justifyContent: "center",
          flexWrap: "wrap",
          padding: spacing.tight,
          gap: spacing.tight,
        },
        style,
      ]}
    />
  );
}

export interface RadioOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface RadioGroupProps extends Pick<ViewProps, "style" | "testID"> {
  label: string;
  /** Accepted for shared form definitions. Native grouping is by component. */
  name?: string;
  options: readonly RadioOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  inputRef?: Ref<ComponentRef<typeof NativePressable>>;
  description?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
}

export function RadioGroup({
  label,
  options,
  value,
  defaultValue,
  onValueChange,
  inputRef,
  description,
  error,
  required,
  disabled,
  style,
  testID,
}: RadioGroupProps) {
  const { colors } = useTheme();
  const [local, select] = useState(defaultValue);
  const selected = value ?? local;
  const target =
    !disabled &&
    inputRef &&
    (options.find((item) => !item.disabled && item.value === selected) ??
      options.find((item) => !item.disabled));
  return (
    <View
      testID={testID}
      style={style}
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
    >
      <Text>
        {label}
        {required ? " *" : ""}
      </Text>
      {description ? <Text tone="muted">{description}</Text> : null}
      {options.map((option) => {
        const checked = selected === option.value;
        const inactive = disabled || option.disabled;
        return (
          <Pressable
            key={option.value}
            ref={option === target ? inputRef : undefined}
            disabled={inactive}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityHint={
              [description, option.description, error]
                .filter(Boolean)
                .join(". ") || undefined
            }
            accessibilityState={{ checked }}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              paddingVertical: 6,
            }}
            onPress={() => {
              if (inactive || checked) return;
              if (value === undefined) select(option.value);
              onValueChange?.(option.value);
            }}
          >
            <View
              style={{
                width: 24,
                height: 24,
                borderRadius: 12,
                borderWidth: 2,
                borderColor: colors.foreground,
                padding: 4,
              }}
            >
              {checked && (
                <View
                  style={{
                    flex: 1,
                    borderRadius: 6,
                    backgroundColor: colors.accentText,
                  }}
                />
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text>{option.label}</Text>
              {option.description ? (
                <Text tone="muted">{option.description}</Text>
              ) : null}
            </View>
          </Pressable>
        );
      })}
      {error ? (
        <Text tone="error" accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
