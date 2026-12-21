import { Animated, I18nManager, StyleSheet, View } from "react-native";
import { useTheme } from "./Theme.js";
import { usePhoneDrag } from "./usePhoneDrag.js";
import type { GalleryPhoto, GalleryProps } from "./Gallery.js";

// The viewer participates in the same horizontal drag handling as the
// phone Pivot. Only the current photo and its drag neighbour are drawn.
export function GalleryViewer<T extends GalleryPhoto>({
  width,
  photos,
  index,
  select,
  renderImage,
}: {
  width: number;
  photos: readonly T[];
  index: number;
  select: (id: string) => void;
  renderImage: GalleryProps<T>["renderImage"];
}) {
  const { reduceMotion } = useTheme();
  const rtl = I18nManager.isRTL ? -1 : 1;
  const { drag, position, swipe } = usePhoneDrag({
    items: photos,
    width,
    index,
    select,
    rtl,
    reduceMotion,
  });
  const current = photos[index];
  const neighbor =
    drag &&
    photos.find(
      (item) => item.id === (current.id === drag.to ? drag.from : drag.to),
    );
  const stride = rtl * (width + 8);
  // Keep both native image views keyed by photo throughout the handoff.
  // Replacing their sources at release can flash the previous image.
  return (
    <View style={StyleSheet.absoluteFill} {...swipe.panHandlers}>
      {(neighbor ? [current, neighbor] : [current]).map((item) => {
        const active = item === current;
        const translateX = drag
          ? Animated.multiply(
              Animated.subtract(
                item.id === drag.to ? drag.direction : 0,
                position,
              ),
              stride,
            )
          : 0;
        return (
          <Animated.View
            key={item.id}
            accessible={active}
            accessibilityRole="image"
            accessibilityLabel={item.label}
            accessibilityElementsHidden={!active}
            importantForAccessibility={active ? "auto" : "no-hide-descendants"}
            pointerEvents={active ? "auto" : "none"}
            style={[
              StyleSheet.absoluteFill,
              {
                justifyContent: "center",
                alignItems: "center",
                transform: [{ translateX }],
              },
            ]}
          >
            {renderImage(item, "contain")}
          </Animated.View>
        );
      })}
    </View>
  );
}
