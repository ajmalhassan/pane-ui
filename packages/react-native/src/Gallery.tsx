import { usePhoneModal } from "./phoneNavigation.generated.js";
import type { ListDetailBar } from "./ListDetail.js";
import { MotionBar } from "./MotionBar.js";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useState,
  type ReactNode,
} from "react";
import {
  Animated,
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Pivot } from "./Navigation.js";
import { Button } from "./Controls.js";
import { Text } from "./Typography.js";
import { ContinuumTitle } from "./TitleMotion.js";
import { useTheme } from "./Theme.js";
import { useListDetailMotion } from "./useListDetailMotion.js";
import { useGalleryMotion } from "./useGalleryMotion.js";
import { GalleryViewer } from "./GalleryViewer.js";

export interface GalleryPhoto {
  id: string;
  label: string;
}
export interface GalleryAlbum<T extends GalleryPhoto> {
  id: string;
  label: string;
  items: readonly T[];
}
export interface GalleryNavigation {
  back: (() => void) | null;
  level: "albums" | "grid" | "photo";
  previous?: () => void;
  next?: () => void;
  index: number;
  count: number;
}
export interface GalleryProps<T extends GalleryPhoto> {
  width: number;
  height?: number;
  albums: readonly GalleryAlbum<T>[];
  /** Other pivot sections that open directly onto a grid. */
  sections?: readonly GalleryAlbum<T>[];
  title?: string;
  albumsLabel?: string;
  renderImage: (item: T, fit: "cover" | "contain") => ReactNode;
  gridBar?: ListDetailBar;
  photoBar?: ListDetailBar;
  renderFooter?: (navigation: GalleryNavigation) => ReactNode;
  handleHardwareBack?: boolean;
}
const hidden = {
  pointerEvents: "none",
  accessibilityElementsHidden: true,
  importantForAccessibility: "no-hide-descendants",
} as const;

const albumTab = "gallery-albums";

