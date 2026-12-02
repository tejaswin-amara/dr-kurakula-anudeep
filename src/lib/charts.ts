import * as Plot from "@observablehq/plot";
import { parseHTML } from "linkedom";
import results from "../data/results.json";

// Charts are rendered to static SVG at build time. No chart code ships to the browser.
const { document } = parseHTML("<!doctype html><html><body></body></html>");

const base = {
  document,
  style: {
    background: "transparent",
    color: "var(--text)",
    fontSize: "13px",
    fontFamily: "var(--font-sans)",
  },
  width: 640,
} as const;

const C1 = "var(--chart-1)";
const C2 = "var(--chart-2)";
const C3 = "var(--chart-3)";

function out(el: Element | SVGElement | HTMLElement): string {
  // Plot labels inner <g> groups with aria-label, which axe rejects on role-less elements.
  // The figure is exposed once, as role="img" with its own label, plus a data table.
  return (el as HTMLElement).outerHTML.replace(/ aria-(label|hidden)="[^"]*"/g, "");
}

export function efficiencyChart(): string {
  const data = results.efficiencyProgression.map((d) => ({
    ...d,
    name: `${d.label} (${d.platform})`,
  }));
  return out(
    Plot.plot({
      ...base,
      height: 250,
      marginBottom: 50,
      marginLeft: 200,
      marginRight: 56,
      x: {
        domain: [0, 100],
        label: "Energy-management efficiency (%)",
        labelAnchor: "center",
        labelArrow: "none",
        grid: true,
      },
      y: { label: null, domain: data.map((d) => d.name) },
      color: { domain: ["Simulation", "HIL (dSPACE)"], range: [C1, C2] },
      marks: [
        Plot.barX(data, { x: "value", y: "name", fill: "platform" }),
        Plot.text(data, {
          x: "value",
          y: "name",
          text: (d: { value: number }) => `${d.value}%`,
          dx: 6,
          textAnchor: "start",
          fill: "currentColor",
        }),
        Plot.ruleX([0]),
      ],
    }),
  );
}

export function modeChart(): string {
  const rows = results.modeEfficiency.flatMap((d) => [
    { mode: d.mode, series: "Stateflow baseline", value: d.baseline },
    { mode: d.mode, series: "Proposed RL controller", value: d.proposed },
  ]);
  return out(
    Plot.plot({
      ...base,
      height: 300,
      marginBottom: 40,
      fx: { label: null, domain: results.modeEfficiency.map((d) => d.mode) },
      x: { axis: null, domain: ["Stateflow baseline", "Proposed RL controller"] },
      y: { domain: [0, 100], grid: true, label: "Efficiency (%)" },
      color: { domain: ["Stateflow baseline", "Proposed RL controller"], range: [C3, C1] },
      marks: [
        Plot.barY(rows, { fx: "mode", x: "series", y: "value", fill: "series" }),
        Plot.text(rows, {
          fx: "mode",
          x: "series",
          y: "value",
          text: (d: { value: number }) => `${d.value}`,
          dy: -8,
          fill: "currentColor",
        }),
        Plot.ruleY([0]),
      ],
    }),
  );
}

export function chargingChart(): string {
  const d = results.charging;
  return out(
    Plot.plot({
      ...base,
      height: 200,
      marginBottom: 50,
      marginLeft: 110,
      marginRight: 30,
      x: {
        type: "log",
        domain: [0.1, 400],
        ticks: [0.1, 1, 10, 100],
        tickFormat: (d: number) => `${d} s`,
        label: "Time to full state of charge (log scale)",
        labelAnchor: "center",
        labelArrow: "none",
        grid: true,
      },
      y: { label: null },
      marks: [
        Plot.link(d, {
          x1: "before",
          x2: "after",
          y: "component",
          stroke: "currentColor",
          strokeOpacity: 0.4,
        }),
        Plot.dot(d, { x: "before", y: "component", fill: C3, r: 6 }),
        Plot.dot(d, { x: "after", y: "component", fill: C1, r: 6 }),
        Plot.text(d, {
          x: "before",
          y: "component",
          text: (r: { before: number }) => `${r.before} s`,
          dy: -14,
        }),
        Plot.text(d, {
          x: "after",
          y: "component",
          text: (r: { after: number }) => `${r.after} s`,
          dy: -14,
        }),
      ],
    }),
  );
}

export function regressionChart(): string {
  const d = results.regression.map((r) => ({ ...r, selected: r.model.includes("selected") }));
  return out(
    Plot.plot({
      ...base,
      height: 360,
      marginBottom: 50,
      marginLeft: 170,
      marginRight: 60,
      x: {
        type: "log",
        domain: [0.01, 2000],
        ticks: [0.01, 0.1, 1, 10, 100, 1000],
        tickFormat: (d: number) => String(d),
        label: "Mean absolute error (log scale, lower is better)",
        labelAnchor: "center",
        labelArrow: "none",
        grid: true,
      },
      y: { label: null, domain: d.map((r) => r.model) },
      marks: [
        Plot.ruleY(d, {
          y: "model",
          x1: 0.01,
          x2: "mae",
          stroke: "currentColor",
          strokeOpacity: 0.3,
        }),
        Plot.dot(d, {
          x: "mae",
          y: "model",
          r: 6,
          fill: (r: { selected: boolean }) => (r.selected ? C1 : C3),
        }),
        Plot.text(d, {
          x: "mae",
          y: "model",
          text: (r: { mae: number }) => String(r.mae),
          dx: 12,
          textAnchor: "start",
        }),
      ],
    }),
  );
}
