import { styles, menuButton } from "./LauncherTools.js";
import { LauncherPanels } from "./LauncherPanels.js";
import { useStartDrag } from "./useStartDrag.js";
import { LiveFace } from "./live.js";
import { placeTiles } from "./TileEditor.generated.js";
import { useRef, useMemo, useCallback, useLayoutEffect, useState } from "react";
import {
  AppState,
  FlatList,
  useWindowDimensions,
  Keyboard,
  View,
  ScrollView,
  StyleSheet,
} from "react-native";
import {
  useLauncher,
  type LauncherSurfaceProps,
} from "./useLauncher.generated.js";
import { startGlyphs, type LauncherApp } from "./launcherModel.generated.js";
import { PhoneStart } from "./PhoneStack.js";
import { StartPager } from "./StartPager.js";
import { PhonePart, PhonePage } from "./PhonePage.js";
import { TextBox } from "./PhoneControls.js";
import { Text } from "./Typography.js";
import { Pressable } from "./Controls.js";
import { useTheme } from "./Theme.js";
export type {
  LauncherSurfaceProps,
  LauncherArtState,
} from "./useLauncher.generated.js";

// Keep SVG optional. Hosts can render the same 24-unit paths as the web shell.
const symbols = {
  gear: "⚙",
  edit: "✎",
  undo: "↶",
  check: "✓",
  "arrow-right": "→",
  "arrow-left": "←",
  search: "⌕",
  close: "×",
  "push-pin": "+",
};
type RenderStroke = (
  path: string,
  color: string,
  size: number,
) => React.ReactNode;
function glyph(
  render: RenderStroke | undefined,
  name: keyof typeof symbols,
  color: string,
  size = 22,
) {
  return render ? (
    render(startGlyphs[name], color, size)
  ) : (
    <Text allowFontScaling={false} style={{ fontSize: size, color }}>
      {symbols[name]}
    </Text>
  );
}

