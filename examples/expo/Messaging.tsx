import { View } from "react-native";
import {
  Button,
  ContinuumTitle,
  ListDetail,
  Text,
} from "@pane-ui/react-native";
import { phoneBar } from "./PhoneBar";
const blue = "#3665ff";
const gray = "#606060";
const date = "14/09";
const welcome = "Welcome! To get started on your new phone, visit ";
const hello = "windowsphone.com/hello";

function commands(detail: boolean) {
  const buttons = detail
    ? [
        "M-8 -2h5m-5 2h5m-5 2h5M-1 -3h7v5H2v2L0 2h-1Z",
        "M-1 -2v5a2 2 0 0 0 4 0v-6a3 3 0 0 0-6 0v6M1 1v-4",
      ]
    : [
        "M-5 0H5M0 -5V5",
        "M-6 -3l1 1 1-2M-6 0l1 1 1-2M-6 3l1 1 1-2M-2 -3h8M-2 0h8M-2 3h8",
        "M-5 5l3-3M-2 0a3 3 0 1 0 6-2 3 3 0 1 0-6 2",
      ];
  return phoneBar(buttons, detail);
}
export function Messaging({
  width,
  homeLabel = "Back to Start",
  home,
}: {
  width: number;
  homeLabel?: string;
  home: () => void;
}) {
  const u = width / 210;
  const type = (size: number, line: number) => ({
    fontSize: size * u,
    lineHeight: line * u,
    includeFontPadding: false,
    color: "white",
  });
  const body = type(9.5, 12.8);
  const link = { ...body, textDecorationLine: "underline" as const };
  const heading = {
    ...type(10, 12),
    fontWeight: "600" as const,
    letterSpacing: 0.17 * u,
    marginLeft: 10 * u,
    marginTop: 9 * u,
  };

  return (
    <ListDetail
      width={width}
      style={{ backgroundColor: "black" }}
      topInset={14 * u}
      items={[{ id: "welcome", name: "Windows Phone" }]}
      appTitle={<Text style={heading}>MESSAGING</Text>}
      header={
        <ContinuumTitle
          accessibilityRole="header"
          style={{
            ...type(31.5, 37),
            fontWeight: "300",
            marginLeft: 9 * u,
            letterSpacing: -0.46 * u,
          }}
        >
          threads
        </ContinuumTitle>
      }
      bar={commands(false)}
      renderRow={({ name }) => ({
        accessibilityLabel: "Open " + name + " thread",
        style: {
          paddingLeft: 13 * u,
          paddingRight: 10 * u,
          paddingVertical: 8 * u,
          marginTop: 8 * u,
        },
        label: (
          <Text style={{ ...type(15.9, 19), fontWeight: "300" }}>{name}</Text>
        ),
        trailing: <Text style={type(8.3, 10)}>{date}</Text>,
        preview: (
          <Text
            numberOfLines={2}
            style={{ ...type(8.3, 9.4), color: "#aaa", width: 153 * u }}
          >
            {welcome}
            {hello}
          </Text>
        ),
      })}
      renderDetail={({ name }) => ({
        title: (
          <Text accessibilityRole="header" style={heading}>
            {name.toUpperCase()}
          </Text>
        ),
        bar: commands(true),
        body: (
          <View
            style={{
              flexGrow: 1,
              paddingHorizontal: 10 * u,
              paddingTop: 45 * u,
              paddingBottom: 10 * u,
              justifyContent: "flex-end",
            }}
          >
            <View
              style={{
                backgroundColor: blue,
                width: 146 * u,
                minHeight: 164 * u,
                paddingHorizontal: 5 * u,
                paddingVertical: 4 * u,
                justifyContent: "space-between",
              }}
            >
              <View
                style={{
                  position: "absolute",
                  top: -5 * u,
                  left: 5 * u,
                  borderRightWidth: 7 * u,
                  borderRightColor: "transparent",
                  borderBottomWidth: 5 * u,
                  borderBottomColor: blue,
                }}
              />
              <Text style={body} textBreakStrategy="simple">
                {welcome}
                <Text style={link}>{hello}</Text>
                {"\n\nMoving your data from an old phone? Visit\n"}
                <Text style={link}>windowsphone.com/switch</Text>
                {
                  " to move your photos, contacts and other files.\n\nThis is a free message."
                }
              </Text>
              <Text
                style={{
                  ...type(8, 10),
                  color: "#d4dfff",
                  alignSelf: "flex-end",
                }}
              >
                {date}
              </Text>
            </View>
            <View
              style={{
                alignSelf: "flex-end",
                marginTop: 11 * u,
                backgroundColor: gray,
                width: 146 * u,
                minHeight: 21 * u,
                paddingHorizontal: 4 * u,
                justifyContent: "center",
              }}
            >
              <Text style={{ ...type(9, 12), color: "#ddd" }}>
                Read-only message
              </Text>
              <View
                style={{
                  position: "absolute",
                  bottom: -5 * u,
                  right: 5 * u,
                  borderTopWidth: 5 * u,
                  borderLeftWidth: 7 * u,
                  borderLeftColor: "transparent",
                  borderTopColor: gray,
                }}
              />
            </View>
          </View>
        ),
      })}
      renderFooter={(back) => (
        <>
          <Text variant="caption" tone="muted" style={{ marginVertical: 10 }}>
            Messaging · Read-only sample. No SMS access.
          </Text>
          <Button
            variant="subtle"
            label={back ? "Back to threads" : homeLabel}
            onPress={back ?? home}
          />
        </>
      )}
    />
  );
}
