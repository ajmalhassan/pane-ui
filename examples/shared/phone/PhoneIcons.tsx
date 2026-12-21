export { PhoneIcon, type IconName } from "@pane-ui/react/phone";
export function Landscape({ variant = 0 }: { variant?: number }) {
  const skies = ["#dec495", "#91bac8", "#e49885", "#b5b69a"];
  return (
    <svg
      viewBox="0 0 400 400"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={
        [
          "Golden mountains at sunset",
          "Coastal cliffs and blue water",
          "Desert dunes at dusk",
          "Misty forest",
        ][variant % 4]
      }
    >
      <path fill={skies[variant % 4]} d="M0 0h400v400H0z" />
      <circle cx={290 - variant * 30} cy="95" r="36" fill="#fff3ca" />
      <path
        d="M0 255 110 112 220 275 310 185 400 254V400H0"
        fill={["#746e79", "#457282", "#bb675b", "#697a6b"][variant % 4]}
      />
      <path
        d="M0 320 110 238 228 335 400 255V400H0"
        fill={["#424852", "#194c64", "#803c43", "#344d44"][variant % 4]}
      />
      <path d="M0 374 188 310 400 372V400H0" fill="#162d38" />
    </svg>
  );
}
export function Portrait({ index = 0 }: { index?: number }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <path
        fill={
          ["#bb5b3d", "#397d84", "#62587c", "#be944b", "#556b83", "#8d626e"][
            index % 6
          ]
        }
        d="M0 0h100v100H0z"
      />
      <path fill="#202c37" d="M12 100c0-41 76-41 76 0" />
      <ellipse
        fill={["#e2ad83", "#985f46", "#c98d61"][index % 3]}
        cx="50"
        cy="43"
        rx="22"
        ry="27"
      />
      <path
        fill="#282426"
        d={
          index % 2
            ? "M27 45V23q24-24 47 3l-2 25-10-25-34 10z"
            : "M25 51V30q-2-27 26-26 31 0 27 40l-9-22-37 7-1 27z"
        }
      />
    </svg>
  );
}
