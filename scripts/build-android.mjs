import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { resolve, join } from "node:path";
const expo = resolve("examples/expo");
const android = join(expo, "android");
const out = resolve("quality-results/launcher");
mkdirSync(out, { recursive: true });
const sdk = process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT;
if (!sdk) throw Error("Set ANDROID_HOME to your Android SDK.");
const verify = join(
  sdk,
  "build-tools",
  process.env.PANE_BUILD_TOOLS ?? "37.0.0",
  "apksigner",
);
const env = {
  ...process.env,
  CI: "1",
  PANE_HOME: "1",
  NODE_ENV: "production",
  EXPO_NO_TELEMETRY: "1",
};
const exec = (cmd, ...args) =>
  execFileSync(cmd, args, { cwd: expo, env, stdio: "inherit" });
const manifest = join(expo, "package.json");
const original = readFileSync(manifest);
try {
  exec(
    "./node_modules/.bin/expo",
    "prebuild",
    "--no-install",
    "--no-clean",
    "--platform",
    "android",
  );
} finally {
  // Prebuild rewrites the Expo Go scripts to run:android and run:ios.
  if (!original.equals(readFileSync(manifest)))
    writeFileSync(manifest, original);
}
const key = join(out, "local-dev.jks");
if (!existsSync(key))
  exec(
    "keytool",
    "-genkeypair",
    "-noprompt",
    "-keystore",
    key,
    "-keyalg",
    "RSA",
    "-keysize",
    "2048",
    "-validity",
    "10000",
    "-dname",
    "CN=Pane Local Test",
    "-storepass",
    "android",
    "-keypass",
    "android",
    "-alias",
    "pane",
  );

execFileSync(
  "./gradlew",
  [
    // The installed SDK tarball can change without touching any app source.
    ":app:createBundleReleaseJsAndAssets",
    "--rerun",
    ":app:assembleRelease",
    "--max-workers=4",
    "--console=plain",
    "-Dorg.gradle.jvmargs=-Xmx3072m -XX:MaxMetaspaceSize=1024m",
    "-Pandroid.minSdkVersion=29",
    "-PreactNativeArchitectures=" + (process.env.PANE_ABIS ?? "arm64-v8a"),
    "-Pandroid.injected.signing.store.file=" + key,
    "-Pandroid.injected.signing.store.password=android",
    "-Pandroid.injected.signing.key.alias=pane",
    "-Pandroid.injected.signing.key.password=android",
  ],
  { cwd: android, env, stdio: "inherit" },
);
const apk = join(android, "app/build/outputs/apk/release/app-release.apk");
exec(verify, "verify", "--verbose", apk);
copyFileSync(apk, join(out, "Pane-Launcher.apk"));
console.log("Pane Home APK written to", out);
