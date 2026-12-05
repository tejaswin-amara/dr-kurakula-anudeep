// The efficiency figure as an interactive bklit-ui bar chart: hover or focus a bar for its value.
// MotionConfig reducedMotion="user" drops its transform animations when the visitor prefers reduced
// motion (WCAG 2.3.3). It replaces the static chart once loaded; the static SVG and the data table remain as the fallback.
import { MotionConfig, useReducedMotion } from "motion/react";
import "../styles/bklit.css";
import { Bar } from "./bklit/charts/bar";
import { BarChart } from "./bklit/charts/bar-chart";
import { BarXAxis } from "./bklit/charts/bar-x-axis";
import { Grid } from "./bklit/charts/grid";
import { ChartTooltip } from "./bklit/charts/tooltip/chart-tooltip";

export interface EfficiencyDatum extends Record<string, unknown> {
  label: string;
  value: number;
}

export default function EfficiencyBars({ data, alt }: { data: EfficiencyDatum[]; alt: string }) {
  // MotionConfig covers motion components; the chart's own bar growth needs switching off explicitly.
  const still = useReducedMotion() === true;
  return (
    <div className="bk-chart" data-live role="img" aria-label={alt}>
      <MotionConfig reducedMotion="user">
        <BarChart
          data={data}
          animationDuration={still ? 0 : undefined}
          xDataKey="label"
          aspectRatio="2 / 1"
        >
          <Grid horizontal />
          <Bar animate={!still} dataKey="value" fill="var(--chart-line-primary)" lineCap="round" />
          <BarXAxis />
          <ChartTooltip />
        </BarChart>
      </MotionConfig>
    </div>
  );
}
