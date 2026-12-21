import { useEffect, useState } from "react";
import {
  ScrollView,
  BackHandler,
  View,
  useWindowDimensions,
} from "react-native";
import {
  AppBar,
  usePhoneModal,
  ContinuumTitle,
  Button,
  Pivot,
  Pressable,
  Text,
  PhonePart,
  PhonePage,
} from "@pane-ui/react-native";
import Svg, { Path } from "react-native-svg";

import {
  contacts as people,
  newRecord,
  type LocalRecord,
} from "./start-assets/launcher";
const sampleContacts = [
  { name: "Mira Patel", digits: "5550101" },
  { name: "Leo Cruz", digits: "5550102" },
  { name: "Sam Lee", digits: "5550103" },
];
const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];
const legends = [
  "",
  "abc",
  "def",
  "ghi",
  "jkl",
  "mno",
  "pqrs",
  "tuv",
  "wxyz",
  "",
  "+",
  "",
];
const icons = {
  Keypad:
    "M6 5h2v2H6zM11 5h2v2h-2zM16 5h2v2h-2zM6 10h2v2H6zM11 10h2v2h-2zM16 10h2v2h-2zM6 15h2v2H6zM11 15h2v2h-2zM16 15h2v2h-2z",
  Contacts:
    "M6 4h13v16H6zM4 8h4M4 12h4M4 16h4M10 16q3-6 6 0M15 9a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  "Add contact": "M12 4v16M4 12h16",
  History: "M4 11a8 8 0 1 1 2 6M4 5v6h6M12 7v6l4 2",
};

