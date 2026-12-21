import { useEffect, useState } from "react";
import { BackHandler, ScrollView, StatusBar, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import {
  AppBar,
  Button,
  LiveTile,
  PageHeader,
  Panorama,
  Pivot,
  Pressable,
  RevealTile,
  Stack,
  Stagger,
  Text,
  Theme,
  Tile,
  TileGrid,
  Transition,
  useTheme,
  type Accent,
} from "@pane-ui/react-native";

const tasks = ["Pick up film", "Book ferry tickets", "Call Sam"];
const accents: Accent[] = ["blue", "violet", "magenta", "orange", "green"];

function NightSky() {
  return (
    <View
      pointerEvents="none"
      accessible={false}
      style={{
        alignSelf: "center",
        width: 110,
        height: 88,
        overflow: "hidden",
      }}
    >
      {[
        [6, 20],
        [42, 5],
        [97, 34],
        [31, 29],
        [104, 9],
        [19, 5],
        [57, 52],
      ].map(([left, top]) => (
        <View
          key={left}
          style={{
            position: "absolute",
            left,
            top,
            width: 2,
            height: 2,
            backgroundColor: "white",
          }}
        />
      ))}
      <View
        style={{
          position: "absolute",
          top: 11,
          right: 25,
          width: 30,
          height: 30,
          borderRadius: 15,
          backgroundColor: "#ffe4a7",
        }}
      />
      {[0, 1, 2].map((i) => (
        <View
          key={i}
          style={{
            position: "absolute",
            top: [64, 58, 70][i],
            left: [6, 48, 24][i],
            width: 60,
            height: 60,
            transform: [{ rotate: "45deg" }],
            backgroundColor: ["#6975bf", "#5357a0", "#393c76"][i],
          }}
        />
      ))}
    </View>
  );
}

function Showcase({
  accent,
  changeAccent,
  changeMode,
  reduced,
  toggleMotion,
}: {
  accent: Accent;
  changeAccent: (accent: Accent) => void;
  changeMode: () => void;
  reduced: boolean;
  toggleMotion: () => void;
}) {
  const { colors, mode } = useTheme();
  const [screen, open] = useState<"start" | "tasks" | "settings">("start");
  const [done, setDone] = useState<string[]>([]);
  const [paused, setPaused] = useState(false);
  const [forecast, setForecast] = useState(false);
  const [hub, setHub] = useState("start");
  useEffect(() => {
    const listener = BackHandler.addEventListener("hardwareBackPress", () => {
      if (screen === "start") return false;
      open("start");
      return true;
    });
    return () => listener.remove();
  }, [screen]);

  const board = (
    <TileGrid
      maxColumns={2}
      minTileWidth={130}
      items={[
        {
          id: "weather",
          span: 2,
          content: (
            <RevealTile
              label={
                forecast
                  ? "Seattle · tap for today"
                  : "Seattle · tap for forecast"
              }
              style={{ backgroundColor: "#262b59" }}
              revealed={forecast}
              onRevealedChange={setForecast}
              front={
                <View
                  style={{
                    minHeight: 90,
                    flexDirection: "row",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <View>
                    <Text variant="metric">18°</Text>
                    <Text>clear skies</Text>
                  </View>
                  <NightSky />
                </View>
              }
              back={
                <Stack gap="tight">
                  <Text variant="title" tone="onAccent">
                    tomorrow
                  </Text>
                  <Text tone="onAccent">21° / 14° · light rain</Text>
                </Stack>
              }
            />
          ),
        },
        {
          id: "tasks",
          content: (
            <Tile
              label="tasks"
              onPress={() => open("tasks")}
              accessibilityLabel="Open tasks"
              accessibilityValue={{
                text: tasks.length - done.length + " remaining",
              }}
            >
              <Text variant="metric" tone="onAccent">
                {tasks.length - done.length}
              </Text>
              <Text tone="onAccent">
                {done.length === tasks.length ? "all done" : "remaining"}
              </Text>
            </Tile>
          ),
        },
        {
          id: "rail",
          content: (
            <LiveTile
              label="departures"
              accessibleLabel="Ferries at 6:10 and 6:45"
              paused={paused}
              onPausedChange={setPaused}
              style={{ backgroundColor: "#00665b" }}
              items={["6:10", "6:45"].map((time) => (
                <Text key={time} tone="onAccent" variant="metric">
                  {time}
                </Text>
              ))}
            />
          ),
        },
        {
          id: "next",
          span: 2,
          content: (
            <Tile
              label="calendar · today"
              accent="subtle"
              style={{ paddingVertical: 16 }}
            >
              <Text variant="caption" tone="accentText">
                19:30 — 21:00
              </Text>
              <Text variant="title">photo walk</Text>
              <Text>Pier 62 · waterfront</Text>
            </Tile>
          ),
        },
      ]}
    />
  );
  const settings = (
    <Stack>
      <PageHeader heading="settings" context="PANE UI" />
      <Pivot
        items={[
          {
            id: "color",
            label: "color",
            children: (
              <Stack>
                <Button
                  variant="subtle"
                  label={mode === "dark" ? "Use light mode" : "Use dark mode"}
                  onPress={changeMode}
                />
                <Text variant="lead">Accent</Text>
                <View
                  style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}
                >
                  {accents.map((name) => (
                    <Theme key={name} accent={name}>
                      <Button
                        label={name}
                        accessibilityState={{ selected: name === accent }}
                        onPress={() => changeAccent(name)}
                      />
                    </Theme>
                  ))}
                </View>
                <Text>Current accent · {accent}</Text>
              </Stack>
            ),
          },
          {
            id: "motion",
            label: "motion",
            children: (
              <Stack>
                <Text>System reduced motion always takes priority.</Text>
                <Button
                  label={reduced ? "Follow system motion" : "Reduce motion"}
                  onPress={toggleMotion}
                />
              </Stack>
            ),
          },
        ]}
      />
    </Stack>
  );

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <StatusBar
        barStyle={mode === "dark" ? "light-content" : "dark-content"}
      />
      <ScrollView
        key={screen}
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
      >
        <Transition show appear preset="turnstile">
          {screen === "settings" ? (
            settings
          ) : screen === "tasks" ? (
            <Stack>
              <PageHeader
                heading="tasks"
                context="PANE UI"
                description={done.length + " of " + tasks.length + " complete"}
              />
              <Stagger>
                {tasks.map((task) => (
                  <Pressable
                    key={task}
                    accessibilityLabel={task}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: done.includes(task) }}
                    style={{
                      minHeight: 64,
                      justifyContent: "center",
                      borderBottomWidth: 1,
                      borderColor: colors.border,
                    }}
                    onPress={() =>
                      setDone((list) =>
                        list.includes(task)
                          ? list.filter((t) => t !== task)
                          : [...list, task],
                      )
                    }
                  >
                    <Text
                      variant="lead"
                      style={{
                        textDecorationLine: done.includes(task)
                          ? "line-through"
                          : "none",
                      }}
                    >
                      {done.includes(task) ? "✓  " : "○  "}
                      {task}
                    </Text>
                  </Pressable>
                ))}
              </Stagger>
            </Stack>
          ) : (
            <Stack gap="tight">
              <Text
                variant="caption"
                tone="accentText"
                style={{ fontWeight: "600", letterSpacing: 2 }}
              >
                PANE UI
              </Text>
              <Panorama
                value={hub}
                onValueChange={setHub}
                items={[
                  { id: "start", label: "start", children: board },
                  {
                    id: "apps",
                    label: "apps",
                    children: (
                      <Stack>
                        <Button label="Tasks" onPress={() => open("tasks")} />
                        <Button
                          label="Settings"
                          variant="subtle"
                          onPress={() => open("settings")}
                        />
                        <Text variant="caption">
                          Sample data · changes last for this session.
                        </Text>
                      </Stack>
                    ),
                  },
                ]}
              />
            </Stack>
          )}
        </Transition>
      </ScrollView>
      <AppBar>
        {screen === "start" ? (
          <Button
            variant="subtle"
            label="settings"
            onPress={() => open("settings")}
          />
        ) : (
          <Button label="back to start" onPress={() => open("start")} />
        )}
      </AppBar>
    </SafeAreaView>
  );
}

export default function App() {
  const [accent, changeAccent] = useState<Accent>("blue");
  const [light, setLight] = useState(false);
  const [reduced, setReduced] = useState(false);
  return (
    <SafeAreaProvider>
      <Theme
        style={{ flex: 1 }}
        accent={accent}
        mode={light ? "light" : "dark"}
        reduceMotion={reduced}
      >
        <Showcase
          {...{ accent, changeAccent, reduced }}
          changeMode={() => setLight((v) => !v)}
          toggleMotion={() => setReduced((v) => !v)}
        />
      </Theme>
    </SafeAreaProvider>
  );
}
