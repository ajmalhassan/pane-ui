import { useState, type ReactNode } from "react";
import { Animated, I18nManager, View, StyleSheet } from "react-native";
import { PivotTracks } from "./PhonePivot.js";
import { PhonePart } from "./PhonePage.js";
import { Text } from "./Typography.js";
import type { PivotProps } from "./Navigation.js";

export interface PhonePanoramaProps extends PivotProps {
  title: string;
  background?: ReactNode;
}
export function PhonePanorama({
  title,
  background,
  value,
  defaultValue,
  onValueChange,
  items,
  style,
  ...props
}: PhonePanoramaProps) {
  const [local, setLocal] = useState(defaultValue);
  const [width, measure] = useState(0);
  const [titleWidth, setTitleWidth] = useState(0);
  const sign = I18nManager.isRTL ? 1 : -1;
  return (
    <View
      style={[{ overflow: "hidden" }, style]}
      onLayout={(e) => measure(e.nativeEvent.layout.width)}
    >
      <PivotTracks
        {...props}
        items={items}
        value={value ?? local}
        retainPanels={props.retainPanels ?? true}
        onValueChange={(id) => {
          if (value === undefined) setLocal(id);
          onValueChange?.(id);
        }}
        panorama={(offset) => (
          <>
            {background && (
              <PhonePart
                part="background"
                style={StyleSheet.absoluteFill}
                pointerEvents="none"
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
              >
                <Animated.View
                  style={{
                    width: (width * 4) / 3,
                    flex: 1,
                    transform: [
                      {
                        translateX: Animated.multiply(
                          offset,
                          (sign * width) / 3,
                        ),
                      },
                    ],
                  }}
                >
                  {background}
                </Animated.View>
              </PhonePart>
            )}
            <PhonePart part="title">
              <Animated.View
                style={{
                  transform: [
                    {
                      translateX: Animated.multiply(
                        offset,
                        (sign * titleWidth) / 2,
                      ),
                    },
                  ],
                }}
              >
                <Text
                  accessibilityRole="header"
                  variant="display"
                  numberOfLines={1}
                  onLayout={(e) => setTitleWidth(e.nativeEvent.layout.width)}
                  style={{
                    fontSize: Math.max(width * 0.2, 42),
                    alignSelf: "flex-start",
                  }}
                >
                  {title}
                </Text>
              </Animated.View>
            </PhonePart>
          </>
        )}
      />
    </View>
  );
}
