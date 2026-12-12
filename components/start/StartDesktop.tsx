"use client";
import Image from "next/image";
import { StartExample } from "@/examples/shared/start/StartExample";

export function StartDesktop() {
  return <StartExample photo={Image} />;
}
