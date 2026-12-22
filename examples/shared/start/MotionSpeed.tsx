import { useState } from "react";

export function useMotionSpeed() {
  const [speed, rate] = useState(1);
  return { speed, rate };
}
export type MotionSpeed = ReturnType<typeof useMotionSpeed>;

export function MotionRates({
  speed,
  rate,
  label,
  className,
}: MotionSpeed & {
  label: string;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={className}>
      {[1, 0.5, 0.25, 0].map((n) => (
        <button
          key={n}
          type="button"
          aria-label={n ? n + "× speed" : "Turn off motion"}
          title={n ? n + "× speed" : "Turn off motion"}
          aria-pressed={speed === n}
          onClick={() => rate(n)}
        >
          {n ? n + "×" : "Off"}
        </button>
      ))}
    </div>
  );
}
