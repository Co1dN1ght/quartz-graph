import type {
  QuartzComponent,
  QuartzComponentConstructor,
  QuartzComponentProps,
} from "@quartz-community/types";
import { classNames } from "../util/lang";
import { i18n } from "../i18n";
import style from "./styles/graph.scss";
// @ts-expect-error - inline script imported as string by esbuild loader
import script from "./scripts/graph.inline.ts";

export interface D3Config {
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
  focusOnHover?: boolean;
  enableRadial?: boolean;
  colorGroups: { query: string; color: string }[];
  excludePaths: string[];
  nodeSizeMultiplier: number;
  lineSizeMultiplier: number;
}

export interface GraphOptions {
  colorGroups?: { query: string; color: string }[];
  excludePaths?: string[];
  localGraph?: Partial<D3Config>;
  globalGraph?: Partial<D3Config>;
}

const defaultOptions: GraphOptions = {
  localGraph: {
    drag: true,
    zoom: true,
    depth: 1,
    scale: 1.1,
    repelForce: 0.5,
    centerForce: 0.3,
    linkDistance: 30,
    fontSize: 0.6,
    opacityScale: 1,
    showTags: true,
    removeTags: [],
    focusOnHover: false,
    enableRadial: false,
    colorGroups: [],
    excludePaths: [],
    nodeSizeMultiplier: 1,
    lineSizeMultiplier: 1,
  },
  globalGraph: {
    drag: true,
    zoom: true,
    depth: -1,
    scale: 0.9,
    repelForce: 0.5,
    centerForce: 0.2,
    linkDistance: 30,
    fontSize: 0.6,
    opacityScale: 1,
    showTags: true,
    removeTags: [],
    focusOnHover: true,
    enableRadial: true,
    colorGroups: [],
    excludePaths: [],
    nodeSizeMultiplier: 1,
    lineSizeMultiplier: 1,
  },
};

// The global graph button's drawing: rendered inline, and declared in Graph.icons so that
// Quartz 5.6+ can serve it from one shared icon file instead.
const globalGraphIcon = (
  <path d="M49 0c-3.3 0-6 2.7-6 6q.01 1.56.73 2.86l-9.83 9.83C32.54 17.63 30.85 17 29 17s-3.54.63-4.9 1.69l-7.67-7.67q.55-.9.57-2.02c0-2.2-1.8-4-4-4S9 6.8 9 9s1.8 4 4 4q1.11-.02 2.02-.57l7.67 7.67C21.63 21.46 21 23.15 21 25s.63 3.54 1.69 4.9L10.02 42.56C8.96 41.6 7.55 41 6 41c-3.3 0-6 2.7-6 6s2.7 6 6 6 6-2.7 6-6q-.01-1.56-.73-2.86L24.1 31.31c1.1.86 2.44 1.44 3.9 1.62v10.16c-2.83.48-5 2.94-5 5.91 0 3.3 2.7 6 6 6s6-2.7 6-6c0-2.97-2.17-5.43-5-5.91V32.93c1.46-.18 2.8-.76 3.9-1.62l7.67 7.67c-.35.6-.57 1.28-.57 2.02 0 2.2 1.8 4 4 4s4-1.8 4-4-1.8-4-4-4c-.74 0-1.42.22-2.02.57l-7.67-7.67C36.37 28.54 37 26.85 37 25s-.63-3.54-1.69-4.9l9.67-9.66C46.04 11.4 47.45 12 49 12c3.3 0 6-2.7 6-6s-2.7-6-6-6M11 9c0-1.1.9-2 2-2s2 .9 2 2-.9 2-2 2-2-.9-2-2M6 51c-2.2 0-4-1.8-4-4s1.8-4 4-4 4 1.8 4 4-1.8 4-4 4m27-2c0 2.2-1.8 4-4 4s-4-1.8-4-4 1.8-4 4-4 4 1.8 4 4m-4-18c-3.3 0-6-2.7-6-6s2.7-6 6-6 6 2.7 6 6-2.7 6-6 6m18 10c0 1.1-.9 2-2 2s-2-.9-2-2 .9-2 2-2 2 .9 2 2m2-31c-2.2 0-4-1.8-4-4s1.8-4 4-4 4 1.8 4 4-1.8 4-4 4" />
);

export default ((userOpts?: Partial<GraphOptions>) => {
  const Graph: QuartzComponent = ({ displayClass, cfg }: QuartzComponentProps) => {
    const shared = {
      ...(userOpts?.colorGroups !== undefined ? { colorGroups: userOpts.colorGroups } : {}),
      ...(userOpts?.excludePaths !== undefined ? { excludePaths: userOpts.excludePaths } : {}),
    };
    const localGraph = { ...defaultOptions.localGraph, ...shared, ...userOpts?.localGraph };
    const globalGraph = { ...defaultOptions.globalGraph, ...shared, ...userOpts?.globalGraph };

    return (
      <div class={classNames(displayClass, "graph")}>
        <h3>{i18n(cfg.locale ?? "en-US").components.graph.title}</h3>
        <div class="graph-outer">
          <div class="graph-container" data-cfg={JSON.stringify(localGraph)}></div>
          <button class="global-graph-icon" aria-label="Global Graph">
            <svg
              data-icon="graph-global"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 55 55"
              fill="currentColor"
            >
              {globalGraphIcon}
            </svg>
          </button>
        </div>
        <div class="global-graph-outer">
          <div class="global-graph-container" data-cfg={JSON.stringify(globalGraph)}></div>
        </div>
      </div>
    );
  };

  Graph.css = style;
  Graph.afterDOMLoaded = script;
  Graph.icons = { "graph-global": globalGraphIcon };

  return Graph;
}) satisfies QuartzComponentConstructor;