export function Phone81({
  width,
  home,
  homeLabel = "Back to Start",
  embedded = false,
  initialNumber,
  records = [],
  onSave,
}: {
  width: number;
  homeLabel?: string;
  embedded?: boolean;
  initialNumber?: string;
  records?: LocalRecord[];
  onSave?: (row: LocalRecord) => void;
  home: () => void;
}) {
  const contacts = embedded
    ? people.map((c) => ({ name: c.name, digits: c.number }))
    : sampleContacts;
  const [panel, setPanel] = useState<"keypad" | "contacts" | null>(
    initialNumber ? "keypad" : null,
  );
  const [tab, setTab] = useState("history");
  const [digits, type] = useState(initialNumber ?? "");
  const [pinned, pin] = useState<string[]>(() =>
    records
      .filter(
        (r) =>
          r.id.startsWith("speed/") && contacts.some((c) => c.name === r.title),
      )
      .map((r) => r.title),
  );
  const [calls, log] = useState<string[]>(() =>
    records.filter((r) => r.id.startsWith("call/")).map((r) => r.title),
  );
  const { fontScale } = useWindowDimensions();
  const keypad = panel === "keypad";
  usePhoneModal(embedded && panel !== null, () => setPanel(null));
  useEffect(() => {
    if (panel === null) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      setPanel(null);
      return true;
    });
    return () => sub.remove();
  }, [panel]);
  const bodySize = width * 0.077;
  const inset = width * 0.05;
  const [frame, measure] = useState(0);
  const height = (embedded && frame) || Math.max(495, (width * 5) / 3);
  const keyHeight = Math.max(48, Math.min(width * 0.21, (height - 190) / 4));
  function dial(value: string) {
    type(value);
    setPanel("keypad");
  }
  function action(name: keyof typeof icons) {
    if (name === "Keypad") dial("");
    else if (name === "History") setTab("history");
    else setPanel("contacts");
  }
  const copy = (text: string) => (
    <Text
      style={{
        fontSize: bodySize,
        fontWeight: "300",
        color: "#ccc",
        paddingEnd: inset,
      }}
    >
      {text}
    </Text>
  );
  return (
    <View
      style={embedded ? { flex: 1 } : undefined}
      onLayout={
        embedded ? (e) => measure(e.nativeEvent.layout.height) : undefined
      }
    >
      <View
        style={{
          backgroundColor: "black",
          ...(embedded ? { flex: 1 } : { minHeight: height }),
          overflow: "hidden",
        }}
      >
        <View
          style={{ flex: 1 }}
          pointerEvents={panel === "contacts" ? "none" : "auto"}
          accessibilityElementsHidden={panel === "contacts"}
          importantForAccessibility={
            panel === "contacts" ? "no-hide-descendants" : "auto"
          }
        >
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{
              flexGrow: 1,
              paddingStart: inset,
              paddingTop: width * 0.098,
            }}
            pointerEvents={keypad ? "none" : "auto"}
            accessibilityElementsHidden={keypad}
            importantForAccessibility={keypad ? "no-hide-descendants" : "auto"}
          >
            <PhonePart part="title">
              <ContinuumTitle
                style={{ fontWeight: "600", fontSize: width * 0.042 }}
              >
                Phone off
              </ContinuumTitle>
            </PhonePart>
            <Pivot
              variant={fontScale > 1.35 ? "default" : "phone"}
              value={tab}
              onValueChange={setTab}
              items={[
                {
                  id: "history",
                  label: "history",
                  children: calls.length
                    ? calls.map((n) => (
                        <Pressable key={n} onPress={() => dial(n)}>
                          <Text variant="lead">{n}</Text>
                        </Pressable>
                      ))
                    : copy(
                        "Calls that you make or receive will appear here. Tap the keypad icon to call someone.",
                      ),
                },
                {
                  id: "speed",
                  label: "speed dial",
                  children: pinned.length
                    ? pinned.map((name) => (
                        <Pressable
                          key={name}
                          accessibilityLabel={name}
                          onPress={() =>
                            dial(contacts.find((c) => c.name === name)!.digits)
                          }
                        >
                          <Text style={{ fontSize: bodySize }}>{name}</Text>
                        </Pressable>
                      ))
                    : copy(
                        "Looking for quick calling? Tap the plus sign to add someone to speed dial.",
                      ),
                },
              ]}
            />
          </ScrollView>
          <PhonePart part="bar">
            <AppBar
              style={{
                padding: 0,
                gap: width * 0.024,
                backgroundColor: "#191919",
              }}
              pointerEvents={keypad ? "none" : "auto"}
              accessibilityElementsHidden={keypad}
              importantForAccessibility={
                keypad ? "no-hide-descendants" : "auto"
              }
            >
              {(Object.keys(icons) as (keyof typeof icons)[]).map((name) => (
                <Pressable
                  key={name}
                  accessibilityLabel={name}
                  onPress={() => action(name)}
                  style={{
                    justifyContent: "center",
                    alignItems: "center",
                    minHeight: Math.max(48, width * 0.15),
                  }}
                >
                  <View
                    style={{
                      width: width * 0.097,
                      height: width * 0.097,
                      borderRadius: 100,
                      borderWidth: 2,
                      borderColor: "white",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Svg
                      width="77%"
                      height="77%"
                      viewBox="0 0 24 24"
                      accessible={false}
                    >
                      <Path
                        stroke="white"
                        strokeWidth={1.7}
                        fill="none"
                        d={icons[name]}
                      />
                    </Svg>
                  </View>
                </Pressable>
              ))}
            </AppBar>
          </PhonePart>
          <PhonePage
            show={keypad}
            preset="panel"
            direction={keypad ? "forward" : "backward"}
            style={{
              position: "absolute",
              start: 0,
              end: 0,
              top: 0,
              bottom: 0,
              paddingTop: width * 0.098,
              backgroundColor: "black",
            }}
          >
            <Text
              style={{
                marginStart: inset,
                fontWeight: "600",
                fontSize: width * 0.042,
              }}
            >
              Phone off
            </Text>
            <View
              style={{
                flex: 1,
                flexDirection: "row",
                paddingHorizontal: inset,
                justifyContent: "space-between",
                alignItems: embedded ? "flex-start" : "flex-end",
                paddingBottom: 10,
              }}
            >
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={{
                  fontSize: width * 0.105,
                  flex: 1,
                  fontWeight: "300",
                }}
              >
                {digits}
              </Text>
              <Pressable
                disabled={!digits}
                accessibilityLabel="Delete digit"
                onPress={() => type((d) => d.slice(0, -1))}
              >
                <Text variant="title">⌫</Text>
              </Pressable>
            </View>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 2 }}>
              {keys.map((key, i) => (
                <Pressable
                  key={key}
                  accessibilityLabel={key}
                  onPress={() => type((d) => (d + key).slice(0, 22))}
                  style={{
                    width: (width - 4) / 3 - 0.1,
                    height: keyHeight,
                    backgroundColor: "#333",
                    flexDirection: "row",
                    alignItems: "center",
                    paddingStart: inset,
                    gap: 6,
                  }}
                >
                  <Text
                    maxFontSizeMultiplier={1.3}
                    style={{ fontWeight: "300", fontSize: width * 0.095 }}
                  >
                    {key}
                  </Text>
                  <Text
                    maxFontSizeMultiplier={1.15}
                    style={{ fontSize: width * 0.04 }}
                  >
                    {legends[i]}
                  </Text>
                </Pressable>
              ))}
            </View>
            <View style={{ flexDirection: "row", gap: 2, marginTop: 2 }}>
              <Pressable
                disabled={!digits}
                accessibilityLabel="Simulate call"
                style={{
                  flex: 2,
                  backgroundColor: "#3865f3",
                  alignItems: "center",
                  justifyContent: "center",
                }}
                onPress={() => {
                  onSave?.({
                    ...newRecord("call", digits),
                    id: "call/" + digits,
                  });
                  log((old) => [digits, ...old.filter((n) => n !== digits)]);
                  setTab("history");
                  setPanel(null);
                }}
              >
                <Text>call</Text>
              </Pressable>
              <Pressable
                accessibilityLabel="Close keypad"
                style={{
                  flex: 1,
                  backgroundColor: "#333",
                  alignItems: "center",
                  justifyContent: "center",
                  minHeight: Math.max(48, width * 0.17),
                }}
                onPress={() => setPanel(null)}
              >
                <Text>close</Text>
              </Pressable>
            </View>
          </PhonePage>
        </View>
        <PhonePage
          show={panel === "contacts"}
          preset="picker"
          direction={panel === "contacts" ? "forward" : "backward"}
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            start: 0,
            end: 0,
            backgroundColor: "black",
            padding: inset,
            gap: 12,
          }}
        >
          <Text variant="caption" style={{ fontWeight: "600" }}>
            ADD TO SPEED DIAL
          </Text>
          <Text variant="metric">contacts</Text>
          {contacts.map(({ name, digits }) => (
            <Pressable
              key={name}
              accessibilityLabel={name}
              onPress={() => {
                onSave?.({
                  ...newRecord("speed", name, digits),
                  id: "speed/" + digits,
                });
                pin((old) => (old.includes(name) ? old : [...old, name]));
                setTab("speed");
                setPanel(null);
              }}
            >
              <Text variant="lead">{name}</Text>
              <Text tone="accentText">{digits}</Text>
            </Pressable>
          ))}
          <Button
            label="Cancel"
            variant="subtle"
            onPress={() => setPanel(null)}
          />
        </PhonePage>
      </View>
      {!embedded && (
        <>
          <Text variant="caption" tone="muted" style={{ marginVertical: 10 }}>
            Phone 8.1 · Demo only. Calls stay on this screen.
          </Text>
          <Button variant="subtle" label={homeLabel} onPress={home} />
        </>
      )}
    </View>
  );
}