export function Gallery<T extends GalleryPhoto>({
  width,
  height = (width * 5) / 3,
  albums,
  sections = [],
  title = "PHOTOS",
  albumsLabel = "albums",
  renderImage,
  renderFooter,
  gridBar,
  photoBar,
  handleHardwareBack = true,
}: GalleryProps<T>) {
  const { colors, mode } = useTheme();
  const [tab, setTab] = useState(albumTab);
  const [albumId, chooseAlbum] = useState<string | null>(null);
  const [lastAlbum, rememberAlbum] = useState<string | null>(null);
  const [photoId, choosePhoto] = useState<string | null>(null);
  const [lastPhoto, rememberPhoto] = useState<string | null>(null);

  const section = sections.find((item) => item.id === tab);
  const album = albums.find((item) => item.id === albumId);
  const page = useListDetailMotion({ width, open: !!album });
  const displayed =
    album ??
    (page.present ? albums.find((item) => item.id === lastAlbum) : undefined);
  const collection = displayed ?? section;
  const items = collection?.items ?? [];
  const index = items.findIndex((item) => item.id === photoId);
  const viewing = index >= 0;
  const activeIndex = viewing
    ? index
    : items.findIndex((item) => item.id === lastPhoto);
  const current = items[activeIndex];
  const viewer = useGalleryMotion({ open: viewing, height });
  const barHeight = gridBar ? viewer.barHeight : 0;
  useLayoutEffect(() => {
    if (!section) setTab(albumTab);
    if (!album) chooseAlbum(null);
    if (!viewing) choosePhoto(null);
  }, [album, section, viewing]);

  function select(id: string) {
    rememberPhoto(id);
    choosePhoto(id);
  }
  const back = useCallback(() => {
    if (viewing) choosePhoto(null);
    else if (album) chooseAlbum(null);
    else return false;
    return true;
  }, [viewing, album]);
  usePhoneModal(viewing || !!album, back);
  useEffect(() => {
    if (!handleHardwareBack || (!viewing && !album)) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", back);
    return () => sub.remove();
  }, [viewing, album, back, handleHardwareBack]);

  const u = width / 210;
  const inset = 10 * u;
  const gap = 4 * u;
  const albumSize = (width - 2 * inset - gap) / 2;
  const size = (width - 2 * inset - 3 * gap) / 4;
  const heading = { fontSize: 10 * u, fontWeight: "600" as const };
  const grid = (collection: GalleryAlbum<T>, bodyHeight: number) => (
    <ScrollView
      nestedScrollEnabled
      showsVerticalScrollIndicator={false}
      style={{ height: bodyHeight }}
      contentContainerStyle={{
        flexDirection: "row",
        flexWrap: "wrap",
        gap,
        paddingBottom: gap,
      }}
    >
      {!collection.items.length && <Text tone="muted">No photos</Text>}
      {collection.items.map((item) => (
        <Pressable
          key={item.id}
          accessibilityRole="button"
          accessibilityLabel={"Open " + item.label}
          onPress={() => select(item.id)}
          style={{
            width: size - 0.1,
            height: size,
            backgroundColor: colors.surface,
          }}
        >
          {renderImage(item, "cover")}
        </Pressable>
      ))}
    </ScrollView>
  );
  const pivotHeight = height - 94 * u - barHeight;
  const covers = (
    <ScrollView
      nestedScrollEnabled
      showsVerticalScrollIndicator={false}
      style={{ height: pivotHeight }}
      contentContainerStyle={{ flexDirection: "row", flexWrap: "wrap", gap }}
    >
      {!albums.length && <Text tone="muted">No albums</Text>}
      {albums.map((entry) => (
        <Pressable
          key={entry.id}
          accessibilityRole="button"
          accessibilityLabel={"Open " + entry.label}
          onPress={() => {
            rememberAlbum(entry.id);
            chooseAlbum(entry.id);
          }}
          style={{
            width: albumSize - 0.1,
            height: albumSize,
            backgroundColor: colors.surface,
          }}
        >
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              entry === displayed && page.preview,
            ]}
          >
            {entry.items[0] && renderImage(entry.items[0], "cover")}
            <View
              style={{
                position: "absolute",
                bottom: 0,
                width: "100%",
                height: 25 * u,
                backgroundColor: "#0007",
              }}
            />
          </Animated.View>
          <Animated.View
            style={[
              { position: "absolute", bottom: 5 * u, start: 5 * u, end: 3 * u },
              entry === displayed && page.selected,
            ]}
          >
            <Text
              numberOfLines={1}
              style={{ color: "white", fontSize: 11 * u }}
            >
              {entry.label}
            </Text>
          </Animated.View>
        </Pressable>
      ))}
    </ScrollView>
  );
  const nav: GalleryNavigation = {
    level: viewing ? "photo" : album ? "grid" : "albums",
    back: viewing || album ? back : null,
    index,
    count: items.length,
    previous:
      viewing && items.length > 1
        ? () => select(items[(index + items.length - 1) % items.length].id)
        : undefined,
    next:
      viewing && items.length > 1
        ? () => select(items[(index + 1) % items.length].id)
        : undefined,
  };
  return (
    <View>
      <View
        style={{
          width,
          height,
          overflow: "hidden",
          backgroundColor: mode === "dark" ? "black" : colors.background,
        }}
      >
        <Animated.View
          {...((album || viewing) && hidden)}
          style={[{ paddingTop: 21 * u, paddingStart: inset }, page.list]}
        >
          <ContinuumTitle accessibilityRole="header" style={heading}>
            {title}
          </ContinuumTitle>
          <Pivot
            variant="phone"
            retainPanels
            value={section?.id ?? albumTab}
            onValueChange={setTab}
            items={[
              { id: albumTab, label: albumsLabel, children: covers },
              ...sections.map((entry) => ({
                id: entry.id,
                label: entry.label,
                children: grid(entry, pivotHeight),
              })),
            ]}
          />
        </Animated.View>
        {displayed && (
          <View
            {...((!album || viewing) && hidden)}
            style={[
              StyleSheet.absoluteFill,
              {
                paddingStart: inset,
                paddingTop: 21 * u,
                paddingBottom: barHeight,
              },
            ]}
          >
            <Animated.View style={page.detailTitle}>
              <Text accessibilityRole="header" style={heading}>
                {displayed.label.toUpperCase()}
              </Text>
            </Animated.View>
            <Animated.View
              style={[{ marginTop: 12 * u, flex: 1 }, page.detail]}
            >
              {grid(displayed, height - 48 * u - barHeight)}
            </Animated.View>
          </View>
        )}
        {gridBar && (
          <View style={styles.bar} {...(viewing && hidden)}>
            <MotionBar
              bar={gridBar}
              height={barHeight}
              shift={viewer.gridBar}
            />
          </View>
        )}
        {viewer.present && current && (
          <View style={StyleSheet.absoluteFill} {...(!viewing && hidden)}>
            <Animated.View
              style={[StyleSheet.absoluteFill, styles.black, viewer.mask]}
            />
            <Animated.View
              style={[StyleSheet.absoluteFill, styles.black, viewer.photo]}
            >
              <GalleryViewer
                width={width}
                photos={items}
                index={activeIndex}
                select={select}
                renderImage={renderImage}
              />
            </Animated.View>
            {photoBar && (
              <View style={styles.bar}>
                <MotionBar
                  bar={photoBar}
                  height={viewer.barHeight}
                  shift={viewer.photoBar}
                  actions={viewer.actions}
                />
              </View>
            )}
          </View>
        )}
      </View>
      {renderFooter
        ? renderFooter(nav)
        : nav.back && <Button label="Back" onPress={nav.back} />}
    </View>
  );
}

const styles = StyleSheet.create({
  black: { backgroundColor: "#000" },
  bar: { position: "absolute", left: 0, right: 0, bottom: 0 },
});
