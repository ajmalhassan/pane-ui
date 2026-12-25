# One reading tracker, two SDKs

Choose [React with Vite](web) or [React Native with Expo](native). Each folder can be copied out of the repository and run on its own with Node 24. Both use the public npm alphas and have independent lockfiles.

From a fresh checkout, pick one path.

| Target          | Install                           | Run                                  | Source                    |
| --------------- | --------------------------------- | ------------------------------------ | ------------------------- |
| Web             | `npm ci --prefix starters/web`    | `npm --prefix starters/web run dev`  | [main.tsx](web/main.tsx)  |
| Android and iOS | `npm ci --prefix starters/native` | `npm --prefix starters/native start` | [App.tsx](native/App.tsx) |

Change the starting counts, open either tile and add a page. Check the other tile after Back. The full launcher examples are in [React](../examples/shared/launcher/LauncherDemo.tsx) and [React Native](../examples/expo/Launcher.tsx).
