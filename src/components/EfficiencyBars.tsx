// The efficiency figure as an interactive bklit-ui bar chart: hover or focus a bar for its value.
// It replaces the static chart once loaded; the static SVG and the data table remain as the fallback.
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
  return (
    <div className="bk-chart" data-live role="img" aria-label={alt}>
      <BarChart data={data} xDataKey="label" aspectRatio="2 / 1">
        <Grid horizontal />
        <Bar dataKey="value" fill="var(--chart-line-primary)" lineCap="round" />
        <BarXAxis />
        <ChartTooltip />
      </BarChart>
    </div>
  );
}
