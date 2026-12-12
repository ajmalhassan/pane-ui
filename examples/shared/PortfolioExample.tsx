"use client";

import { useRef, useState } from "react";
import { Button, Dialog, Pressable, Theme } from "@pane-ui/react";
import s from "./Portfolio.module.css";

const projects = [
  {
    id: "sound",
    name: "Common Frequency",
    discipline: "Identity & poster series",
    description:
      "A visual identity for a community radio station that broadcasts across a single city.",
    brief:
      "Help people recognise the station on street posters, on a phone screen, and on the handwritten track lists pinned to the studio door.",
    approach:
      "The mark is built from the same set of arcs at three scales. Clustered together they suggest a tuning dial. Pulled apart they become a frame for a host’s name, an episode title or a schedule.",
    outcome:
      "A one-colour identity, a set of six evening-program posters, and a small kit of templates volunteers can update each week.",
  },
  {
    id: "night",
    name: "Night Service",
    discipline: "Wayfinding & print",
    description: "A pocket map for getting home after the rail network closes.",
    brief:
      "Make it possible to find the next bus using one hand, a folded map and whatever light is available at the stop.",
    approach:
      "The transfer points are drawn as large circles and named in full. Blocks are de-emphasised so route numbers and the order of stops are the first things a rider sees.",
    outcome:
      "A two-sided route map that folds to fit a coat pocket, paired with a monochrome stop diagram that can be reprinted as schedules change.",
  },
  {
    id: "paper",
    name: "Soft Index",
    discipline: "Publication design",
    description: "A small exhibition guide for a collection of woven objects.",
    brief:
      "Keep object labels close to the work and make it easy to find the maker’s notes when a visitor returns to the guide later.",
    approach:
      "An interleaved grid borrows its proportions from the textiles. Each spread holds a plate and a strip of notes with the same reference number used on the gallery label.",
    outcome:
      "A saddle-stitched guide with twelve plates, a fold-out index and a two-ink production specification.",
  },
] as const;

type Project = (typeof projects)[number];

function ProjectArt({ project }: { project: Project["id"] }) {
  return (
    <svg
      className={s.art}
      data-project={project}
      viewBox="0 0 540 340"
      aria-hidden="true"
    >
      {project === "sound" && (
        <>
          <path
            d="M74 257h392M74 84h392M269 28v282M127 60v220M413 60v220"
            stroke="#6078eb"
            strokeDasharray="3 7"
            fill="none"
          />
          <g
            fill="none"
            stroke="#f1ffaf"
            strokeWidth="11"
            strokeLinecap="round"
          >
            <path d="M138 181 a132 132 0 0 1 264 0" />
            <path d="M154 205 a116 116 0 0 1 232 0" />
            <path d="M170 229 a100 100 0 0 1 200 0" />
            <path d="M186 253 a84 84 0 0 1 168 0" />
          </g>
          <circle cx="270" cy="254" r="24" fill="#f1ffaf" />
          <path
            d="M77 96v-17h17m352 0h17v17M77 242v17h17m352 0h17v-17"
            stroke="#f1ffaf"
            strokeWidth="2"
            fill="none"
          />
        </>
      )}
      {project === "night" && (
        <>
          <path d="M146 54h249v238H146Z" fill="#f4a68e" />
          <path
            d="m232 54 22 109-3 129m78-238-30 117 42 121M146 125l249-4m-249 68 249 12m-249 49 249-16"
            stroke="#9d4d52"
            strokeWidth="2"
            fill="none"
          />
          <path
            d="M147 213h57l35-52h64l29-39h62M203 291l1-78m99-52 3 86 40 44"
            stroke="#271a27"
            strokeWidth="7"
            fill="none"
          />
          <g fill="#f4a68e" stroke="#271a27" strokeWidth="6">
            <circle cx="205" cy="211" r="12" />
            <circle cx="303" cy="161" r="12" />
            <circle cx="332" cy="122" r="12" />
          </g>
          <path
            d="M156 66h74v20h-74zm0 26h43v6h-43zm174 173h51v12h-51z"
            fill="#271a27"
          />
        </>
      )}
      {project === "paper" && (
        <>
          <path d="m235 53 153 30-39 213-153-30Z" fill="#211c2c" />
          <path d="m193 67 148 19-26 202-148-19Z" fill="#7659ab" />
          <path d="M152 56h156v212H152Z" fill="#f4e6f7" />
          <path d="M171 75h31v26h-31zm0 40h118v126H171Z" fill="#dcabd9" />
          <path
            d="M177 134h106m-106 20h106m-106 20h106m-106 20h106m-106 20h106"
            stroke="#271a27"
            strokeWidth="12"
          />
          <path
            d="M190 125v108m20-108v108m20-108v108m20-108v108m20-108v108"
            stroke="#7659ab"
            strokeWidth="10"
            strokeDasharray="10 10"
          />
          <path d="M171 252h37m41 0h40" stroke="#271a27" strokeWidth="2" />
        </>
      )}
    </svg>
  );
}

export function PortfolioExample() {
  const [active, setActive] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const closeButton = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLButtonElement | null>(null);
  const project = active === null ? null : projects[active];

  return (
    <Theme mode="dark" className={s.frame}>
      <div className={s.studio}>
        <header className={s.intro}>
          <div>
            <p className={s.eyebrow}>Independent graphic design</p>
            <h2>
              Studio
              <br />
              Nila
            </h2>
          </div>
          <p className={s.bio}>
            Nila Patel’s concept projects in print, identity and public
            information.
          </p>
        </header>
        <section aria-label="Selected work" className={s.work}>
          {projects.map((entry, index) => (
            <article key={entry.id} className={s.project}>
              <Pressable
                className={s.projectButton}
                aria-haspopup="dialog"
                aria-label={`View ${entry.name}`}
                onClick={(event) => {
                  returnFocus.current = event.currentTarget;
                  setActive(index);
                  setOpen(true);
                }}
              >
                <ProjectArt project={entry.id} />
                <span className={s.caption}>
                  <span>
                    <span className={s.projectName}>{entry.name}</span>
                    <span className={s.discipline}>{entry.discipline}</span>
                  </span>
                  <span className={s.arrow} aria-hidden="true">
                    ↗
                  </span>
                </span>
              </Pressable>
            </article>
          ))}
        </section>
      </div>
      {project && (
        <Dialog
          className={s.detail}
          open={open}
          title={project.name}
          description={project.description}
          onOpenChange={setOpen}
          initialFocusRef={closeButton}
          finalFocusRef={returnFocus}
        >
          <Button
            className={s.close}
            ref={closeButton}
            onClick={() => setOpen(false)}
          >
            Close project
          </Button>
          <ProjectArt project={project.id} />
          <dl className={s.caseStudy}>
            <dt>Brief</dt>
            <dd>{project.brief}</dd>
            <dt>Approach</dt>
            <dd>{project.approach}</dd>
            <dt>Deliverables</dt>
            <dd>{project.outcome}</dd>
          </dl>
        </Dialog>
      )}
    </Theme>
  );
}