type Row<T> = {
  key: string;
  app?: T;
  letter: string;
  length: number;
  offset: number;
};
function rowLayout<T>(
  data: ArrayLike<Row<T>> | null | undefined,
  index: number,
) {
  const { length, offset } = data![index];
  return { length, offset, index };
}
const rowKey = <T,>(item: Row<T>) => item.key;
export function LauncherSurface<T extends LauncherApp>(
  props: LauncherSurfaceProps<T> & {
    width: number;
    renderStroke?: RenderStroke;
  },
) {
  const {
    width,
    renderStroke,
    page,
    renderArt,
    pins,
    external,
    appDetails,
    onOptionsChange,
  } = props;
  const model = useLauncher(props);
  const {
    backdrop,
    menu,
    setMenu,
    manage,
    concealed,
    options,
    folder,
    folderFor,
    members,
    cycleSize,
    unpin,
    travelling,
    cover,
    showSettings,
    canUndo,
    revert,
    nav,
    term,
    search,
    editing,
    edit,
    selection,

    jump,
    showLetters,
    pending,
    prepared,
    prepareReturn,
    notice,
    report,
    pagerDisabled,
    inventory,
    tile,
    visible,
    moving,
    lift,
    shift,
    release,
    groups,
    alphabet,
    start,
    closeEditor,
    change,
    pin,
    open,
    exited,
    motion,
  } = model;
  const { colors, reduceMotion } = useTheme();
  const quickPin = !onOptionsChange || options.locked || term.trim() !== "";
  const list = useRef<FlatList<Row<T>>>(null);
  const board = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const [boardVisit, setBoardVisit] = useState(0);
  const [listVisit, setListVisit] = useState(0);
  useLayoutEffect(() => {
    if (!pending || prepared) return;
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "background" || !prepareReturn()) return;
      // Fabric can keep the native driver's last transparent pose after
      // detaching an exit animation. Replace only the animated children
      // of the covered pane. Both scrollers and the row keys stay stable.
      if (start) setBoardVisit((visit) => visit + 1);
      else setListVisit((visit) => visit + 1);
    });
    return () => subscription.remove();
  }, [pending, prepared, prepareReturn, start]);

  useLayoutEffect(() => {
    if (!props.homeRequest) return;
    board.current?.scrollTo({ y: 0, animated: false });
    list.current?.scrollToOffset({ offset: 0, animated: false });
  }, [props.homeRequest]);
  const padding = Math.round(width * 0.04);
  const { fontScale } = useWindowDimensions();
  // Precompute offsets, including unmounted letters, so jumping never needs
  // to render the whole catalog or measure an offscreen native view.
  const { data, offsets } = useMemo(() => {
    const data: Row<T>[] = [];
    const offsets = new Map<string, number>();
    let offset = padding;
    const height = Math.max(48, Math.ceil(42 * fontScale));
    for (const { key: letter, items } of groups) {
      offsets.set(letter, offset);
      data.push({
        key: "letter:" + letter,
        letter,
        length: height + 20,
        offset,
      });
      offset += height + 20;
      for (const app of items) {
        data.push({
          key: "app:" + app.id,
          letter,
          app,
          length: height + 16,
          offset,
        });
        offset += height + 16;
      }
    }
    return { data, offsets };
  }, [groups, padding, fontScale]);
  const pinnedIds = useMemo(() => new Set(pins.map((p) => p.id)), [pins]);
  const actions = useRef({ choose, open, manage });
  useLayoutEffect(() => {
    actions.current = { choose, open, manage };
  });
  const renderRow = useCallback(
    ({ item }: { item: Row<T> }) => {
      const { app, letter, length } = item;
      if (!app)
        return (
          <PhonePart
            key={listVisit}
            part="heading"
            style={{ height: length, justifyContent: "center" }}
          >
            <Pressable
              accessibilityLabel={"Jump to a letter from " + letter}
              onPress={() => {
                Keyboard.dismiss();
                showLetters(true);
              }}
              style={[
                styles.letter,
                { borderColor: colors.accentText, height: length - 20 },
              ]}
            >
              <Text variant="title" tone="accentText">
                {letter.toLowerCase()}
              </Text>
            </Pressable>
          </PhonePart>
        );
      const pinned = pinnedIds.has(app.id);
      return (
        <PhonePart
          key={listVisit}
          itemId={app.id}
          style={[styles.row, { height: length, marginVertical: 0 }]}
        >
          <Pressable
            accessibilityLabel={"Open " + app.label}
            onPress={() => {
              Keyboard.dismiss();
              actions.current.open(app);
            }}
            onLongPress={() => actions.current.choose(app.id)}
            style={[styles.row, { flex: 1 }]}
          >
            <View
              style={[
                styles.tile,
                {
                  backgroundColor: colors.accent,
                  width: 46,
                  height: 46,
                },
              ]}
            >
              {renderArt(app, "list", { active: false, size: "small" })}
            </View>
            <Text
              variant="title"
              style={{ flex: 1, fontSize: 24, letterSpacing: -0.6 }}
              numberOfLines={1}
            >
              {app.label}
            </Text>
          </Pressable>
          {((onOptionsChange && !options.locked) ||
            (appDetails && external?.(app))) && (
            <Pressable
              accessibilityLabel={"App actions " + app.label}
              onPress={() => {
                Keyboard.dismiss();
                actions.current.manage(app);
              }}
              style={styles.tile}
            >
              <Text tone="muted" style={{ fontSize: 12, letterSpacing: 2 }}>
                •••
              </Text>
            </Pressable>
          )}
          {quickPin && (!options.locked || pinned) && (
            <Pressable
              accessibilityLabel={(pinned ? "Find " : "Pin ") + app.label}
              onPress={() => actions.current.choose(app.id)}
              style={styles.tile}
            >
              {glyph(
                renderStroke,
                pinned ? "check" : "push-pin",
                colors.muted,
                19,
              )}
            </Pressable>
          )}
        </PhonePart>
      );
    },
    [
      listVisit,
      pinnedIds,
      quickPin,
      renderStroke,
      colors,
      showLetters,
      renderArt,
      options.locked,
      external,
      appDetails,
      onOptionsChange,
    ],
  );
  function choose(id: string) {
    Keyboard.dismiss();
    pin(id);
    const row = placeTiles(visible, options.columns).findIndex((cells) =>
      cells.split(" ").includes(cover(id)),
    );
    requestAnimationFrame(() => {
      if (row < 0) board.current?.scrollToEnd({ animated: !reduceMotion });
      else
        board.current?.scrollTo({
          y: row * pitch,
          animated: !reduceMotion,
        });
    });
  }
  const pitch =
    (width - 2 * padding + Math.round(width * 0.02)) / options.columns;
  const drag = useStartDrag(board, pitch, { lift, shift, release, moving });
  function command(
    label: string,
    name: keyof typeof symbols,
    onPress: () => void,
  ) {
    return (
      <Pressable
        style={styles.tile}
        accessibilityLabel={label}
        onPress={onPress}
      >
        {glyph(renderStroke, name, colors.muted)}
      </Pressable>
    );
  }
  function arrow(name: "arrow-left" | "arrow-right", size: number) {
    return (
      <View
        style={[
          styles.tile,
          {
            minWidth: 0,
            minHeight: 0,
            width: size,
            height: size,
            borderRadius: size / 2,
            borderWidth: 2,
            borderColor: colors.foreground,
          },
        ]}
      >
        {glyph(renderStroke, name, colors.foreground, size - 12)}
      </View>
    );
  }
  const startPage = (
    <ScrollView
      {...drag.scroll}
      showsVerticalScrollIndicator={false}
      ref={board}
      contentContainerStyle={{ padding }}
    >
      <PhoneStart
        key={boardVisit}
        {...motion}
        show={!start || motion.show}
        speed={prepared ? 0 : nav.speed}
        onEntered={start ? motion.onEntered : undefined}
        onExited={start ? exited : undefined}
        style={{ zIndex: moving ? 1 : 0 }}
        layout={visible}
        reflow={{ selected: selection, moving, position: drag.position }}
        width={width - 2 * padding}
        columns={options.columns}
        gap={Math.round(width * 0.02)}
        renderTile={({ id, span }, size) => {
          const app = inventory.get(id)!;
          const group = folderFor(id);
          const label = group?.name ?? app.label;
          const handles = editing && selection === id && !travelling;
          const cornerStyle = [
            styles.tile,
            styles.corner,
            {
              borderColor: colors.foreground,
              backgroundColor: colors.background,
            },
          ];
          const { art, preview, active } = tile(app, span.columns);
          const face = [
            StyleSheet.absoluteFill,
            styles.tile,
            { backgroundColor: colors.accent },
          ];
          const cell = backdrop.get(id);
          const wallpaper = cell && (
            <View
              pointerEvents="none"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{
                position: "absolute",
                start: -cell.column * pitch,
                top: -cell.row * pitch,
                width: width - 2 * padding,
                height: cell.rows * pitch - Math.round(width * 0.02),
                opacity: 0.53,
              }}
            >
              {props.wallpaper}
            </View>
          );
          const front = (
            <>
              {wallpaper}
              {group ? (
                <View
                  style={{
                    width: size.height * 0.72,
                    height: size.height * 0.72,
                    flexDirection: "row",
                    flexWrap: "wrap",
                  }}
                >
                  {members(group)
                    .slice(0, 4)
                    .map((child) => (
                      <View
                        key={child.id}
                        style={{
                          width: "50%",
                          height: "50%",
                          alignItems: "center",
                          justifyContent: "center",
                          transform: [
                            { scale: Math.min(1, size.height / 152) },
                          ],
                        }}
                      >
                        {renderArt(child, "list", {
                          active: false,
                          size: "small",
                        })}
                      </View>
                    ))}
                </View>
              ) : (
                art
              )}
              {!options.hideLabels && span.columns > 1 && (
                <Text
                  numberOfLines={1}
                  tone="onAccent"
                  style={[
                    styles.label,
                    !group &&
                      props.captionColor && {
                        color: props.captionColor(app) ?? colors.onAccent,
                      },
                    {
                      fontSize: Math.max(
                        12,
                        Math.min(
                          20,
                          width * (options.columns === 6 ? 0.032 : 0.043),
                        ),
                      ),
                    },
                  ]}
                >
                  {label}
                </Text>
              )}
            </>
          );
          return (
            <>
              <Pressable
                pressFeedback={!moving}
                accessibilityLabel={(editing ? "Edit " : "Open ") + label}
                {...(!options.locked ? drag.gesture(id) : {})}
                onPress={() => open(app)}
                style={[
                  size,
                  styles.tile,
                  {
                    backgroundColor: preview ? "transparent" : colors.accent,

                    borderColor: colors.foreground,
                    borderWidth: !moving && selection === id ? 3 : 0,
                  },
                ]}
              >
                {preview ? (
                  <LiveFace
                    {...preview}
                    active={active}
                    front={<View style={face}>{front}</View>}
                    back={
                      <View style={face}>
                        {wallpaper}
                        {preview.back}
                      </View>
                    }
                  />
                ) : (
                  front
                )}
              </Pressable>
              {handles && (
                <>
                  <Pressable
                    style={[...cornerStyle, { top: -8 }]}
                    disabled={!!moving}
                    accessibilityLabel={(group ? "Ungroup " : "Unpin ") + label}
                    onPress={unpin}
                  >
                    <Text variant="title">×</Text>
                  </Pressable>
                  <Pressable
                    style={[...cornerStyle, { bottom: -8 }]}
                    disabled={!!moving}
                    accessibilityLabel={"Resize " + label}
                    onPress={cycleSize}
                  >
                    <Text variant="title">
                      {span.columns === 1 ? "↗" : "↙"}
                    </Text>
                  </Pressable>
                </>
              )}
            </>
          );
        }}
      />
      <View
        style={[
          styles.row,
          { marginTop: padding * 2 },
          !motion.show && { opacity: 0 },
        ]}
        pointerEvents={motion.show ? "auto" : "none"}
        accessibilityElementsHidden={!motion.show}
        importantForAccessibility={motion.show ? "auto" : "no-hide-descendants"}
      >
        {props.settingsId && command("Launcher settings", "gear", showSettings)}
        {canUndo && !editing && command("Undo", "undo", revert)}
        {!options.locked &&
          !!visible.length &&
          !selection &&
          command(
            editing ? "done" : "Edit tiles",
            editing ? "check" : "edit",
            () => (editing ? closeEditor() : edit(true)),
          )}
        <Pressable
          accessibilityLabel="All apps"
          style={[styles.tile, { marginStart: "auto" }]}
          onPress={() => change("apps")}
        >
          {arrow("arrow-right", 36)}
        </Pressable>
      </View>
    </ScrollView>
  );
  const appList = (
    <PhonePage
      {...motion}
      show={start || motion.show}
      direction={motion.show ? "backward" : "forward"}
      preset="apps"
      speed={prepared ? 0 : nav.speed}
      version={nav.version}
      onEntered={!start ? motion.onEntered : undefined}
      onExited={!start ? exited : undefined}
      style={{ flex: 1 }}
    >
      <PhonePart
        key={listVisit}
        part="heading"
        style={[
          styles.row,
          { paddingHorizontal: padding, marginVertical: padding / 2 },
        ]}
      >
        <Pressable
          accessibilityLabel="Back to tiles"
          onPress={() => change("start")}
          style={styles.tile}
        >
          {arrow("arrow-left", 30)}
        </Pressable>
        <View
          style={{
            flex: 1,
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: colors.surface,
            paddingStart: 10,
          }}
        >
          {glyph(renderStroke, "search", colors.foreground, 19)}
          <TextBox
            placeholder="search"
            accessibilityLabel="Search apps"
            value={term}
            returnKeyType="search"
            onSubmitEditing={() => {
              const first = groups[0]?.items[0];
              if (first && term.trim()) {
                Keyboard.dismiss();
                open(first);
              }
            }}
            autoCapitalize="none"
            onChangeText={(value) => {
              search(value);
              list.current?.scrollToOffset({ offset: 0, animated: false });
            }}
            style={{ flex: 1 }}
          />
        </View>
        <Pressable
          accessibilityLabel="Jump to a letter"
          onPress={() => {
            Keyboard.dismiss();
            showLetters(true);
          }}
          style={styles.tile}
        >
          <Text>a–z</Text>
        </Pressable>
      </PhonePart>
      {concealed.length > 0 && !options.locked && (
        <Pressable
          accessibilityLabel="Hidden apps"
          style={styles.tile}
          onPress={() => {
            Keyboard.dismiss();
            setMenu("");
          }}
        >
          <Text>Hidden apps</Text>
        </Pressable>
      )}
      <FlatList
        ref={list}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding }}
        data={data}
        getItemLayout={rowLayout}
        keyExtractor={rowKey}
        renderItem={renderRow}
        windowSize={3}
        initialNumToRender={16}
        maxToRenderPerBatch={8}
        ListEmptyComponent={<Text>No apps found</Text>}
      />
    </PhonePage>
  );
  const covered = !!folder || menu !== null || jump;
  const columns = width < 280 ? 4 : 5;
  const side = Math.floor(
    (Math.min(width - 2 * padding, 400) - (columns - 1) * 5) / columns,
  );
  return (
    <View style={{ flex: 1 }}>
      <View
        style={{ flex: 1 }}
        accessibilityElementsHidden={covered}
        importantForAccessibility={covered ? "no-hide-descendants" : "auto"}
      >
        <StartPager
          value={page}
          onValueChange={(next) => {
            Keyboard.dismiss();
            change(next);
          }}
          disabled={pagerDisabled}
          start={startPage}
          apps={appList}
        />
      </View>
      <LauncherPanels
        model={model}
        props={props}
        choose={choose}
        padding={padding}
        board={board}
      />
      {jump && (
        <ScrollView
          accessibilityViewIsModal
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: colors.background },
          ]}
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: padding,
            paddingVertical: Math.max(18, width * 0.05),
          }}
          showsVerticalScrollIndicator={false}
        >
          <Pressable
            accessible={false}
            pressFeedback={false}
            style={{ flex: 1, minHeight: 0 }}
            onPress={() => showLetters(false)}
          />
          <View
            style={[styles.grid, { width: columns * side + (columns - 1) * 5 }]}
          >
            {alphabet.map(({ key, enabled }) => (
              <Pressable
                accessibilityLabel={"Jump to " + key}
                key={key}
                disabled={!enabled}
                style={[
                  styles.tile,
                  {
                    backgroundColor: enabled ? colors.accent : colors.surface,
                    width: side,
                    height: side,
                    minWidth: 0,
                    minHeight: 0,
                  },
                ]}
                onPress={() => {
                  showLetters(false);
                  list.current?.scrollToOffset({
                    offset: offsets.get(key) ?? 0,
                    animated: !reduceMotion,
                  });
                }}
              >
                <Text
                  variant="title"
                  maxFontSizeMultiplier={1.35}
                  tone={enabled ? "onAccent" : "muted"}
                >
                  {key.toLowerCase()}
                </Text>
              </Pressable>
            ))}
            <Pressable
              accessibilityLabel="Close alphabet"
              style={[
                styles.tile,
                { width: side, height: side, marginStart: "auto" },
              ]}
              onPress={() => showLetters(false)}
            >
              {glyph(renderStroke, "close", colors.foreground, 23)}
            </Pressable>
          </View>
        </ScrollView>
      )}
      {!!notice && (
        <View style={[styles.editor, { backgroundColor: colors.surface }]}>
          {menuButton(notice, () => report(""))}
        </View>
      )}
    </View>
  );
}
