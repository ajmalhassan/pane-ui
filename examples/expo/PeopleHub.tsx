import { Platform, View } from "react-native";
import {
  Button,
  ContinuumTitle,
  ListDetail,
  Text,
} from "@pane-ui/react-native";
import { contactPortraits, Photo } from "./StartTiles";
import { phoneBar } from "./PhoneBar";

const contacts = [
  ["Casey Morgan", "Found a quiet corner of the city."],
  ["Charlie Reed", "Reading on the train."],
  ["Chris Lee", "Heading out for a walk before sunset."],
  ["Claire Silva", "A new sketch every day."],
  ["David Rivers", "Blue skies over the lake."],
  ["Ella Chen", "Making a new playlist."],
  ["Ishan Patel", "Sunday at the market."],
  ["Mira Khan", "Working on the next photo album."],
  ["Zoe James", "See you at the park."],
].map(([name, status], i, all) => ({
  id: name.toLowerCase().replace(" ", "."),
  name,
  status,
  portrait: contactPortraits[i],
  number: "(202) 555-010" + i,
  section: all[i - 1]?.[0][0] === name[0] ? null : name[0].toLowerCase(),
}));
const add = "M-5 0H5M0 -5V5";
const search = "M-5 5l3-3M-2 0a3 3 0 1 0 6-2 3 3 0 1 0-6 2";
const pin = "M-5 5l4-4M-4 -2l6 6M-3 -1l4-4 4 4-4 4";
const link = "M-1 2h-2a2 2 0 0 1 0-4h2M1 -2h2a2 2 0 0 1 0 4H1M-2 0h4";
const edit = "M-5 5l1-3 7-7 2 2-7 7zM1-3l2 2";

export function PeopleHub({
  width,
  homeLabel = "Back to Start",
  home,
}: {
  width: number;
  homeLabel?: string;
  home: () => void;
}) {
  const u = width / 210;
  const type = (size: number, line: number, color = "#202020") => ({
    fontSize: size * u,
    lineHeight: line * u,
    color,
    includeFontPadding: false,
    fontWeight: "300" as const,
  });
  const small = type(8.5, 10, "#666");
  const inset = 10 * u;
  const square = (size: number) => ({ width: size * u, height: size * u });
  return (
    <ListDetail
      width={width}
      style={{ backgroundColor: "white" }}
      layout="panorama"
      header={
        <View style={{ height: 88 * u }}>
          <ContinuumTitle
            accessibilityRole="header"
            maxFontSizeMultiplier={1}
            style={{
              ...type(Platform.OS === "ios" ? 78 : 71, 84),
              fontWeight: "200",
              letterSpacing: (Platform.OS === "ios" ? -2.3 : -3) * u,
              marginLeft: 5 * u,
              marginTop: -4 * u,
            }}
          >
            people
          </ContinuumTitle>
          <View
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            pointerEvents="none"
            style={{
              position: "absolute",
              left: 198 * u,
              top: 86 * u,
              width: 170 * u,
            }}
          >
            <Text style={type(27, 34)}>what’s new</Text>
            <Text
              style={{ ...small, color: "#137fa5", marginVertical: 13 * u }}
            >
              all accounts
            </Text>
            <Text style={type(16, 21)}>David Rivers</Text>
            <Text style={small}>Blue skies over the lake.</Text>
            <Text style={{ ...small, marginBottom: 23 * u }}>2 hours ago</Text>
            <Text style={type(16, 21)}>Charlie Reed</Text>
            <Text style={small}>Reading on the train.</Text>
          </View>
        </View>
      }
      items={contacts}
      bar={phoneBar([add, search], false, true)}
      renderRow={(person) => ({
        accessibilityLabel: "Open " + person.name,
        section: person.section && (
          <View
            style={{
              ...square(27),
              backgroundColor: "#4fb5e8",
              marginLeft: inset,
              marginVertical: 2.5 * u,
              justifyContent: "flex-end",
            }}
          >
            <Text
              maxFontSizeMultiplier={1}
              style={{ ...type(20, 24, "#fff"), marginLeft: 2 * u }}
            >
              {person.section}
            </Text>
          </View>
        ),
        leading: (
          <View
            style={{
              ...square(27),
              marginRight: 6 * u,
              backgroundColor: "#e5e5e5",
            }}
          >
            <Photo source={person.portrait} />
          </View>
        ),
        label: <Text style={type(15.5, 20)}>{person.name}</Text>,
        style: {
          marginLeft: inset,
          marginRight: 20 * u,
          minHeight: Math.max(48, 32.2 * u),
        },
      })}
      renderDetail={(person) => ({
        title: (
          <Text
            accessibilityRole="header"
            accessibilityLabel={person.name}
            style={{
              ...type(10, 12),
              marginLeft: inset,
              marginTop: 22 * u,
              fontWeight: "500",
            }}
          >
            {person.name.toUpperCase()}
          </Text>
        ),
        header: (
          <View style={{ paddingLeft: inset }}>
            <Text style={small}>Outlook, Facebook, Twitter</Text>
            <View
              style={{
                flexDirection: "row",
                width: 400 * u,
                marginLeft: -2 * u,
                marginBottom: 16 * u,
              }}
            >
              <Text
                accessibilityRole="header"
                style={{ ...type(31, 39), letterSpacing: -0.6 * u }}
              >
                profile
              </Text>
              <Text
                accessible={false}
                style={{ ...type(31, 39, "#ccc"), marginLeft: 11 * u }}
              >
                what’s new
              </Text>
            </View>
          </View>
        ),
        body: (
          <View style={{ paddingLeft: inset }}>
            <View
              style={{
                flexDirection: "row",
                gap: 5 * u,
                marginBottom: 17 * u,
                paddingRight: inset,
              }}
            >
              <View style={{ ...square(76), backgroundColor: "#eee" }}>
                <Photo source={person.portrait} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ ...small, color: "#333", fontWeight: "400" }}>
                  {person.status}
                </Text>
                <Text style={small}>Twitter{"\n"}2 hours ago</Text>
              </View>
            </View>
            {[
              ["call mobile", person.number],
              ["text+chat", "SMS, Facebook"],
              ["write on wall", "Facebook"],
              ["mention on Twitter", "@" + person.id.replace(".", "")],
              ["send email", person.id + "@example.com"],
            ].map(([label, detail]) => (
              <View key={label} style={{ marginBottom: 11 * u }}>
                <Text style={type(16, 20)}>{label}</Text>
                <Text style={{ ...small, color: "#096e94" }}>{detail}</Text>
              </View>
            ))}
          </View>
        ),
        bar: phoneBar([pin, link, edit], false, true),
      })}
      renderFooter={(back) => (
        <>
          <Text variant="caption" tone="muted" style={{ marginVertical: 10 }}>
            People · Fictional contacts. Read-only demo.
          </Text>
          <Button
            variant="subtle"
            label={back ? "Back to contacts" : homeLabel}
            onPress={back ?? home}
          />
        </>
      )}
    />
  );
}
