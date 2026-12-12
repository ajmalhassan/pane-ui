"use client";

import { useId, useState } from "react";
import { PageHeader, Reflow, Stack, Text, Button, Theme } from "@pane-ui/react";
import s from "./Analytics.module.css";

const days = [
  { label: "Nov 22", completed: 117, late: 8 },
  { label: "Nov 23", completed: 142, late: 10 },
  { label: "Nov 24", completed: 153, late: 7 },
  { label: "Nov 25", completed: 169, late: 14 },
  { label: "Nov 26", completed: 147, late: 6 },
  { label: "Nov 27", completed: 181, late: 8 },
  { label: "Nov 28", completed: 164, late: 4 },
];

const weeks = [
  { label: "Nov 1–7", completed: 864, late: 53 },
  { label: "Nov 8–14", completed: 927, late: 48 },
  { label: "Nov 15–21", completed: 1012, late: 61 },
  {
    label: "Nov 22–28",
    completed: days.reduce((sum, day) => sum + day.completed, 0),
    late: days.reduce((sum, day) => sum + day.late, 0),
  },
];

const periods = {
  week: { label: "7 days", range: "November 22–28, 2026", points: days },
  month: { label: "28 days", range: "November 1–28, 2026", points: weeks },
};

const metrics = { completed: "Completed", late: "Late" };

type Period = keyof typeof periods;
type Metric = keyof typeof metrics;

const number = new Intl.NumberFormat("en-US");
const percent = new Intl.NumberFormat("en-US", {
  style: "percent",
  maximumFractionDigits: 1,
});

export function AnalyticsExample() {
  const [period, setPeriod] = useState<Period>("week");
  const [metric, setMetric] = useState<Metric>("completed");
  const [selection, setSelection] = useState<number | null>(null);
  const id = useId();
  const { points, range } = periods[period];
  const completed = points.reduce((sum, point) => sum + point.completed, 0);
  const late = points.reduce((sum, point) => sum + point.late, 0);
  const maximum = Math.max(...points.map((point) => point[metric]));
  const stepSize = metric === "late" ? 5 : period === "week" ? 25 : 100;
  const chartMax = Math.ceil(maximum / (stepSize * 4)) * stepSize * 4;
  const coordinates = points.map((point, index) => ({
    x: ((index + 0.5) / points.length) * 100,
    y: (1 - point[metric] / chartMax) * 100,
  }));
  const series = coordinates.map(({ x, y }) => x + "," + y).join(" ");
  const activeIndex = selection ?? points.length - 1;
  const active = points[activeIndex];

  return (
    <Theme className={s.dashboard} mode="dark" accent="green">
      <Stack inset>
        <PageHeader
          level={2}
          context="Sample delivery data"
          heading="dispatch report"
          size="compact"
          className={s.header}
          actions={
            <div
              className={s.periods}
              role="group"
              aria-label="Reporting period"
            >
              {(Object.keys(periods) as Period[]).map((value) => (
                <Button
                  key={value}
                  className={s.toggle}
                  aria-pressed={period === value}
                  onClick={() => {
                    if (period === value) return;
                    setPeriod(value);
                    setSelection(null);
                  }}
                >
                  {periods[value].label}
                </Button>
              ))}
            </div>
          }
        />
        <Text as="p" variant="caption" className={s.date}>
          {range}
        </Text>
        <dl className={s.stats}>
          <div>
            <dt>
              <Text variant="caption">Completed</Text>
            </dt>
            <dd>
              <Text variant="metric">{number.format(completed)}</Text>
            </dd>
          </div>
          <div>
            <dt>
              <Text variant="caption">On time</Text>
            </dt>
            <dd>
              <Text variant="metric">
                {percent.format((completed - late) / completed)}
              </Text>
            </dd>
          </div>
          <div>
            <dt>
              <Text variant="caption">Late</Text>
            </dt>
            <dd>
              <Text variant="metric">{number.format(late)}</Text>
            </dd>
          </div>
        </dl>
        <section className={s.report} aria-labelledby={id + "trend"}>
          <div className={s.chartHeader}>
            <h3 id={id + "trend"}>
              <Text variant="title">Delivery trend</Text>
            </h3>
            <div className={s.metrics} role="group" aria-label="Chart metric">
              {(Object.keys(metrics) as Metric[]).map((value) => (
                <Button
                  key={value}
                  className={s.toggle}
                  aria-pressed={metric === value}
                  onClick={() => setMetric(value)}
                >
                  {metrics[value]}
                </Button>
              ))}
            </div>
          </div>
          <p className={s.readout} role="status">
            <Text variant="caption">{active.label}</Text>
            <Text>
              {number.format(active[metric])} {metrics[metric].toLowerCase()}
            </Text>
          </p>
          <div className={s.chart}>
            <div aria-hidden="true" className={s.axis}>
              {[1, 0.75, 0.5, 0.25, 0].map((fraction) => (
                <span key={fraction}>{number.format(chartMax * fraction)}</span>
              ))}
            </div>
            <Reflow
              className={s.plot}
              role="group"
              aria-label="Inspect a delivery data point"
            >
              <svg
                aria-hidden="true"
                className={s.graph}
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient
                    id={id + "area"}
                    x1="0"
                    x2="0"
                    y1="0"
                    y2="1"
                    gradientUnits="objectBoundingBox"
                  >
                    <stop
                      offset="0%"
                      stopColor="currentColor"
                      stopOpacity="0.24"
                    />
                    <stop
                      offset="100%"
                      stopColor="currentColor"
                      stopOpacity="0.02"
                    />
                  </linearGradient>
                </defs>
                {[0, 25, 50, 75, 100].map((y) => (
                  <line
                    key={y}
                    x1="0"
                    x2="100"
                    y1={y}
                    y2={y}
                    className={s.gridline}
                  />
                ))}
                <polygon
                  points={
                    series +
                    " " +
                    coordinates.at(-1)!.x +
                    ",100 " +
                    coordinates[0].x +
                    ",100"
                  }
                  fill={"url(#" + id + "area)"}
                />
                <polyline
                  points={series}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              <span
                aria-hidden="true"
                className={s.marker}
                data-reflow="cursor"
                style={{ insetInlineStart: coordinates[activeIndex].x + "%" }}
              />
              <div className={s.points}>
                {points.map((point, index) => (
                  <button
                    key={point.label}
                    type="button"
                    className={s.point}
                    aria-label={
                      point.label +
                      ", " +
                      number.format(point[metric]) +
                      " " +
                      metrics[metric].toLowerCase()
                    }
                    aria-pressed={index === activeIndex}
                    onClick={() => setSelection(index)}
                  >
                    <span
                      className={s.dot}
                      style={{ insetBlockStart: coordinates[index].y + "%" }}
                    />
                    <span className={s.pointLabel} aria-hidden="true">
                      {point.label.replace("Nov ", "")}
                    </span>
                  </button>
                ))}
              </div>
            </Reflow>
          </div>
          <p className={s.axisLabel}>
            November {period === "week" ? "· by day" : "· by week"}
          </p>
        </section>
        <details className={s.data}>
          <summary>View delivery data</summary>
          <table>
            <caption>
              {range}. Late deliveries are included in the completed total.
            </caption>
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Completed</th>
                <th scope="col">Late</th>
              </tr>
            </thead>
            <tbody>
              {points.map((point) => (
                <tr key={point.label}>
                  <th scope="row">{point.label}</th>
                  <td>{number.format(point.completed)}</td>
                  <td>{number.format(point.late)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </Stack>
    </Theme>
  );
}
