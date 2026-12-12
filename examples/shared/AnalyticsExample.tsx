"use client";

import { useId, useState } from "react";
import {
  TileBoard,
  BoardButton,
  PageHeader,
  Reflow,
  Stack,
  Text,
  Button,
  Theme,
  ViewTransition,
} from "@pane-ui/react";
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

const metrics = { completed: "Completed", onTime: "On time", late: "Late" };

type Period = keyof typeof periods;
type Metric = keyof typeof metrics;

const number = new Intl.NumberFormat("en-US");
const percent = new Intl.NumberFormat("en-US", {
  style: "percent",
  maximumFractionDigits: 1,
});

type Totals = { completed: number; late: number };

function valueFor(point: Totals, metric: Metric) {
  return metric === "onTime"
    ? (point.completed - point.late) / point.completed
    : point[metric];
}

function formatValue(value: number, metric: Metric) {
  return (metric === "onTime" ? percent : number).format(value);
}

function trend(period: Period, metric: Metric) {
  const { points } = periods[period];
  const values = points.map((point) => valueFor(point, metric));
  const step = metric === "late" ? 5 : period === "week" ? 25 : 100;
  const max =
    metric === "onTime"
      ? 1
      : Math.ceil(Math.max(...values) / (step * 4)) * step * 4;
  const coordinates = values.map((value, index) => ({
    x: ((index + 0.5) / points.length) * 100,
    y: (1 - value / max) * 100,
  }));
  const series = coordinates.map(({ x, y }) => x + "," + y).join(" ");
  return { values, max, coordinates, series };
}

export function AnalyticsExample() {
  const [period, setPeriod] = useState<Period>("week");
  const [metric, setMetric] = useState<Metric>("completed");
  const [direction, setDirection] = useState<"forward" | "backward">("forward");
  const [selection, setSelection] = useState<number | null>(null);
  const id = useId();
  const keys = Object.keys(metrics) as Metric[];
  const { points, range } = periods[period];
  const completed = points.reduce((sum, point) => sum + point.completed, 0);
  const late = points.reduce((sum, point) => sum + point.late, 0);
  const trends = {
    completed: trend(period, "completed"),
    onTime: trend(period, "onTime"),
    late: trend(period, "late"),
  };
  const { values, max: chartMax, coordinates, series } = trends[metric];
  const areaId = id + "area" + metric;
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
        <TileBoard
          className={s.stats}
          aria-label="Chart metric"
          role="group"
          linearize
          groups={[
            {
              rows: ["completed completed onTime onTime late late"],
              rowsAt: {
                narrow: [
                  "completed completed completed completed",
                  "onTime onTime late late",
                ],
              },
              items: keys.map((key, index) => ({
                id: key,
                content: (
                  <BoardButton
                    label={metrics[key]}
                    aria-pressed={metric === key}
                    aria-controls={id + "report"}
                    aria-describedby={id + key}
                    className={s.stat}
                    updateKey={period}
                    artwork={
                      <svg
                        viewBox="0 0 100 100"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                      >
                        <polyline
                          points={trends[key].series}
                          vectorEffect="non-scaling-stroke"
                          stroke="currentColor"
                          strokeWidth="2"
                          fill="none"
                        />
                      </svg>
                    }
                    onClick={() => {
                      if (key === metric) return;
                      setDirection(
                        index < keys.indexOf(metric) ? "backward" : "forward",
                      );
                      setMetric(key);
                    }}
                  >
                    <Text id={id + key} variant="metric">
                      {formatValue(valueFor({ completed, late }, key), key)}
                    </Text>
                  </BoardButton>
                ),
              })),
            },
          ]}
        />
        <section
          id={id + "report"}
          className={s.report}
          aria-labelledby={id + "trend"}
        >
          <h3 id={id + "trend"}>
            <Text variant="title">Delivery trend</Text>
          </h3>
          <p className={s.readout} role="status">
            <Text variant="caption">{active.label}</Text>
            <Text>
              {formatValue(values[activeIndex], metric)}{" "}
              {metrics[metric].toLowerCase()}
            </Text>
          </p>
          <ViewTransition viewKey={metric} direction={direction}>
            <div className={s.chart}>
              <div aria-hidden="true" className={s.axis}>
                {[1, 0.75, 0.5, 0.25, 0].map((fraction) => (
                  <span key={fraction}>
                    {formatValue(chartMax * fraction, metric)}
                  </span>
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
                      id={areaId}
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
                    fill={"url(#" + areaId + ")"}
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
                        formatValue(values[index], metric) +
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
          </ViewTransition>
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
                <th scope="col">On time</th>
                <th scope="col">Late</th>
              </tr>
            </thead>
            <tbody>
              {points.map((point) => (
                <tr key={point.label}>
                  <th scope="row">{point.label}</th>
                  <td>{number.format(point.completed)}</td>
                  <td>{percent.format(valueFor(point, "onTime"))}</td>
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
