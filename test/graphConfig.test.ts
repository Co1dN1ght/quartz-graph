import { describe, expect, it } from "vitest";
import { readGraphConfig } from "../src/components/scripts/graphConfig";

describe("the graph script's settings", () => {
  it("keeps explicit zeros", () => {
    const config = readGraphConfig({
      repelForce: 0,
      centerForce: 0,
      linkDistance: 0,
      fontSize: 0,
      opacityScale: 0,
      depth: 0,
    });
    expect(config).toMatchObject({
      repelForce: 0,
      centerForce: 0,
      linkDistance: 0,
      fontSize: 0,
      opacityScale: 0,
      depth: 0,
    });
  });

  it("keeps explicit false", () => {
    const config = readGraphConfig({
      drag: false,
      zoom: false,
      showTags: false,
      focusOnHover: false,
      enableRadial: false,
    });
    expect(config).toMatchObject({
      drag: false,
      zoom: false,
      showTags: false,
      focusOnHover: false,
      enableRadial: false,
    });
  });

  it("keeps the values it is given", () => {
    const given = {
      drag: false,
      zoom: true,
      depth: -1,
      scale: 0.9,
      repelForce: 2,
      centerForce: 0.1,
      linkDistance: 50,
      fontSize: 1,
      opacityScale: 3,
      removeTags: ["x"],
      showTags: true,
      focusOnHover: true,
      enableRadial: true,
      colorGroups: [{ query: 'path:"notes/" tag:#ch1', color: "#2563eb" }],
      excludePaths: ["raw"],
      nodeSizeMultiplier: 1.4,
      lineSizeMultiplier: 0.75,
    };
    expect(readGraphConfig(given)).toEqual(given);
  });

  it("fills in missing values", () => {
    expect(readGraphConfig({})).toEqual({
      drag: true,
      zoom: true,
      depth: 1,
      scale: 1,
      repelForce: 0.5,
      centerForce: 0.3,
      linkDistance: 30,
      fontSize: 0.6,
      opacityScale: 1,
      removeTags: [],
      showTags: true,
      focusOnHover: false,
      enableRadial: false,
      colorGroups: [],
      excludePaths: [],
      nodeSizeMultiplier: 1,
      lineSizeMultiplier: 1,
    });
    expect(readGraphConfig(undefined).centerForce).toBe(0.3);
    expect(readGraphConfig({ centerForce: null, removeTags: null }).centerForce).toBe(0.3);
  });

  it("keeps a scale above 0 (labels are drawn at 1 / scale)", () => {
    expect(readGraphConfig({ scale: 0 }).scale).toBe(1);
    expect(readGraphConfig({ scale: -1 }).scale).toBe(1);
    expect(readGraphConfig({ scale: 0.2 }).scale).toBe(0.2);
  });

  it("drops malformed color groups and keeps string lists", () => {
    const config = readGraphConfig({
      colorGroups: [
        { query: 'path:"a/"', color: "#123456" },
        { query: 42, color: "#ffffff" },
        { query: "tag:#x" },
        null,
      ],
      excludePaths: ["raw", 7, null],
      nodeSizeMultiplier: 0,
      lineSizeMultiplier: -1,
    });
    expect(config.colorGroups).toEqual([{ query: 'path:"a/"', color: "#123456" }]);
    expect(config.excludePaths).toEqual(["raw"]);
    expect(config.nodeSizeMultiplier).toBe(1);
    expect(config.lineSizeMultiplier).toBe(1);
  });
});
