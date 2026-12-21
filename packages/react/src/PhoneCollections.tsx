"use client";
import { useRef, useState, type ReactNode } from "react";
import { profileTransition, threadTransition } from "./detailMotion.js";
import { PageStack } from "./PhoneStack.js";
import { Pressable } from "./Pressable.js";
import { Button } from "./Button.js";
import { PhonePivot } from "./PhonePanorama.js";
import { PhotoSurface } from "./PhotoSurface.js";

export interface ListDetailRow {
  accessibilityLabel: string;
  label: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
  preview?: ReactNode;
  section?: ReactNode;
}
export interface ListDetailPage {
  title: ReactNode;
  header?: ReactNode;
  body: ReactNode;
  bar?: ReactNode;
}
export interface ListDetailProps<T extends { id: string }> {
  items: readonly T[];
  layout?: "page" | "panorama";
  appTitle?: ReactNode;
  header?: ReactNode;
  bar?: ReactNode;
  renderRow: (item: T) => ListDetailRow;
  renderDetail: (item: T, back: () => void) => ListDetailPage;
  onExit?: () => void;
}
export function ListDetail<T extends { id: string }>({
  items,
  layout,
  appTitle,
  header,
  bar,
  renderRow,
  renderDetail,
  onExit,
}: ListDetailProps<T>) {
  return (
    <PageStack
      initialRoute=""
      onExit={onExit}
      preset={(id) => (id ? "drop" : "auto")}
      render={(id, nav) => {
        if (!id)
          return (
            <div className="wp-phone-list">
              {appTitle != null && (
                <div data-phone-part="title">{appTitle}</div>
              )}
              {header != null && <div data-phone-part="heading">{header}</div>}
              {items.map((item) => {
                const row = renderRow(item);
                return (
                  <div key={item.id}>
                    {row.section && (
                      <div data-phone-part="heading">{row.section}</div>
                    )}
                    <div data-phone-part="row" data-phone-id={item.id}>
                      <Pressable
                        aria-label={row.accessibilityLabel}
                        onClick={() =>
                          nav.navigate(item.id, {
                            selectedId: item.id,
                            transition:
                              layout === "panorama"
                                ? profileTransition
                                : threadTransition,
                          })
                        }
                      >
                        {row.leading}
                        <span>
                          <strong data-phone-label="">{row.label}</strong>
                          {row.preview && <small>{row.preview}</small>}
                        </span>
                        {row.trailing}
                      </Pressable>
                    </div>
                  </div>
                );
              })}
              {bar}
            </div>
          );
        const current = items.find((i) => i.id === id);
        if (!current) return <Button onClick={nav.back}>back to list</Button>;
        const detail = renderDetail(current, nav.back);
        return (
          <div className="wp-phone-detail">
            <h2 data-phone-part="title">{detail.title}</h2>
            <div data-phone-part="content">
              {detail.header}
              {detail.body}
            </div>
            {detail.bar}
          </div>
        );
      }}
    />
  );
}

export interface GalleryPhoto {
  id: string;
  label: string;
}
export interface GalleryAlbum<T extends GalleryPhoto> {
  id: string;
  label: string;
  items: readonly T[];
}
export interface GalleryProps<T extends GalleryPhoto> {
  albums: readonly GalleryAlbum<T>[];
  sections?: readonly GalleryAlbum<T>[];
  title?: string;
  albumsLabel?: string;
  immersive?: boolean;
  renderImage: (item: T, fit: "cover" | "contain") => ReactNode;
  onExit?: () => void;
}
export function Gallery<T extends GalleryPhoto>({
  albums,
  sections = [],
  title = "photos",
  albumsLabel = "albums",
  immersive = false,
  renderImage,
  onExit,
}: GalleryProps<T>) {
  const [photo, setPhoto] = useState("");
  const [viewer, setViewer] = useState("");
  const [open, show] = useState(false);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const [active, setActive] = useState("");
  const album = [...albums, ...sections].find((a) => a.id === active);
  const grid = (a: GalleryAlbum<T>, level: string) => (
    <div className="wp-phone-grid" data-phone-part="content">
      {a.items.map((item) => (
        <Pressable
          key={item.id}
          aria-label={"View " + item.label}
          onClick={(event) => {
            trigger.current = event.currentTarget;
            setPhoto(item.id);
            setActive(a.id);
            setViewer(level);
            show(true);
          }}
        >
          {renderImage(item, "cover")}
        </Pressable>
      ))}
    </div>
  );
  return (
    <PageStack
      initialRoute="albums"
      onExit={onExit}
      render={(level, nav) => {
        const selected = level === viewer && album?.items.length ? album : null;
        return (
          <PhotoSurface
            speed={nav.speed}
            open={!!selected && open}
            dismiss={() => show(false)}
            restore={() => {
              setViewer("");
              trigger.current?.focus({ preventScroll: true });
            }}
            photo={
              selected && (
                <PhonePivot
                  className={immersive ? "wp-phone-immersive" : undefined}
                  title={selected.label}
                  value={photo}
                  onValueChange={setPhoto}
                  items={selected.items.map((p) => ({
                    id: p.id,
                    label: p.label,
                    children: (
                      <div className="wp-phone-image">
                        {renderImage(p, "contain")}
                      </div>
                    ),
                  }))}
                />
              )
            }
          >
            {level === "albums" ? (
              <PhonePivot
                title={title}
                items={[
                  {
                    id: "albums",
                    label: albumsLabel,
                    children: (
                      <div className="wp-phone-albums">
                        {albums.map((a) => (
                          <Pressable
                            key={a.id}
                            aria-label={"Open " + a.label}
                            onClick={() => {
                              setActive(a.id);
                              nav.navigate("grid");
                            }}
                          >
                            {a.items[0] && renderImage(a.items[0], "cover")}
                            <span>{a.label}</span>
                          </Pressable>
                        ))}
                      </div>
                    ),
                  },
                  ...sections.map((a) => ({
                    id: "section-" + a.id,
                    label: a.label,
                    children: grid(a, level),
                  })),
                ]}
              />
            ) : album ? (
              <>
                <h2 data-phone-part="title">{album.label}</h2>
                {grid(album, level)}
              </>
            ) : (
              <Button onClick={nav.back}>back</Button>
            )}
          </PhotoSurface>
        );
      }}
    />
  );
}
