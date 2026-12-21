import { useState } from "react";
import { View } from "react-native";
import {
  AccentPicker,
  Button,
  DatePicker,
  TimePicker,
  TextBox,
  ListPicker,
  ToggleSwitch,
  SettingsPage,
  PhonePart,
  PhoneFrame,
  MessageBox,
  type PhoneAccent,
} from "@pane-ui/react-native";

export function PhoneStudio({
  back,
  homeLabel,
  width,
}: {
  back: () => void;
  homeLabel: string;
  width: number;
}) {
  const [draft, setDraft] = useState("");
  const [accent, setAccent] = useState<PhoneAccent>("cobalt");
  const [light, setLight] = useState(false);
  const [date, setDate] = useState(() => new Date(2026, 11, 16, 9, 41));
  const [open, setOpen] = useState(false);
  const [repeat, setRepeat] = useState("once");
  return (
    <View style={{ height: Math.max(480, width * 1.55) }}>
      <PhoneFrame
        mode={light ? "light" : "dark"}
        accent={accent}
        initialRoute="studio"
        onExit={back}
        render={(route, nav) =>
          route === "studio" ? (
            <SettingsPage title="phone SDK">
              <PhonePart>
                <TextBox
                  value={draft}
                  onChangeText={setDraft}
                  accessibilityLabel="Reminder"
                  placeholder="Reminder"
                />
              </PhonePart>
              <PhonePart>
                <DatePicker label="Date" value={date} onValueChange={setDate} />
              </PhonePart>
              <PhonePart>
                <TimePicker label="Time" value={date} onValueChange={setDate} />
              </PhonePart>
              <PhonePart>
                <ListPicker
                  label="Repeat"
                  value={repeat}
                  options={[
                    "once",
                    "every day",
                    "weekdays",
                    "weekends",
                    "weekly",
                    "monthly",
                  ].map((value) => ({ value, label: value }))}
                  onValueChange={setRepeat}
                />
              </PhonePart>
              <PhonePart itemId="settings">
                <Button
                  label="Phone colors"
                  onPress={() =>
                    nav.navigate("settings", { selectedId: "settings" })
                  }
                />
              </PhonePart>
              <PhonePart>
                <Button
                  label="Preview reminder"
                  onPress={() => setOpen(true)}
                />
              </PhonePart>
              <PhonePart>
                <Button label={homeLabel} variant="subtle" onPress={back} />
              </PhonePart>
              <MessageBox
                title="Reminder"
                message={date.toLocaleString() + " · " + repeat}
                open={open}
                onDismiss={() => setOpen(false)}
              />
            </SettingsPage>
          ) : (
            <SettingsPage title="phone colors">
              <PhonePart>
                <ToggleSwitch
                  label="Light background"
                  value={light}
                  onValueChange={setLight}
                />
              </PhonePart>
              <PhonePart>
                <AccentPicker value={accent} onValueChange={setAccent} />
              </PhonePart>
            </SettingsPage>
          )
        }
      />
    </View>
  );
}
