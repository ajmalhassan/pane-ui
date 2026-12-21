import { memo, useEffect, useState, useRef, useMemo, useCallback } from "react";
import { View, ScrollView, AppState } from "react-native";
import type { HomeHost, DeviceApp } from "./HomeHost";
import Storage from "@react-native-async-storage/async-storage";
import Svg, { Path } from "react-native-svg";
import { Image } from "expo-image";
import {
  PhoneFrame,
  pageTransitions,
  PhoneScreen,
  PhoneChange,
  PhoneCommandBar,
  useNavigation,
  Theme,
  PhonePart,
  SettingsPage,
  Text,
  Button,
  Pressable,
  TextBox,
  TimePicker,
  DatePicker,
  ToggleSwitch,
  AccentPicker,
  MessageBox,
  useTheme,
  phoneAccents,
  type PhoneAccent,
  type StackHandle,
  type TileLayout,
} from "@pane-ui/react-native";
import { glyphPaths, type GlyphName } from "@pane-ui/react-native/icons";
import { LiveFace } from "@pane-ui/react-native/live";
import {
  LauncherSurface,
  readStartOptions,
  restoreStartSnapshot,
  pruneFolders,
  devicePins,
  type LauncherSurfaceProps,
  restorePins,
  editPins,
} from "@pane-ui/react-native/launcher";
import {
  phoneApps,
  launcherPreset,
  launcherMotion,
  messagePath,
  artworkInk,
  starterPins,
  classicPins,
  startSwitches,
  perform,
  utilityPage,
  tilePreview,
  shoppingList,
  keys,
  calculate,
  readout,
  clockTime,
  newRecord,
  editorFields,
  eventStart,
  alarmOrder,
  saveRecord,
  readLibrary,
  type LocalRecord,
} from "./start-assets/launcher";
import { Weather, WeatherTile } from "./WeatherApp";
import { Airwaves } from "./Airwaves";
import { PhotosHub } from "./PhotosHub";
import {
  Calendar,
  Shopping,
  People,
  Contact,
  Threads,
  Utilities,
  Conversation,
  Icon as CommandIcon,
} from "./LauncherApps";
import { Phone81 } from "./Phone81";
import { photos, contactPortraits, Shade } from "./StartTiles";

const key = "pane-launcher-v1";
function renderStroke(path: string, color: string, size: number) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={path}
        stroke={color}
        fill="none"
        strokeWidth={2}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

