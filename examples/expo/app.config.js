const { withAndroidManifest } = require("expo/config-plugins");
module.exports = ({ config }) => {
  if (process.env.PANE_HOME !== "1") return config;
  return withAndroidManifest(
    {
      ...config,
      name: "Pane Home",
      version: "0.3.11",
      backgroundColor: "#000000",
      android: {
        package: "ui.pane.home",
        versionCode: 14,
        allowBackup: false,
        intentFilters: [{ action: "MAIN", category: ["HOME", "DEFAULT"] }],
        blockedPermissions: [
          "RECORD_AUDIO",
          "INTERNET",
          "SYSTEM_ALERT_WINDOW",
          "READ_EXTERNAL_STORAGE",
          "WRITE_EXTERNAL_STORAGE",
        ].map((p) => "android.permission." + p),
      },
    },
    (c) => {
      const manifest = c.modResults.manifest;
      const app = manifest.application[0].$;
      app["android:icon"] = app["android:roundIcon"] = "@drawable/pane";
      manifest.queries = [
        {
          intent: [
            {
              action: [{ $: { "android:name": "android.intent.action.MAIN" } }],
              category: [
                { $: { "android:name": "android.intent.category.LAUNCHER" } },
              ],
            },
          ],
        },
      ];
      return c;
    },
  );
};
