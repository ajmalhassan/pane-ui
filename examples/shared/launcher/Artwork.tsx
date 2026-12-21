// The standalone build embeds the same files used by the site.
declare const __PANE_IMAGES__: Record<string, string>;
function Photo({ file }: { file: string }) {
  const src =
    typeof __PANE_IMAGES__ === "undefined"
      ? "/images/start/" + file
      : __PANE_IMAGES__[file];
  // These are decorative crops inside labelled controls, including the offline build.
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      draggable={false}
      style={{
        display: "block",
        width: "100%",
        height: "100%",
        objectFit: "cover",
      }}
    />
  );
}
export function Portrait({ index }: { index: number }) {
  return <Photo file={`contact-${index % 9}.webp`} />;
}
export function Scene({ variant }: { variant: number }) {
  return (
    <Photo
      file={
        ["coast.webp", "football.png", "contact-1.webp", "contact-5.webp"][
          variant % 4
        ]
      }
    />
  );
}
