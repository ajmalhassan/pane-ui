import type { RefObject, ComponentRef } from "react";
import { StyleSheet, View, ScrollView } from "react-native";
import {
  pinSizes,
  type LauncherApp,
  type PinSize,
} from "./launcherModel.generated.js";
import type {
  useLauncher,
  LauncherSurfaceProps,
} from "./useLauncher.generated.js";
import { styles, menuButton, tool } from "./LauncherTools.js";
import { Text } from "./Typography.js";
import { TextBox } from "./PhoneControls.js";
import { Pressable } from "./Controls.js";
import { useTheme } from "./Theme.js";
export function LauncherPanels<T extends LauncherApp>({
  model,
  props,
  choose,
  padding,
  board,
}: {
  model: ReturnType<typeof useLauncher<T>>;
  props: LauncherSurfaceProps<T>;
  choose: (id: string) => void;
  padding: number;
  board: RefObject<ComponentRef<typeof ScrollView> | null>;
}) {
  const { renderArt, onOptionsChange, appDetails, external, pins } = props;
  const { colors, reduceMotion } = useTheme();
  const {
    menu,
    actionApp,
    shortcuts,
    runShortcut,
    alias,
    setAlias,
    hide,
    saveLabel,
    closeMenu,
    concealed,
    options,
    folder,
    folderFor,
    configure,
    composing,
    setFolder,
    saveFolder,
    choices,
    members,
    openMember,
    compact,
    collapse,
    above,
    unpin,
    details,
    inventory,
    editing,
    moving,
    selected,
    selectedIndex,
    selection,
    visible,
    update,
    closeEditor,
  } = model;

  return (
    <>
      {menu !== null && (
        <ScrollView
          accessibilityViewIsModal
          keyboardShouldPersistTaps="handled"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: colors.background },
          ]}
          contentContainerStyle={{ padding }}
        >
          <Text variant="title">{actionApp?.label ?? "hidden apps"}</Text>
          {actionApp ? (
            <>
              {onOptionsChange && !options.locked && (
                <>
                  {menuButton(
                    pins.some((p) => p.id === actionApp.id)
                      ? "Find on Start"
                      : "Pin to Start",
                    () => choose(actionApp.id),
                  )}
                  <TextBox
                    accessibilityLabel="App label"
                    value={alias}
                    maxLength={48}
                    placeholder="original label"
                    onChangeText={setAlias}
                    onSubmitEditing={saveLabel}
                  />
                  {menuButton("Save label", saveLabel)}
                  {actionApp.id !== props.settingsId &&
                    menuButton("Hide app", () => hide(actionApp))}
                  {pins.some((p) => p.id === actionApp.id) &&
                    menuButton("Unpin from Start", () => {
                      update({ type: "unpin", id: actionApp.id });
                      closeMenu();
                    })}
                </>
              )}
              {shortcuts.map((item) =>
                menuButton(item.label, () => runShortcut(item.id), item.id),
              )}
              {appDetails &&
                external?.(actionApp) &&
                menuButton("App info " + actionApp.label, () =>
                  details(actionApp),
                )}
            </>
          ) : (
            concealed.map((app) =>
              menuButton("Show " + app.label, () => hide(app), app.id),
            )
          )}
          {menuButton("Cancel", closeMenu)}
        </ScrollView>
      )}
      {folder && (
        <ScrollView
          accessibilityViewIsModal
          keyboardShouldPersistTaps="handled"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: colors.background },
          ]}
          contentContainerStyle={{ padding }}
        >
          <Text variant="title">{composing ? "folder" : folder.name}</Text>
          {composing ? (
            <>
              <TextBox
                autoFocus
                accessibilityLabel="Folder name"
                placeholder="folder name"
                maxLength={48}
                value={folder.name}
                onChangeText={(name) => setFolder({ ...folder, name })}
              />
              <View style={styles.row}>
                {tool(
                  "Save folder",
                  () => saveFolder(),
                  !folder.name.trim() || folder.ids.length < 2,
                )}
                {folderFor(folder.ids[0]) &&
                  tool("Ungroup", () => saveFolder(true))}
                {tool("Cancel", closeEditor)}
              </View>
              <Text>
                {inventory.get(folder.ids[0])?.label} + {folder.ids.length - 1}{" "}
                · choose pinned apps
              </Text>
              {choices.map((app) => {
                const added = folder.ids.includes(app.id);
                return (
                  <Pressable
                    key={app.id}
                    style={styles.row}
                    accessibilityLabel={
                      (added ? "Remove " : "Add ") + app.label
                    }
                    accessibilityState={{ selected: added }}
                    onPress={() =>
                      setFolder({
                        ...folder,
                        ids: added
                          ? folder.ids.filter((id) => id !== app.id)
                          : [...folder.ids, app.id],
                      })
                    }
                  >
                    <Text
                      variant="title"
                      tone={added ? "accentText" : "foreground"}
                    >
                      {added ? "✓" : "+"} {app.label}
                    </Text>
                  </Pressable>
                );
              })}
            </>
          ) : (
            <>
              <View style={styles.row}>
                {onOptionsChange &&
                  !options.locked &&
                  tool("Edit folder", () => configure(folder))}
                {tool("Close folder", closeEditor)}
              </View>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {members(folder).map((app) => (
                  <Pressable
                    key={app.id}
                    style={[
                      styles.tile,
                      {
                        width: "31%",
                        aspectRatio: 1,
                        backgroundColor: colors.accent,
                      },
                    ]}
                    accessibilityLabel={"Open " + app.label}
                    onPress={() => openMember(app)}
                  >
                    {renderArt(app, "list", { active: false, size: "small" })}
                    <Text tone="onAccent" numberOfLines={1}>
                      {app.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </>
          )}
        </ScrollView>
      )}
      {editing && !moving && selected && selectedIndex >= 0 && (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          style={[
            styles.editor,
            above && { top: 0, bottom: undefined },
            { backgroundColor: colors.surface, maxHeight: "65%" },
          ]}
        >
          {compact ? (
            <View style={styles.row}>
              <Text numberOfLines={1} style={{ flex: 1 }}>
                {folderFor(selection)?.name ?? selected.label}
              </Text>
              {tool("Options", () => collapse(false))}
              {tool("done", closeEditor)}
            </View>
          ) : (
            <>
              <Text variant="title">
                {folderFor(selection)?.name ?? selected.label}
              </Text>
              <View style={styles.row}>
                {(Object.keys(pinSizes) as PinSize[]).map((k) =>
                  tool(
                    k,
                    () =>
                      update({
                        type: "resize",
                        id: selection,
                        span: pinSizes[k],
                      }),
                    false,
                    visible[selectedIndex].span.columns === pinSizes[k].columns
                      ? colors.accent
                      : undefined,
                  ),
                )}
              </View>
              <View
                style={[
                  styles.row,
                  {
                    borderTopWidth: StyleSheet.hairlineWidth,
                    paddingTop: 6,
                    borderTopColor: colors.muted,
                  },
                ]}
              >
                {(
                  [
                    ["Move first", 0],
                    ["Earlier", selectedIndex - 1],
                    ["Later", selectedIndex + 1],
                  ] as const
                ).map(([label, index]) =>
                  tool(
                    label,
                    () => {
                      update({ type: "reorder", id: selection, index });
                      if (index === 0)
                        board.current?.scrollTo({
                          y: 0,
                          animated: !reduceMotion,
                        });
                    },
                    index < 0 ||
                      index === selectedIndex ||
                      index >= visible.length,
                  ),
                )}
              </View>
              <View style={styles.row}>
                {tool(folderFor(selection) ? "Ungroup" : "Unpin", unpin)}
                {onOptionsChange &&
                  tool(
                    folderFor(selection) ? "Edit folder" : "New folder",
                    () => configure(folderFor(selection)),
                  )}
                {tool("done", closeEditor)}
              </View>
            </>
          )}
        </ScrollView>
      )}
    </>
  );
}
