import { PhoneDemo } from "../phone/PhoneDemo";
import type { ComponentType } from "react";
import { Switch, Slider, Field } from "@pane-ui/react";
import { PeopleArtwork } from "./StartArtwork";
import s from "./start.module.css";
import type { StartApp } from "./startLayout";
export interface PhotoProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  sizes: string;
}
interface Props {
  photo?: ComponentType<PhotoProps> | "img";
  site: string;
  app: StartApp | null;
  quiet: boolean;
  onQuietChange: (value: boolean) => void;
  volume: number;
  onVolumeChange: (value: number) => void;
}
export function StartAppViews({
  app,
  site,
  photo: Photo = "img",
  quiet,
  onQuietChange,
  volume,
  onVolumeChange,
}: Props) {
  return (
    <>
      {app === "people" && (
        <div className={s.peopleApp}>
          <div>
            <h2>
              everyone.
              <br />
              right here.
            </h2>
            <p>
              The People tile is built from nine independent faces, moving
              together and on their own.
            </p>
            <a href={site + "/docs/live-tile"}>Build with live tiles →</a>
          </div>
          <PeopleArtwork />
        </div>
      )}
      {app === "photos" && (
        <div>
          <div className={s.photoAlbum}>
            <figure>
              <Photo
                src="/images/start/coast.webp"
                alt="A palm-lined road curving along the coast"
                width={1536}
                height={1024}
                sizes="(max-width: 600px) 90vw, 55vw"
              />
              <figcaption>coast road</figcaption>
            </figure>
            <figure>
              <Photo
                src="/images/start/football.png"
                alt="The Windows Phone sample photo: a child in a red shirt kicking a football"
                width={768}
                height={575}
                sizes="(max-width: 600px) 90vw, 55vw"
              />
              <figcaption>kick-off</figcaption>
            </figure>
            <figure className={s.lumiaPhoto}>
              <Photo
                src="/images/start/lumia-1020.png"
                alt="The yellow Nokia Lumia 1020 and its black PureView camera"
                width={1274}
                height={1336}
                sizes="(max-width: 600px) 90vw, 35vw"
              />
              <figcaption>41 megapixels.</figcaption>
            </figure>
            <figure>
              <Photo
                src="/images/start/wedding.png"
                alt="Rival phone owners at the wedding in the Lumia 920 commercial"
                width={1022}
                height={574}
                sizes="(max-width: 600px) 90vw, 35vw"
              />
              <figcaption>the wedding</figcaption>
            </figure>
          </div>
          <a className={s.albumDocs} href={site + "/docs/reveal-tile"}>
            Build with reveal tiles →
          </a>
        </div>
      )}
      {app === "music" && (
        <div className={s.musicApp}>
          <div
            className={s.musicArt}
            role="img"
            aria-label="Lenka, Everything at Once video artwork"
          />
          <div>
            <span className={s.musicEyebrow}>LENKA</span>
            <h2>
              Everything
              <br />
              at Once
            </h2>
            <a
              className={s.listen}
              href="https://www.youtube.com/watch?v=eE9tV1WGTgE"
              target="_blank"
              rel="noopener noreferrer"
            >
              ▷ Listen on YouTube ↗
            </a>
          </div>
        </div>
      )}
      {app === "phone" && (
        <>
          <div className={s.phoneOrigin}>
            <span>2013 / NOKIA LUMIA 520</span>
            <p>My first smartphone. Cyan shell. A screen full of people.</p>
          </div>
          <PhoneDemo />
        </>
      )}
      {app === "components" && (
        <div className={s.componentSection}>
          <div>
            <h2>A little more you.</h2>
            <p>
              Set quiet hours and adjust the sound. Your settings stay here when
              you return.
            </p>
            <a href={site + "/docs/fields"}>Explore the components →</a>
          </div>
          <div className={s.controls}>
            <Switch
              label="Quiet hours"
              checked={quiet}
              onChange={(e) => onQuietChange(e.target.checked)}
            />
            <Field label="Sound level" description={`${volume}%`}>
              <Slider
                value={volume}
                onChange={(e) => onVolumeChange(Number(e.target.value))}
              />
            </Field>
          </div>
        </div>
      )}
    </>
  );
}
