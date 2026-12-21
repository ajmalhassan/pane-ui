import { StatusBar } from "react-native";
import {
  SafeAreaProvider,
  SafeAreaView,
  initialWindowMetrics,
  useSafeAreaFrame,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import type { HomeHost } from "./HomeHost";
import { Launcher } from "./Launcher";

export function Home({ host }: { host: HomeHost }) {
  return (
    <SafeAreaProvider
      initialMetrics={initialWindowMetrics}
      style={{ backgroundColor: "black" }}
    >
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={{ flex: 1 }}>
        <Start host={host} />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function Start({ host }: { host: HomeHost }) {
  const { width } = useSafeAreaFrame();
  const { left, right } = useSafeAreaInsets();
  return <Launcher width={width - left - right} host={host} />;
}
