# Brand prompts

The app currently ships with a custom vector mark and vector route artwork. These are the prompts prepared for an OpenAI image generation model if one is connected later.

## App logo mark

> App icon logo mark for a premium network latency and gaming route optimizer called PulseRoute. A bold abstract heartbeat pulse line that turns into a fast route path with two glowing node dots, subtly forming the letter P. Electric lime (#C6F432) to mint (#5EEAD4) gradient line, on a pure near-black (#08090C) rounded-square background. Flat vector, geometric, crisp edges, perfectly centered with generous padding, no text, no tiny details, high contrast, modern esports tech aesthetic.

Suggested asset: `resources/icon.png` (1024 × 1024 master, then run `npm run icons`). Do not replace `resources/icon.svg` unless you also update the rasterizer.

## Insight banner artwork

> Wide cinematic tech illustration for a gaming network dashboard. A dark isometric digital globe made of fine wireframe grid, criss-crossed by glowing electric-lime and teal network route arcs connecting small luminous server nodes. Subtle depth of field, deep black background (#08090C), soft ambient glow, premium esports aesthetic, clean composition with negative space on the left, no text, no logos, no people. 16:9.

Suggested use: replace the `RouteOrbArt` SVG in `src/renderer/src/components/dashboard/InsightBanner.tsx` with the generated image at `src/renderer/src/assets/brand/route-art.png` if desired.
