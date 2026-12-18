---
"@quartz-community/graph": patch
---

The graph no longer loads d3 or PixiJS from the CDN when the page already has them (window.d3 / window.PIXI), applies opacityScale to the labels of the first render, shows a message instead of an empty box when PixiJS cannot start a renderer, and leaves tag pages (tags/*) out of the graph when showTags is off (#46).
