import { useState } from "react";
import { phoneBar } from "./PhoneBar";
import { View, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { Gallery, Text, Button } from "@pane-ui/react-native";
import { photos, contactPortraits } from "./StartTiles";

const highlights = [
  {
    id: "football",
    label: "Kick-off",
    source: photos[0],
  },
  {
    id: "wedding",
    label: "Wedding",
    source: photos[1],
  },
  {
    id: "coast",
    label: "Coast",
    source: require("./start-assets/coast.webp"),
  },
  {
    id: "lumia",
    label: "Lumia 1020",
    source: photos[2],
  },
];
const portraits = contactPortraits.map((source, i) => ({
  id: "portrait-" + i,
  label: "Portrait " + (i + 1),
  source,
}));
const roll = [...highlights, ...portraits];
const favorites = [highlights[1], highlights[2], portraits[2], portraits[4]];
const albums = [
  { id: "camera", label: "Camera Roll", items: roll },
  {
    id: "saved",
    label: "Saved Pictures",
    items: [highlights[2], highlights[0], highlights[1]],
  },
  { id: "faces", label: "People", items: portraits },
  { id: "phone", label: "Lumia", items: [highlights[3]] },
];
export function PhotosHub({
  width,
  homeLabel = "Back to Start",
  home,
  embedded = false,
  snapshots = [],
}: {
  width: number;
  homeLabel?: string;
  home: () => void;
  embedded?: boolean;
  snapshots?: { id: string; index: number }[];
}) {
  const [height, measure] = useState(0);
  const camera = [
    ...snapshots.map(({ id, index }, i) => ({
      id,
      label: "snapshot " + (snapshots.length - i),
      source: photos[index] ?? photos[0],
    })),
    ...roll,
  ];
  const gallery = (
    <Gallery
      height={embedded && height ? height : undefined}
      width={width}
      albums={
        snapshots.length
          ? [{ ...albums[0], items: camera }, ...albums.slice(1)]
          : albums
      }
      gridBar={
        embedded
          ? undefined
          : phoneBar(["M-5 -3h2m1 0h7M-5 0h2m1 0h7M-5 3h2m1 0h7"])
      }
      photoBar={
        embedded
          ? undefined
          : phoneBar([
              "M-4 0L4 -4M-4 0L4 4M-4 -1a1 1 0 1 0 0 2a1 1 0 1 0 0 -2M4 -5a1 1 0 1 0 0 2a1 1 0 1 0 0 -2M4 3a1 1 0 1 0 0 2a1 1 0 1 0 0 -2",
              "M-5 5l1 -3l7 -7l2 2l-7 7zM1 -3l2 2",
              "M-5 -3h10M-2 -5h4M-3 -2v7h6v-7M0 -1v4",
              "M0 5L-4 1C-8 -4 -2 -6 0 -3C2 -6 8 -4 4 1Z",
            ])
      }
      sections={[
        { id: "favorites", label: "favorites", items: favorites },
        { id: "all", label: "all", items: camera },
      ]}
      renderImage={(item, fit) => (
        <Image
          alt=""
          source={item.source}
          style={StyleSheet.absoluteFill}
          contentFit={fit}
        />
      )}
      renderFooter={({ level, back, next, previous, index, count }) =>
        embedded ? null : (
          <>
            <Text variant="caption" tone="muted" style={{ marginVertical: 10 }}>
              {level === "albums"
                ? "Swipe for favorites and all photos"
                : level === "grid"
                  ? count + " photos"
                  : index + 1 + " of " + count + " · Swipe to browse"}
            </Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {previous && (
                <View style={{ width: 50 }}>
                  <Button
                    label="‹"
                    accessibilityLabel="Previous photo"
                    variant="subtle"
                    onPress={previous}
                  />
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Button
                  variant="subtle"
                  label={
                    level === "photo"
                      ? "Back to grid"
                      : level === "grid"
                        ? "Back to albums"
                        : homeLabel
                  }
                  onPress={back ?? home}
                />
              </View>
              {next && (
                <View style={{ width: 50 }}>
                  <Button
                    label="›"
                    accessibilityLabel="Next photo"
                    variant="subtle"
                    onPress={next}
                  />
                </View>
              )}
            </View>
          </>
        )
      }
    />
  );
  return embedded ? (
    <View
      style={{ flex: 1 }}
      onLayout={(e) => measure(e.nativeEvent.layout.height)}
    >
      {gallery}
    </View>
  ) : (
    gallery
  );
}
