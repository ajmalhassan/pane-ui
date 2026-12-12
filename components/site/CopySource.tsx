"use client";
import { useState } from "react";
import { Button } from "@pane-ui/react";

export function CopySource({ code, name }: { code: string; name: string }) {
  const [status, setStatus] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setStatus("Copied " + name);
    } catch {
      setStatus("Select the code below and copy it manually.");
    }
  }
  return (
    <div>
      <Button onClick={copy} aria-label={"Copy file " + name}>
        Copy file
      </Button>{" "}
      <span role="status">{status}</span>
    </div>
  );
}
