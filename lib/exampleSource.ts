import { readFile } from "node:fs/promises";
import path from "node:path";
import { catalog, type ExampleId } from "@/examples/shared/catalog";
export async function sourceFiles(example: ExampleId) {
  return Promise.all(
    catalog[example].files.map(async (name) => ({
      name,
      code: await readFile(
        path.join(process.cwd(), "examples/shared", name),
        "utf8",
      ),
    })),
  );
}

export async function exampleMarkdown(example: ExampleId) {
  const entry = catalog[example];
  const files = await sourceFiles(example);
  const main = files[0].name.slice(0, -4);
  const component = path.basename(main);
  return (
    [
      "# " + entry.name,
      entry.description,
      "Uses " +
        entry.uses +
        (example === "airwaves"
          ? ". Favorites and mixes use local storage. Station links use the URL fragment. Sound starts on Play."
          : example === "start"
            ? ". Tile edits save automatically in local storage. Reset Start clears the saved arrangement."
            : example === "dashboard"
              ? ". Saving the layout to local storage is optional."
              : example === "festival"
                ? ". Saved screenings use local storage. Film links use the URL fragment."
                : example === "station"
                  ? ". Saved departures use local storage on this device."
                  : example === "beats"
                    ? ". You can copy a link that includes the loop and tempo."
                    : ". Demo data stays in this page session."),
      "## Run",
      "Use React 19, TypeScript and CSS Modules. This example targets the working tree. From the Pane UI repo root run the following with Node 24.",
      "```sh\nnpm ci\nnpm run build:library\nnpm --prefix examples/vite ci\nnpm --prefix examples/vite run dev\n```",
      "In Vite open /?example=" +
        example +
        ". To use another React project, run `npm pack ./packages/react` from the repo and install the resulting tarball there. Keep the files below together.",
      example === "start"
        ? "Serve the files from public/images/start under /images/start or substitute your own. See public/images/start/README.md for image credits and exclusions. Pass a site URL for external destinations and pass an optional examples URL for a separate gallery. The host owns browser history."
        : "",
      '```tsx\nimport "@pane-ui/react/styles.css";\nimport "@pane-ui/react/tiles.css";\nimport { ' +
        component +
        ' } from "./' +
        main +
        '";\n\nexport default function App() { return <' +
        component +
        (example === "start" ? ' site="https://pane.ajmalhassan.com"' : "") +
        " />; }\n```",
      ...files.map(
        ({ name, code }) =>
          "## " +
          name +
          "\n\n```" +
          name.split(".").pop() +
          "\n" +
          code.trimEnd() +
          "\n```",
      ),
    ]
      .filter(Boolean)
      .join("\n\n") + "\n"
  );
}
