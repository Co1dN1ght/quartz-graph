// A graph container's settings (its `data-cfg`) as the graph script reads them. The component
// writes every option with its default; a value is replaced only when it is missing, so an
// explicit `0` (`centerForce: 0`, `repelForce: 0`) or `false` is kept.

import type { ColorGroup } from "./graphData";

export interface GraphConfig {
  drag: boolean;
  zoom: boolean;
  depth: number;
  scale: number;
  repelForce: number;
  centerForce: number;
  linkDistance: number;
  fontSize: number;
  opacityScale: number;
  removeTags: string[];
  showTags: boolean;
  focusOnHover: boolean;
  enableRadial: boolean;
  colorGroups: ColorGroup[];
  excludePaths: string[];
  nodeSizeMultiplier: number;
  lineSizeMultiplier: number;
}

const isNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);
const number = (value: unknown, fallback: number) => (isNumber(value) ? value : fallback);
const boolean = (value: unknown, fallback: boolean) =>
  typeof value === "boolean" ? value : fallback;
const positive = (value: unknown, fallback: number) =>
  isNumber(value) && value > 0 ? value : fallback;

function readColorGroups(value: unknown): ColorGroup[] {
  if (!Array.isArray(value)) return [];
  const groups: ColorGroup[] = [];
  for (const item of value) {
    if (item && typeof item === "object") {
      const record = item as Record<string, unknown>;
      if (typeof record.query === "string" && typeof record.color === "string") {
        groups.push({ query: record.query, color: record.color });
      }
    }
  }
  return groups;
}

function readStrings(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

export function readGraphConfig(raw: Record<string, unknown> | null | undefined): GraphConfig {
  const config = raw ?? {};
  const scale = config.scale;
  return {
    drag: boolean(config.drag, true),
    zoom: boolean(config.zoom, true),
    depth: number(config.depth, 1),
    // labels are drawn at 1 / scale: a scale of 0 or less would hide them
    scale: isNumber(scale) && scale > 0 ? scale : 1,
    repelForce: number(config.repelForce, 0.5),
    centerForce: number(config.centerForce, 0.3),
    linkDistance: number(config.linkDistance, 30),
    fontSize: number(config.fontSize, 0.6),
    opacityScale: number(config.opacityScale, 1),
    removeTags: Array.isArray(config.removeTags) ? (config.removeTags as string[]) : [],
    showTags: boolean(config.showTags, true),
    focusOnHover: boolean(config.focusOnHover, false),
    enableRadial: boolean(config.enableRadial, false),
    colorGroups: readColorGroups(config.colorGroups),
    excludePaths: readStrings(config.excludePaths),
    nodeSizeMultiplier: positive(config.nodeSizeMultiplier, 1),
    lineSizeMultiplier: positive(config.lineSizeMultiplier, 1),
  };
}
