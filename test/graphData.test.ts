import { describe, expect, it } from "vitest";
import {
  buildGraphData,
  collectEdges,
  colorForNode,
  contentBySlug,
  neighbourhood,
  parseObsidianQuery,
  type GraphContentEntry,
} from "../src/components/scripts/graphData";

/** A content index entry as Quartz writes it (links are simple slugs, every entry has tags). */
function entry(slug: string, title: string, links: string[], tags: string[] = []) {
  return { slug, filePath: `${slug}.md`, title, links, tags, content: "" };
}

// A→B, B→C, D→A; A is tagged x. B also links to a page that doesn't exist.
const contentIndex: Record<string, GraphContentEntry> = {
  a: entry("a", "A", ["b"], ["x"]),
  b: entry("b", "B", ["c", "missing"]),
  c: entry("c", "C", []),
  d: entry("d", "D", ["a"]),
};
const data = contentBySlug(contentIndex);

const ids = (graph: ReturnType<typeof buildGraphData>) => graph.nodes.map((n) => n.id).sort();

describe("buildGraphData", () => {
  it("shows the pages one link away (either direction) at depth 1", () => {
    const graph = buildGraphData(data, "a", { depth: 1 });
    expect(ids(graph)).toEqual(["a", "b", "d"]);
    expect(graph.links).toEqual([
      { source: "a", target: "b" },
      { source: "d", target: "a" },
    ]);
  });

  it("adds the pages two links away at depth 2", () => {
    const graph = buildGraphData(data, "a", { depth: 2 });
    expect(ids(graph)).toEqual(["a", "b", "c", "d"]);
    expect(graph.links).toHaveLength(3);
  });

  it("shows only the page at depth 0", () => {
    const graph = buildGraphData(data, "c", { depth: 0 });
    expect(ids(graph)).toEqual(["c"]);
    expect(graph.links).toEqual([]);
  });

  it("shows every page and tag at depth -1 with showTags", () => {
    const graph = buildGraphData(data, "c", { depth: -1, showTags: true });
    expect(ids(graph)).toEqual(["a", "b", "c", "d", "tags/x"]);
    expect(graph.nodes.find((n) => n.id === "tags/x")).toEqual({
      id: "tags/x",
      text: "#x",
      tags: [],
    });
    expect(graph.links).toContainEqual({ source: "a", target: "tags/x" });
  });

  it("leaves out removeTags", () => {
    const graph = buildGraphData(data, "a", { depth: -1, showTags: true, removeTags: ["x"] });
    expect(ids(graph)).toEqual(["a", "b", "c", "d"]);
    expect(graph.links.some((l) => l.target.startsWith("tags/"))).toBe(false);
  });

  describe("tag pages in the content index (tag-page's virtual pages, #46)", () => {
    const withTagPages = contentBySlug({
      ...contentIndex,
      "tags/x": entry("tags/x", "x", []),
      "tags/y": entry("tags/y", "y", []),
      "tags/index": entry("tags/index", "Tags", []),
    });

    it("are left out without showTags, at depth -1", () => {
      const graph = buildGraphData(withTagPages, "a", { depth: -1, showTags: false });
      expect(ids(graph)).toEqual(["a", "b", "c", "d"]);
    });

    it("and in the local graph, also when a page links to one", () => {
      const linked = new Map(withTagPages);
      linked.set("c", entry("c", "C", ["tags/y"]));
      const graph = buildGraphData(linked, "c", { depth: 1 });
      expect(ids(graph)).toEqual(["b", "c"]);
      expect(graph.links).toEqual([{ source: "b", target: "c" }]);
    });

    it("are the tag nodes with showTags (one node per tag), except removeTags", () => {
      const graph = buildGraphData(withTagPages, "a", {
        depth: -1,
        showTags: true,
        removeTags: ["y"],
      });
      expect(ids(graph)).toEqual(["a", "b", "c", "d", "tags/", "tags/x"]);
      expect(graph.nodes.find((n) => n.id === "tags/x")!.text).toBe("#x");
      expect(graph.links.filter((l) => l.target === "tags/x")).toEqual([
        { source: "a", target: "tags/x" },
      ]);
    });
  });

  it("counts each node's links", () => {
    const graph = buildGraphData(data, "a", { depth: 1 });
    expect(graph.degree.get("a")).toBe(2);
    expect(graph.degree.get("b")).toBe(1);
    expect(graph.degree.get("d")).toBe(1);
    // links to nodes outside the neighbourhood (B→C) don't count
    expect(buildGraphData(data, "a", { depth: 2 }).degree.get("b")).toBe(2);
    // the tag's link does
    expect(buildGraphData(data, "a", { depth: 1, showTags: true }).degree.get("a")).toBe(3);
  });

  it("names pages by title and carries their tags", () => {
    const graph = buildGraphData(data, "a", { depth: 0 });
    expect(graph.nodes).toEqual([{ id: "a", text: "A", tags: ["x"] }]);
  });

  it("keys the home page and folder pages as links refer to them", () => {
    const site = contentBySlug({
      index: entry("index", "Home", ["notes/"]),
      "notes/index": entry("notes/index", "Notes", ["notes/a"]),
      "notes/a": entry("notes/a", "", ["/"]),
    });
    expect([...site.keys()]).toEqual(["/", "notes/", "notes/a"]);
    const graph = buildGraphData(site, "/", { depth: 1 });
    expect(graph.nodes).toEqual([
      { id: "/", text: "Home", tags: [] },
      { id: "notes/", text: "Notes", tags: [] },
      // without a title: the slug
      { id: "notes/a", text: "notes/a", tags: [] },
    ]);
  });

  describe("Obsidian color groups and path exclusions", () => {
    const colored = contentBySlug({
      "linear/concepts/a": {
        ...entry("linear/concepts/a", "A", [], ["章/一", "概念"]),
        filePath: "linear/concepts/a.md",
      },
      "linear/concepts/b": {
        ...entry("linear/concepts/b", "B", [], ["章/二"]),
        filePath: "linear/concepts/b.md",
      },
      "linear/analyses/c": {
        ...entry("linear/analyses/c", "C", [], []),
        filePath: "linear/analyses/c.md",
      },
      "linear/sources/s": {
        ...entry("linear/sources/s", "S", [], []),
        filePath: "linear/sources/s.md",
      },
    });
    const options = {
      depth: -1,
      excludePaths: ["/sources/"],
      colorGroups: [
        { query: 'path:"linear/concepts" tag:#章/一', color: "#111111" },
        { query: 'path:"linear/concepts"', color: "#222222" },
        { query: 'path:"linear/analyses"', color: "#333333" },
      ],
    };

    it("parses quoted paths and tags, with optional negation", () => {
      expect(parseObsidianQuery('path:"linear/concepts" tag:#章/一 -tag:#草图')).toEqual([
        { negated: false, kind: "path", value: "linear/concepts" },
        { negated: false, kind: "tag", value: "章/一" },
        { negated: true, kind: "tag", value: "草图" },
      ]);
      expect(parseObsidianQuery('path:"资料摘要 sources"')).toEqual([
        { negated: false, kind: "path", value: "资料摘要 sources" },
      ]);
    });

    it("uses the first matching group and matches tags from the content index", () => {
      expect(colorForNode(options.colorGroups, { id: "linear/concepts/a", tags: ["章/一"] })).toBe(
        "#111111",
      );
      expect(colorForNode(options.colorGroups, { id: "linear/concepts/b", tags: ["章/二"] })).toBe(
        "#222222",
      );
      expect(colorForNode(options.colorGroups, { id: "linear/analyses/c", tags: [] })).toBe(
        "#333333",
      );
      expect(colorForNode(options.colorGroups, { id: "other/d", tags: ["章/一"] })).toBeUndefined();
    });

    it("drops excluded pages and their links before building the graph", () => {
      const graph = buildGraphData(colored, "linear/concepts/a", options);
      expect(ids(graph)).toEqual(["linear/analyses/c", "linear/concepts/a", "linear/concepts/b"]);
      expect(graph.nodes.find((n) => n.id === "linear/concepts/a")!.color).toBe("#111111");
      expect(graph.nodes.find((n) => n.id === "linear/concepts/b")!.color).toBe("#222222");
      const linked = new Map(colored);
      linked.set("linear/concepts/a", {
        ...linked.get("linear/concepts/a")!,
        links: ["linear/sources/s", "linear/concepts/b"],
      });
      const trimmed = buildGraphData(linked, "linear/concepts/a", options);
      expect(ids(trimmed)).toEqual(["linear/analyses/c", "linear/concepts/a", "linear/concepts/b"]);
      expect(trimmed.links).toEqual([{ source: "linear/concepts/a", target: "linear/concepts/b" }]);
    });
  });
});

describe("collectEdges / neighbourhood", () => {
  it("drops links to pages that don't exist", () => {
    const { links, adjacency } = collectEdges(data);
    expect(links).toEqual([
      { source: "a", target: "b" },
      { source: "b", target: "c" },
      { source: "d", target: "a" },
    ]);
    expect(adjacency.get("a")).toEqual(["b", "d"]);
    expect(adjacency.has("missing")).toBe(false);
  });

  it("walks breadth-first from the page, nearest first", () => {
    const { adjacency } = collectEdges(data, { showTags: true });
    expect([...neighbourhood(adjacency, "c", 3)]).toEqual(["c", "b", "a", "tags/x", "d"]);
    expect([...neighbourhood(adjacency, "c", 1)]).toEqual(["c", "b"]);
  });
});
