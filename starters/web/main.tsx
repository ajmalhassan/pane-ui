import { useState } from "react";
import { createRoot } from "react-dom/client";
import { Button, Stack, Text, Theme, TileHub, startWave } from "@pane-ui/react";
import "@pane-ui/react/styles.css";
import "@pane-ui/react/tiles.css";

const shelves = ["fiction", "history"];

function Reading() {
  const [page, select] = useState<string | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({
    fiction: 32,
    history: 14,
  });

  return (
    <Theme mode="dark">
      <TileHub
        heading="reading"
        value={page}
        onValueChange={select}
        backLabel="Back to reading"
        mode={startWave}
        stackAt="never"
        groups={[
          {
            rows: [shelves.join(" ")],
            items: shelves.map((id) => ({
              id,
              label: id,
              "aria-label": id + ", " + counts[id] + " pages",
              style: { background: id === "fiction" ? "#0054ce" : "#00756e" },
              children: <Text variant="metric">{counts[id]}</Text>,
              detail: (
                <Stack>
                  <Text as="p" aria-live="polite" variant="title">
                    {counts[id]} pages read
                  </Text>
                  <Button
                    onClick={() =>
                      setCounts((prev) => ({ ...prev, [id]: prev[id] + 1 }))
                    }
                  >
                    Add a page
                  </Button>
                </Stack>
              ),
            })),
          },
        ]}
      />
    </Theme>
  );
}

createRoot(document.getElementById("root")!).render(<Reading />);
