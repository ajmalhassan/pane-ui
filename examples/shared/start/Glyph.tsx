export function Glyph({
  name,
  size = 44,
}: {
  name:
    | "mail"
    | "people"
    | "arrow"
    | "code"
    | "photo"
    | "music"
    | "sun"
    | "examples"
    | "accessibility"
    | "motion"
    | "buttons"
    | "book"
    | "components"
    | "palette";
  size?: number;
}) {
  const paths = {
    mail: (
      <>
        <rect x="4" y="9" width="40" height="29" />
        <path d="m5 10 19 16 19-16" />
      </>
    ),
    people: (
      <>
        <circle cx="17" cy="16" r="7" />
        <circle cx="34" cy="18" r="5" />
        <path d="M4 40v-7c0-7 26-7 26 0v7M32 28c8-1 12 2 12 6v6" />
      </>
    ),
    arrow: <path d="M8 24h32M27 11l13 13-13 13" />,
    code: (
      <>
        <path d="m17 12-12 12 12 12m14-24 12 12-12 12M27 6l-6 36" />
      </>
    ),
    photo: (
      <>
        <rect x="5" y="7" width="38" height="34" />
        <circle cx="32" cy="17" r="4" />
        <path d="m5 34 12-13 12 13 7-6 7 7" />
      </>
    ),
    music: (
      <>
        <path d="M19 34V10l21-4v24M19 16l21-4" />
        <ellipse cx="12" cy="35" rx="7" ry="5" />
        <ellipse cx="33" cy="31" rx="7" ry="5" />
      </>
    ),
    sun: (
      <>
        <circle cx="24" cy="24" r="9" />
        <path d="M24 2v7m0 30v7M2 24h7m30 0h7M8 8l5 5m22 22 5 5M8 40l5-5m22-22 5-5" />
      </>
    ),

    examples: (
      <g fill="currentColor" fillRule="evenodd">
        <path d="M4 6h40v29H4zM7 12v20h34V12zM7 38h34v3H7z" />
        <path d="m21 15 2 2-5 5 5 5-2 2-7-7zm6 0 7 7-7 7-2-2 5-5-5-5z" />
      </g>
    ),
    accessibility: (
      <g fill="currentColor">
        <circle cx="24" cy="9" r="5" />
        <path d="M5 13c14 5 24 5 38 0l1 4-15 5v7l6 14h-6l-5-11-5 11h-6l6-14v-7L4 17z" />
      </g>
    ),
    motion: (
      <g fill="currentColor">
        <path d="m5 9 17 15L5 39z" opacity=".5" />
        <path d="m18 9 17 15-17 15z" opacity=".8" />
        <path d="m29 9 17 15-17 15z" />
      </g>
    ),
    buttons: (
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M3 6h42v23H34v-3h8V9H6v17h8v3H3zM18 15l19 12-8 2 6 11-5 3-6-12-6 6z"
      />
    ),
    book: (
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M2 8q10-4 20 1v32Q12 36 2 40zm44 0q-10-4-20 1v32q10-5 20-1zM6 13q6-2 12 1v2q-6-3-12-1zm0 6q6-2 12 1v2q-6-3-12-1zm0 6q6-2 12 1v2q-6-3-12-1zm24-11q6-3 12-1v2q-6-2-12 1zm0 6q6-3 12-1v2q-6-2-12 1zm0 6q6-3 12-1v2q-6-2-12 1z"
      />
    ),
    components: (
      <g fill="currentColor">
        <path d="M4 4h18v18H4zm0 22h18v18H4zm22 0h18v18H26z" />
        <path d="m35 1 12 12-12 12-12-12z" opacity=".76" />
      </g>
    ),
    palette: (
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M24 4C12 4 3 13 3 25c0 10 8 19 19 19 5 0 7-4 5-8-2-3 0-6 4-6h6c14 0 9-26-13-26ZM12 27a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 1 1 6.4 0zm5-10a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 1 1 6.4 0zm10-5a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 1 1 6.4 0zm10 5a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 1 1 6.4 0z"
      />
    ),
  };
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      {["mail", "people", "arrow", "code", "photo", "music", "sun"].includes(
        name,
      ) ? (
        <g stroke="currentColor" strokeWidth="2.2" fill="none">
          {paths[name]}
        </g>
      ) : (
        paths[name]
      )}
    </svg>
  );
}