const Icon = memo(function Icon({
  name,
  size,
}: {
  name: GlyphName;
  size: number;
}) {
  const { colors } = useTheme();
  if (name === "chat")
    return (
      <Svg width={size} height={size} viewBox="0 0 32 32">
        <Path fillRule="evenodd" d={messagePath} fill={colors.onAccent} />
      </Svg>
    );
  return (
    <Svg width={size} height={size} viewBox="0 0 256 256">
      <Path d={glyphPaths[name]} fill={colors.onAccent} />
    </Svg>
  );
});
// Only theme known personal packages. Keep the system badge on profile icons.
const familiar: Record<string, GlyphName> = {
  "com.google.android.dialer": "phone",
  "com.android.dialer": "phone",
  "com.google.android.contacts": "users",
  "com.android.contacts": "users",
  "com.google.android.apps.messaging": "chat",
  "com.android.mms": "chat",
  "com.android.camera2": "camera",
  "com.google.android.GoogleCamera": "camera",
  "com.android.camera": "camera",
  "com.android.cameraextensions": "camera",
  "com.google.android.calendar": "calendar-blank",
  "com.android.calendar": "calendar-blank",
  "com.google.android.apps.photos": "image",
  "com.android.gallery3d": "image",
  "com.google.android.deskclock": "alarm",
  "com.android.deskclock": "alarm",
  "com.google.android.calculator": "calculator",
  "com.android.calculator2": "calculator",
  "com.google.android.gm": "envelope-simple",
  "com.google.android.apps.maps": "map-trifold",
  "com.android.chrome": "globe",
  "com.android.vending": "shopping-bag",
  "com.android.settings": "gear",
};
function TimeTile({
  calendar,
  wide,
  active,
  size,
}: {
  calendar: boolean;
  wide: boolean;
  active: boolean;
  size: number;
}) {
  const [now, tick] = useState(() => new Date());
  useEffect(() => {
    if (!active) return;
    let timer: ReturnType<typeof setTimeout>;
    function refresh() {
      clearTimeout(timer);
      if (AppState.currentState !== "active") return;
      const date = new Date();
      tick(date);
      timer = setTimeout(
        refresh,
        calendar
          ? new Date(
              date.getFullYear(),
              date.getMonth(),
              date.getDate() + 1,
            ).getTime() -
              date.getTime() +
              100
          : 60050 - (date.getTime() % 60000),
      );
    }
    refresh();
    const sub = AppState.addEventListener("change", refresh);
    return () => {
      sub.remove();
      clearTimeout(timer);
    };
  }, [calendar, active]);
  if (calendar && wide)
    return (
      <View
        style={{
          width: "92%",
          height: "100%",
          paddingTop: size * 0.13,
          flexDirection: "row",
          justifyContent: "space-between",
        }}
      >
        <Text
          tone="onAccent"
          style={{
            fontSize: size * 0.3,
            fontWeight: "300",
            paddingTop: size * 0.06,
          }}
        >
          {now.toLocaleDateString("en-US", { weekday: "long" })}
          {"\n"}
          {now.toLocaleDateString("en-US", { month: "long" })}
        </Text>
        <Text
          tone="onAccent"
          style={{
            fontSize: size,
            fontWeight: "200",
            lineHeight: 1.1 * size,
            letterSpacing: -0.04 * size,
          }}
        >
          {now.getDate()}
        </Text>
      </View>
    );
  return (
    <Text
      tone="onAccent"
      numberOfLines={1}
      adjustsFontSizeToFit
      style={{ fontSize: size, fontWeight: "200" }}
    >
      {calendar
        ? now.getDate()
        : now.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
          })}
    </Text>
  );
}
function Calculator() {
  const [tokens, setTokens] = useState<string[]>([]);
  const { colors } = useTheme();
  const [height, measure] = useState(580);
  return (
    <View
      style={{ flex: 1, padding: 5, justifyContent: "flex-end", gap: 6 }}
      onLayout={(e) => measure(e.nativeEvent.layout.height)}
    >
      <PhonePart part="title">
        <Text
          style={{
            textAlign: "right",
            fontSize: Math.min(78, height * 0.13),
            fontWeight: "300",
            paddingRight: 10,
            marginBottom: 10,
          }}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {readout(calculate(tokens))}
        </Text>
      </PhonePart>
      {Array.from({ length: 6 }, (_, row) => (
        <PhonePart key={row} style={{ flexDirection: "row", gap: 6 }}>
          {keys.slice(4 * row, 4 * row + 4).map((k) => (
            <Pressable
              key={k}
              accessibilityLabel={k}
              style={{
                flex: k === "0" ? 2 : 1,
                minWidth: 0,
                minHeight: 36,
                height: Math.min(98, height * 0.121),
                alignItems: "center",
                justifyContent: "center",
                backgroundColor:
                  k === "="
                    ? colors.accent
                    : /^[0-9.]$/.test(k)
                      ? colors.surface
                      : colors.muted + "44",
              }}
              onPress={() => setTokens((t) => [...t, k])}
            >
              <Text
                variant="title"
                tone={k === "=" ? "onAccent" : "foreground"}
              >
                {k}
              </Text>
            </Pressable>
          ))}
        </PhonePart>
      ))}
    </View>
  );
}
function Editor({
  section,
  entry,
  day,
  save,
  remove,
}: {
  section: string;
  entry?: LocalRecord;
  day: Date;
  save: (row: LocalRecord) => void;
  remove: () => void;
}) {
  const fields = editorFields[section];
  const [title, setTitle] = useState(entry?.title ?? "");
  const [text, setText] = useState(entry?.text ?? "");
  const [date, setDate] = useState(
    () =>
      new Date(
        entry?.when ??
          (section === "calendar" ? eventStart(day) : Date.now() + 60000),
      ),
  );
  return (
    <PhoneScreen
      header={
        <PhonePart part="title">
          <Text variant="display" numberOfLines={1} adjustsFontSizeToFit>
            {entry ? "edit " : "new "}
            {fields.noun}
          </Text>
        </PhonePart>
      }
      bottom={
        <PhoneCommandBar
          commands={[
            {
              label: "save",
              icon: <CommandIcon name="floppy-disk" />,
              disabled: !title.trim(),
              onPress: () =>
                save({
                  ...(entry ?? newRecord(section, title)),
                  title: title.trim(),
                  text,
                  when: date.getTime(),
                }),
            },
            ...(entry
              ? [
                  {
                    label: "delete",
                    icon: <CommandIcon name="trash" />,
                    onPress: remove,
                  },
                ]
              : []),
          ]}
        />
      }
    >
      <PhonePart part="content" style={{ gap: 12, paddingVertical: 10 }}>
        <TextBox
          accessibilityLabel="Title"
          placeholder="Title"
          value={title}
          onChangeText={setTitle}
        />
        {fields.date && (
          <DatePicker label="Date" value={date} onValueChange={setDate} />
        )}
        {fields.time && (
          <TimePicker label="Time" value={date} onValueChange={setDate} />
        )}
        {fields.body && (
          <TextBox
            accessibilityLabel="Body"
            placeholder="Details"
            multiline
            style={{
              minHeight: 160,
              textAlignVertical: "top",
              paddingVertical: 10,
            }}
            value={text}
            onChangeText={setText}
          />
        )}
      </PhonePart>
    </PhoneScreen>
  );
}
function Camera({ save }: { save: (index: number) => void }) {
  const [scene, setScene] = useState(0);
  const [shot, setShot] = useState(false);
  const nav = useNavigation();
  return (
    <PhoneScreen
      header={
        <PhonePart part="title">
          <Text variant="display">camera</Text>
        </PhonePart>
      }
      bottom={
        <PhonePart part="bar" style={{ gap: 10, paddingTop: 10 }}>
          <Text>{shot ? "Saved to Camera Roll" : "Sample scenes"}</Text>
          <PhoneCommandBar
            commands={[
              {
                label: "camera roll",
                icon: <CommandIcon name="image" />,
                onPress: () => nav.navigate("photos"),
              },
              {
                label: "Take photo",
                icon: <CommandIcon name="camera" />,
                onPress: () => {
                  save(scene);
                  setShot(true);
                },
              },
              {
                label: "Next scene",
                icon: <CommandIcon name="skip-forward" />,
                onPress: () => {
                  setScene((scene + 1) % photos.length);
                  setShot(false);
                },
              },
            ]}
          />
        </PhonePart>
      }
    >
      <PhonePart part="content" style={{ flex: 1 }}>
        <PhoneChange
          value={scene + (shot ? 100 : 0)}
          effect="fade"
          style={{ flex: 1 }}
        >
          <Image
            alt=""
            source={photos[scene]}
            style={{ width: "100%", flex: 1, minHeight: 140 }}
          />
        </PhoneChange>
      </PhonePart>
    </PhoneScreen>
  );
}
export function Launcher({
  width,
  back,
  host,
}: {
  width: number;
  back?: () => void;
  host?: HomeHost;
}) {
  const stack = useRef<StackHandle>(null);
  const [homeRequest, requestHome] = useState(0);
  const [page, setPage] = useState<"start" | "apps">("start");
  const [options, setOptions] = useState(() => readStartOptions());
  const [backup, setBackup] =
    useState<ReturnType<typeof restoreStartSnapshot>>(null);
  const [pins, setPins] = useState<TileLayout>(starterPins);
  const [day, selectDay] = useState(() => new Date());
  const [rows, setRows] = useState<LocalRecord[]>([]);
  const [ready, setReady] = useState(false);
  const [light, setLight] = useState(false);
  const [accent, setAccent] = useState<PhoneAccent>("cobalt");
  const [quiet, setQuiet] = useState(false);
  const [alarm, ring] = useState("");
  // Don't paint a lone Settings tile at the origin before device pins resolve.
  const [catalogReady, setCatalogReady] = useState(!host?.deviceFirst);
  const [installed, setInstalled] = useState<DeviceApp[]>([]);
  const [originalIcons, setOriginalIcons] = useState(false);
  const [samples, showSamples] = useState(!host?.deviceFirst);
  const seed = useRef(!!host?.deviceFirst);
  const apps = useMemo(
    () => [
      ...phoneApps.filter((app) => samples || app.id === "settings"),
      ...installed,
    ],
    [installed, samples],
  );
  const [held, setHeld] = useState(false);
  const [deviceError, setDeviceError] = useState(false);
  const home = useCallback(() => {
    setPage("start");
    requestHome((n) => n + 1);
    stack.current?.home();
  }, []);
  useEffect(() => {
    if (!ready || !host) return;
    return host.connect({
      home,
      catalog: (entries) => {
        setCatalogReady(true);
        setInstalled(entries);
        if (seed.current && entries.length) {
          seed.current = false;
          setPins(
            devicePins(
              entries.filter((app) => app.personal !== false),
              "settings",
            ),
          );
        }
      },
      role: setHeld,
      removed: (prefix) => {
        const remove = (list: TileLayout) =>
          list.filter((p) => !p.id.startsWith(prefix));
        function forget(value: typeof options) {
          const keep = (id: string) => !id.startsWith(prefix);
          return readStartOptions({
            ...value,
            hidden: value.hidden.filter(keep),
            labels: Object.fromEntries(
              Object.entries(value.labels).filter(([id]) => keep(id)),
            ),
            folders: value.folders.map((folder) => ({
              ...folder,
              ids: folder.ids.filter(keep),
            })),
          });
        }
        setPins(remove);
        setOptions(forget);
        setBackup(
          (prev) =>
            prev && { pins: remove(prev.pins), options: forget(prev.options) },
        );
      },
      error: () => {
        setCatalogReady(true);
        setDeviceError(true);
      },
    });
  }, [host, ready, home]);
  const [failure, warn] = useState(false);
  useEffect(() => {
    let canceled = false;
    void Storage.getItem(key)
      .then((json) => {
        if (!json || canceled) return;
        const data = JSON.parse(json);
        const saved = restorePins(data?.pins, phoneApps, !host);
        if (saved) {
          seed.current = false;
          setPins(saved);
          setOptions(pruneFolders(readStartOptions(data?.options), saved));
          showSamples(!host || data?.samples !== false);
        }
        setBackup(restoreStartSnapshot(data?.backup, phoneApps, !host));
        setRows(readLibrary(JSON.stringify(data?.rows)));
        if (Object.hasOwn(phoneAccents, data?.accent)) setAccent(data.accent);
        setOriginalIcons(data?.originalIcons === true);
        setLight(data?.light === true);
        setQuiet(data?.quiet === true);
      })
      .catch(() => warn(true))
      .finally(() => {
        if (!canceled) setReady(true);
      });
    return () => {
      canceled = true;
    };
  }, [host]);
  useEffect(() => {
    if (ready && !seed.current)
      void Storage.setItem(
        key,
        JSON.stringify({
          pins,
          rows,
          light,
          accent,
          quiet,
          options,
          backup,
          samples,
          originalIcons,
        }),
      ).catch(() => warn(true));
  }, [
    pins,
    rows,
    light,
    accent,
    quiet,
    ready,
    options,
    backup,
    samples,
    originalIcons,
  ]);
  function save(row: LocalRecord) {
    if (row.id.startsWith("calendar/")) selectDay(new Date(row.when));
    setRows((old) => saveRecord(old, row));
  }
  useEffect(() => {
    if (alarm) return;
    const timer = setInterval(() => {
      const now = new Date();
      const due = rows.find(
        (item) =>
          item.id.startsWith("alarms/") &&
          item.enabled &&
          new Date(item.when).getHours() === now.getHours() &&
          new Date(item.when).getMinutes() === now.getMinutes(),
      );
      if (due) {
        ring(due.title);
        save({ ...due, enabled: false });
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [alarm, rows]);
  const renderArt = useCallback<
    LauncherSurfaceProps<(typeof apps)[number]>["renderArt"]
  >(
    (app, where, { size, active }) => {
      if ("device" in app) {
        const scale = options.columns === 6 ? 2 / 3 : 1;
        const pkg = app.id.slice(app.id.indexOf(":") + 1, app.id.indexOf("/"));
        const icon = familiar[pkg];
        if (where === "tile" && !originalIcons && app.personal && icon) {
          if (
            size !== "small" &&
            (icon === "alarm" || icon === "calendar-blank")
          )
            return (
              <TimeTile
                calendar={icon === "calendar-blank"}
                wide={size === "wide"}
                active={active}
                size={
                  width *
                  scale *
                  (icon === "alarm" ? 0.097 : size === "wide" ? 0.22 : 0.16)
                }
              />
            );
          return (
            <Icon
              name={icon}
              size={width * scale * (size === "small" ? 0.105 : 0.175)}
            />
          );
        }
        const edge =
          where === "list"
            ? 40
            : scale * width * (size === "small" ? 0.15 : 0.21);
        return app.image ? (
          <Image
            alt=""
            source={{ uri: app.image }}
            style={{ width: edge, height: edge }}
            cachePolicy="memory"
          />
        ) : (
          <Icon name="gear" size={edge} />
        );
      }
      const glyph = (
        <Icon
          name={app.icon}
          size={
            where === "tile"
              ? width *
                (options.columns === 6 ? 2 / 3 : 1) *
                (size === "small" ? 0.11 : 0.16)
              : 30
          }
        />
      );
      if (where === "list" || size === "small") return glyph;
      const picture = (index: number) => (
        <Image
          alt=""
          source={
            index === 0 ? require("./start-assets/coast.webp") : photos[0]
          }
          style={{ width: "100%", height: "100%" }}
        />
      );
      if (app.id === "photos")
        return (
          <>
            <LiveFace
              motion="pan"
              active={active}
              front={picture(0)}
              back={picture(1)}
            />
            <Shade />
          </>
        );
      if (app.id === "people") {
        const columns = size === "wide" ? 6 : 3;
        const portrait = (i: number) => (
          <Image
            alt=""
            source={contactPortraits[i % 9]}
            style={{ width: "100%", height: "100%" }}
          />
        );
        return (
          <View
            style={{
              width: "100%",
              height: "100%",
              flexDirection: "row",
              flexWrap: "wrap",
            }}
          >
            {Array.from({ length: 3 * columns }, (_, i) => (
              <View
                key={i}
                style={{
                  width: columns === 3 ? "33.33%" : "16.66%",
                  height: "33.33%",
                }}
              >
                {i === 2 || i === 6 || i === 13 ? (
                  <LiveFace
                    active={active}
                    motion="cell"
                    axis={i === 6 ? "y" : "x"}
                    front={portrait(i)}
                    back={portrait(i + 4)}
                    delay={i * 530}
                    hold={6600}
                  />
                ) : (
                  portrait(i)
                )}
              </View>
            ))}
            <Shade />
          </View>
        );
      }
      if (app.id === "weather")
        return (
          <WeatherTile
            rows={rows}
            edge={width * (options.columns === 6 ? 0.28 : 0.43)}
          />
        );
      if (app.id === "shopping") {
        const { items, remaining, summary } = shoppingList(rows);
        if (!items.length) return glyph;
        const edge = width * (options.columns === 6 ? 0.28 : 0.43);
        return (
          <View style={{ width: "90%", marginBottom: edge * 0.12 }}>
            <Text
              tone="onAccent"
              numberOfLines={1}
              adjustsFontSizeToFit
              style={{ fontWeight: "300", fontSize: edge * 0.22 }}
            >
              {summary}
            </Text>
            <Text
              tone="onAccent"
              numberOfLines={1}
              style={{ fontSize: edge * 0.15 }}
            >
              {remaining[0]?.title}
            </Text>
          </View>
        );
      }
      if (app.id === "calendar")
        return (
          <TimeTile
            active={active}
            calendar
            wide={size === "wide"}
            size={
              width *
              (options.columns === 6 ? 2 / 3 : 1) *
              (size === "wide" ? 0.22 : 0.16)
            }
          />
        );
      return glyph;
    },
    [width, originalIcons, options.columns, rows],
  );
  if (!ready || !catalogReady)
    return (
      <View style={{ flex: 1, backgroundColor: light ? "white" : "black" }} />
    );
  return (
    <View
      style={
        host
          ? { flex: 1, backgroundColor: light ? "white" : "black" }
          : { height: Math.max(490, width * 1.68) }
      }
    >
      <PhoneFrame
        initialRoute="start"
        handle={stack}
        accent={accent}
        mode={light ? "light" : "dark"}
        speed={quiet ? 0 : 1}
        onExit={back}
        navigationBar={!host}
        onStart={home}
        onSearch={() => {
          home();
          setPage("apps");
        }}
        renderStart={(_, presence) => (
          <LauncherSurface
            width={width}
            presence={presence}
            homeRequest={homeRequest}
            page={page}
            onPageChange={setPage}
            apps={apps}
            getShortcuts={host?.shortcuts && ((app) => host.shortcuts!(app.id))}
            launchShortcut={
              host?.launchShortcut &&
              ((app, id) => host.launchShortcut!(app.id, id))
            }
            appDetails={host?.details && ((app) => host.details!(app.id))}
            external={(app) => "device" in app}
            launchExternal={host && ((app) => host.launch(app.id))}
            pins={pins}
            options={options}
            onOptionsChange={setOptions}
            settingsId="settings"
            wallpaper={
              options.wallpaper ? (
                <Image
                  alt=""
                  source={require("./start-assets/coast.webp")}
                  style={{ width: "100%", height: "100%" }}
                />
              ) : undefined
            }
            onPinsChange={setPins}
            captionColor={artworkInk}
            renderArt={renderArt}
            renderStroke={renderStroke}
            renderBack={(app) => {
              if ("device" in app) return null;
              if (app.id === "weather")
                return {
                  motion: "turn",
                  back: (
                    <WeatherTile
                      rows={rows}
                      edge={width * (options.columns === 6 ? 0.28 : 0.43)}
                      tomorrow
                    />
                  ),
                };
              const preview = tilePreview(app.id, rows, pins.length);
              return preview
                ? {
                    motion: preview.motion,
                    delay:
                      Math.max(
                        0,
                        phoneApps.findIndex((item) => item.id === app.id),
                      ) * 570,
                    back: (
                      <Text
                        numberOfLines={3}
                        variant="title"
                        tone="onAccent"
                        style={
                          app.id === "shopping"
                            ? {
                                width: "90%",
                                fontSize:
                                  width *
                                  (options.columns === 6 ? 0.045 : 0.069),
                              }
                            : { padding: 10 }
                        }
                      >
                        {preview.text}
                      </Text>
                    ),
                  }
                : null;
            }}
          />
        )}
        transitionFor={(from, to) => pageTransitions[launcherMotion(from, to)]}
        preset={launcherPreset}
        render={(route, nav) => {
          const shared = {
            width,
            homeLabel: "Back to launcher",
            home: nav.back,
          };
          const other = utilityPage(
            route,
            rows,
            pins.map((p) => p.id),
            options.locked,
          );
          if (other)
            return (
              <Utilities
                page={other}
                run={(action) =>
                  perform(
                    action,
                    (id) => nav.navigate(id, { selectedId: action }),
                    (id) => {
                      if (!options.locked)
                        setPins((prev) =>
                          editPins(prev, { type: "pin", id }, apps),
                        );
                      setPage("start");
                      nav.home();
                    },
                    save,
                  )
                }
              />
            );
          if (route === "calculator") return <Calculator />;
          if (route === "camera")
            return (
              <Camera
                save={(index) =>
                  save(newRecord("camera", "snapshot", String(index)))
                }
              />
            );
          if (route === "settings")
            return (
              <SettingsPage title="settings">
                {host && (
                  <PhonePart>
                    <Button
                      disabled={held}
                      label={held ? "Default Home app" : "Choose Home app"}
                      onPress={() =>
                        void host
                          .requestHome()
                          .catch(() => setDeviceError(true))
                      }
                    />
                  </PhonePart>
                )}
                <PhonePart>
                  <Text tone="accentText" variant="title">
                    start+theme
                  </Text>
                </PhonePart>
                <PhonePart>
                  <ToggleSwitch
                    label="Light background"
                    value={light}
                    onValueChange={setLight}
                  />
                </PhonePart>
                <PhonePart>
                  <ToggleSwitch
                    label="Reduce motion"
                    value={quiet}
                    onValueChange={setQuiet}
                  />
                </PhonePart>
                <PhonePart>
                  <AccentPicker value={accent} onValueChange={setAccent} />
                </PhonePart>
                <PhonePart>
                  <Text tone="accentText" variant="title">
                    start screen
                  </Text>
                </PhonePart>
                <PhonePart>
                  <ToggleSwitch
                    label="Show more tiles"
                    value={options.columns === 6}
                    onValueChange={(value) =>
                      setOptions({ ...options, columns: value ? 6 : 4 })
                    }
                  />
                </PhonePart>
                {startSwitches.map(([key, label]) => (
                  <PhonePart key={key}>
                    <ToggleSwitch
                      label={label}
                      value={options[key]}
                      onValueChange={(value) =>
                        setOptions({ ...options, [key]: value })
                      }
                    />
                  </PhonePart>
                ))}
                {host && (
                  <PhonePart style={{ gap: 12 }}>
                    <Text variant="title" tone="accentText">
                      device
                    </Text>
                    <ToggleSwitch
                      label="Original app icons"
                      value={originalIcons}
                      onValueChange={setOriginalIcons}
                    />
                    <ToggleSwitch
                      label="Show sample apps"
                      value={samples}
                      onValueChange={showSamples}
                    />
                    <Button
                      variant="subtle"
                      label="Use device layout"
                      disabled={!installed.length}
                      onPress={() => {
                        seed.current = false;
                        setOptions(readStartOptions());
                        showSamples(false);
                        setPins(
                          devicePins(
                            installed.filter((app) => app.personal !== false),
                            "settings",
                          ),
                        );
                        home();
                      }}
                    />
                    {host.systemSettings && (
                      <Button
                        variant="subtle"
                        label="Android settings"
                        onPress={() =>
                          void host
                            .systemSettings?.()
                            .catch(() => setDeviceError(true))
                        }
                      />
                    )}
                    {host.homeSettings && (
                      <Button
                        variant="subtle"
                        label="Change default launcher"
                        onPress={() =>
                          void host
                            .homeSettings?.()
                            .catch(() => setDeviceError(true))
                        }
                      />
                    )}
                  </PhonePart>
                )}
                <PhonePart>
                  <Text tone="accentText" variant="title">
                    layouts
                  </Text>
                </PhonePart>
                <Button
                  label="Save Start layout"
                  onPress={() => setBackup({ pins, options })}
                />
                {backup && (
                  <Button
                    variant="subtle"
                    label="Restore saved layout"
                    onPress={() => {
                      seed.current = false;
                      setPins(backup.pins);
                      setOptions(backup.options);
                      if (
                        backup.pins.some(
                          (p) =>
                            p.id !== "settings" &&
                            phoneApps.some((a) => a.id === p.id),
                        )
                      )
                        showSamples(true);
                      home();
                    }}
                  />
                )}
                <Button
                  variant="subtle"
                  label="Classic layout"
                  onPress={() => {
                    seed.current = false;
                    showSamples(true);
                    setOptions(readStartOptions());
                    setPins(classicPins);
                    setPage("start");
                    nav.home();
                  }}
                />
                <Button
                  variant="subtle"
                  label="Restore sample layout"
                  onPress={() => {
                    seed.current = false;
                    showSamples(true);
                    setOptions(readStartOptions());
                    setPins(starterPins);
                    setPage("start");
                    nav.home();
                  }}
                />
              </SettingsPage>
            );
          if (route === "weather")
            return <Weather active={nav.active} rows={rows} save={save} />;
          if (route === "shopping") return <Shopping rows={rows} save={save} />;
          if (route === "calendar")
            return <Calendar day={day} select={selectDay} rows={rows} />;
          if (route === "people") return <People width={width} />;
          if (route === "messaging" || route === "recipients")
            return <Threads rows={rows} recipients={route === "recipients"} />;
          if (route.startsWith("chat:"))
            return (
              <Conversation
                index={Number(route.slice(5))}
                save={save}
                rows={rows}
              />
            );
          if (route.startsWith("contact:"))
            return <Contact rows={rows} index={Number(route.slice(8))} />;
          if (route === "phone" || route.startsWith("phone:"))
            return (
              <Theme mode="dark" style={{ flex: 1 }}>
                <Phone81
                  {...shared}
                  embedded
                  initialNumber={route.split(":")[1]}
                  records={rows}
                  onSave={save}
                />
              </Theme>
            );
          if (route === "photos")
            return (
              <PhotosHub
                embedded
                {...shared}
                snapshots={rows
                  .filter((row) => row.id.startsWith("camera/"))
                  .map((row) => ({ id: row.id, index: Number(row.text) }))}
              />
            );
          if (route === "music")
            return (
              <ScrollView>
                <Airwaves {...shared} embedded />
              </ScrollView>
            );
          if (route.startsWith("edit:")) {
            const id = route.slice("edit:".length);
            const [section] = id.split("/");
            return (
              <Editor
                day={day}
                section={section}
                entry={rows.find((row) => row.id === id)}
                save={(item) => {
                  save(item);
                  nav.back();
                }}
                remove={() => {
                  setRows((prev) => prev.filter((row) => row.id !== id));
                  nav.back();
                }}
              />
            );
          }
          const items = rows.filter((item) => item.id.startsWith(route + "/"));
          if (route === "alarms") items.sort(alarmOrder);

          return (
            <PhoneScreen
              header={
                <PhonePart part="title">
                  <Text variant="display">{route}</Text>
                </PhonePart>
              }
              bottom={
                <PhoneCommandBar
                  commands={[
                    {
                      label: "new " + editorFields[route].noun,
                      icon: <CommandIcon name="plus" />,
                      onPress: () => nav.navigate("edit:" + route),
                    },
                  ]}
                />
              }
            >
              {route === "alarms" && (
                <PhonePart>
                  <Text>Reminders while this launcher is open</Text>
                </PhonePart>
              )}
              {!items.length && (
                <PhonePart>
                  <Text tone="muted" style={{ marginTop: 14 }}>
                    No {route} yet
                  </Text>
                </PhonePart>
              )}
              {items.map((item) => (
                <PhonePart key={item.id} itemId={item.id}>
                  <Pressable
                    onPress={() =>
                      nav.navigate("edit:" + item.id, {
                        selectedId: item.id,
                      })
                    }
                  >
                    <Text variant={route === "alarms" ? "display" : "title"}>
                      {route === "alarms" ? clockTime(item.when) : item.title}
                    </Text>
                    <Text tone="muted" numberOfLines={2}>
                      {route === "notes" ? item.text : item.title}
                    </Text>
                  </Pressable>
                  {route === "alarms" && (
                    <ToggleSwitch
                      label={"Enable " + item.title}
                      value={item.enabled}
                      onValueChange={(enabled) => save({ ...item, enabled })}
                    />
                  )}
                </PhonePart>
              ))}
            </PhoneScreen>
          );
        }}
      />
      <MessageBox
        title={
          deviceError
            ? "Android Home unavailable"
            : failure
              ? "Storage unavailable"
              : "Alarm"
        }
        message={
          deviceError
            ? "Android could not complete the launcher request."
            : failure
              ? "Changes are in memory."
              : alarm
        }
        open={deviceError || failure || !!alarm}
        onDismiss={() => {
          setDeviceError(false);
          warn(false);
          ring("");
        }}
      />
    </View>
  );
}
