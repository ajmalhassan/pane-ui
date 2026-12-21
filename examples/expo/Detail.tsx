import { Launcher } from "./Launcher";
import { PhoneStudio } from "./PhoneStudio";
import { useState } from "react";
import { View, Switch } from "react-native";
import {
  Button,
  ContinuumTitle,
  PageBody,
  PhonePart,
  Pressable,
  Text,
  Stack,
  useTheme,
} from "@pane-ui/react-native";
import { album, definitions, Photo } from "./StartTiles";
import { Lumia } from "./Artwork";
import { visit, site } from "./Surface";
import { Airwaves } from "./Airwaves";
import { PhotosHub } from "./PhotosHub";
import { PeopleHub } from "./PeopleHub";
import { Messaging } from "./Messaging";
import { Phone81 } from "./Phone81";
import Dashboard from "./Dashboard";

export function Detail({
  id,
  width,
  back,
  open,
  homeLabel = "Back to Start",
  onStationHandoff,
}: {
  homeLabel?: string;
  onStationHandoff: (id: string | null) => void;
  id: string;
  width: number;
  back: () => void;
  open: (id: string) => void;
}) {
  const [quiet, toggle] = useState(true);
  const { colors } = useTheme();
  if (id === "launcher") return <Launcher width={width} back={back} />;
  if (id === "phone-studio")
    return <PhoneStudio width={width} back={back} homeLabel={homeLabel} />;
  if (id === "airwaves")
    return (
      <Airwaves
        home={back}
        homeLabel={homeLabel}
        width={width}
        onHandoff={onStationHandoff}
      />
    );
  if (id === "photos")
    return <PhotosHub width={width} home={back} homeLabel={homeLabel} />;
  if (id === "people")
    return <PeopleHub home={back} homeLabel={homeLabel} width={width} />;
  if (id === "messaging")
    return <Messaging home={back} homeLabel={homeLabel} width={width} />;
  if (id === "phone81")
    return <Phone81 home={back} homeLabel={homeLabel} width={width} />;
  return (
    <Stack style={{ marginTop: 28 }}>
      <PhonePart
        part="heading"
        style={{ flexDirection: "row", alignItems: "center", gap: 14 }}
      >
        <Pressable
          onPress={back}
          accessibilityLabel={homeLabel}
          style={{
            borderRadius: 30,
            borderWidth: 2,
            borderColor: "white",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontSize: 28 }}>←</Text>
        </Pressable>
        <ContinuumTitle
          variant="display"
          accessibilityRole="header"
          style={{ flexShrink: 1, fontSize: 45 }}
        >
          {definitions.get(id)?.label ?? id}
        </ContinuumTitle>
      </PhonePart>
      <PhonePart part="content">
        <PageBody>
          <Stack>
            {id === "music" && (
              <>
                <View style={{ aspectRatio: 1.35 }}>
                  <Photo source={album} />
                </View>
                <Text tone="accentText">LENKA</Text>
                <Text variant="display">Everything{"\n"}at Once</Text>
                <Button
                  label="▷ Listen on YouTube ↗"
                  onPress={() =>
                    visit("https://www.youtube.com/watch?v=eE9tV1WGTgE")
                  }
                />
              </>
            )}
            {id === "phone" && (
              <>
                <Text tone="accentText">2013 / NOKIA LUMIA 520</Text>
                <Text variant="title">
                  My first smartphone. Cyan shell. A screen full of people.
                </Text>
                <View style={{ alignItems: "center" }}>
                  <Lumia size={210} />
                </View>
                <Button
                  label="Explore the phone ↗"
                  onPress={() => visit(site + "/phone")}
                />
              </>
            )}
            {id === "components" && (
              <>
                <Text variant="title">A little more you.</Text>
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <Text variant="lead">Quiet hours</Text>
                  <Switch
                    accessibilityLabel="Quiet hours"
                    trackColor={{ true: colors.accent }}
                    value={quiet}
                    onValueChange={toggle}
                  />
                </View>
                <Button
                  label="Explore components ↗"
                  onPress={() => visit(site + "/docs")}
                />
              </>
            )}
            {id === "docs" && (
              <>
                <Text variant="title">Get started</Text>
                <Text variant="lead">
                  Use Theme, TileBoard and FlipArtwork to build a Start screen
                  in React Native.
                </Text>
                <Button
                  label="React Native guide ↗"
                  onPress={() =>
                    visit(
                      "https://github.com/ajmalhassan/pane-ui/tree/main/packages/react-native",
                    )
                  }
                />
                <Button
                  label="Web documentation ↗"
                  variant="subtle"
                  onPress={() => visit(site + "/docs/installation")}
                />
              </>
            )}
            {id === "examples" && (
              <>
                <Button label="Launcher" onPress={() => open("launcher")} />
                <Button label="Airwaves" onPress={() => open("airwaves")} />
                <Button
                  label="Phone SDK"
                  onPress={() => open("phone-studio")}
                />
                <Button label="Phone 8.1" onPress={() => open("phone81")} />
                <Button label="Messaging" onPress={() => open("messaging")} />
                <Button label="People" onPress={() => open("people")} />
                <Button label="Photos" onPress={() => open("photos")} />
                <Button label="My day" onPress={() => open("dashboard")} />
                <Button
                  label="All web examples ↗"
                  variant="subtle"
                  onPress={() => visit(site + "/examples")}
                />
              </>
            )}
            {id === "dashboard" && (
              <View style={{ height: 740 }}>
                <Dashboard />
              </View>
            )}
          </Stack>
        </PageBody>
      </PhonePart>
    </Stack>
  );
}
