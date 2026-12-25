import { useEffect, useState } from "react";
import { BackHandler, ScrollView, StatusBar } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import {
  Button,
  PageHeader,
  Stack,
  Text,
  Theme,
  Tile,
  TileHub,
} from "@pane-ui/react-native";

const layout = ["fiction", "history"].map((id) => ({
  id,
  span: { columns: 2, rows: 2 },
}));

export default function Reading() {
  const [page, select] = useState<string | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({
    fiction: 32,
    history: 14,
  });

  useEffect(() => {
    if (page === null) return;
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        select(null);
        return true;
      },
    );
    return () => subscription.remove();
  }, [page]);

  return (
    <SafeAreaProvider>
      <Theme mode="dark" style={{ flex: 1 }}>
        <StatusBar barStyle="light-content" />
        <SafeAreaView style={{ flex: 1 }}>
          <ScrollView
            contentContainerStyle={{
              width: "100%",
              maxWidth: 440,
              alignSelf: "center",
              padding: 16,
            }}
          >
            <TileHub
              columns={4}
              layout={layout}
              value={page}
              onValueChange={select}
              mode="start"
              titleTransition="turnstile"
              header={<PageHeader heading="reading" />}
              renderTile={({ id }, size, { open }) => (
                <Tile
                  label={id}
                  accessibilityLabel={id + ", " + counts[id] + " pages"}
                  onPress={open}
                  style={[
                    size,
                    {
                      backgroundColor: id === "fiction" ? "#0054ce" : "#00756e",
                    },
                  ]}
                >
                  <Text variant="metric">{counts[id]}</Text>
                </Tile>
              )}
              renderDetail={(id, { back }) => (
                <Stack>
                  <PageHeader heading={id} />
                  <Text variant="title" accessibilityLiveRegion="polite">
                    {counts[id]} pages read
                  </Text>
                  <Button
                    label="Add a page"
                    onPress={() =>
                      setCounts((prev) => ({ ...prev, [id]: prev[id] + 1 }))
                    }
                  />
                  <Button
                    label="Back to reading"
                    variant="subtle"
                    onPress={back}
                  />
                </Stack>
              )}
            />
          </ScrollView>
        </SafeAreaView>
      </Theme>
    </SafeAreaProvider>
  );
}
