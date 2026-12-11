import { VIDEO_FRAME } from "@shikoai/core";

/**
 * The composition's index.html: one canvas clip for the 3D world (engine/main.js) and the HTML layer
 * (engine/timeline.js). No user text goes in here; it all comes from data.js and is set as textContent.
 */
export function compositionHtml(seconds: number): string {
  const d = seconds.toFixed(3);
  const { width, height } = VIDEO_FRAME;
  return `<!doctype html>
<!-- Made by ShikoAi from a prompt: 3D kit (three.js, MIT), text (GSAP), voice (Kokoro), score made in code. -->
<html lang="en" data-resolution="portrait">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${width}, height=${height}" />
    <script type="importmap">{ "imports": { "three": "./assets/vendor/three.module.min.js", "three/addons/": "./assets/vendor/three-addons/" } }</script>
    <script src="assets/vendor/gsap.min.js"></script>
    <script src="data.js"></script>
    <link rel="stylesheet" href="kit.css" />
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${d}" data-width="${width}" data-height="${height}">
      <canvas id="gl" class="clip" width="${width}" height="${height}" data-start="0" data-duration="${d}" data-track-index="0"></canvas>
      <div id="vignette" class="layer"></div>
      <div id="lb" class="layer"></div>
      <h1 id="hook" class="t"></h1>
      <div id="overlays"></div>
      <div id="endbg" class="layer"></div>
      <div id="end" class="t"><b></b><em>Follow for more</em></div>
      <div id="captions"></div>
      <div id="flash" class="layer"></div>
      <div id="grain" class="layer"></div>
    </div>
    <script src="engine/timeline.js"></script>
    <script type="module" src="engine/main.js"></script>
  </body>
</html>
`;
}
