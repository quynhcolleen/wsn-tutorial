# Sổ tay mạng cảm biến

A Vietnamese, browser-only guide to the WSN routing project. Seven illustrated lessons let learners move a garden thermometer, place a relay, choose packet routes, inspect simulated time, and trace the Python radio calculation. Each quiz waits for an explicit submission, explains the answer, and leaves the learner in control of the next step.

## Run locally

Use Node.js 22.12 or a newer LTS release.

```sh
npm ci
npm run dev
```

Run `npm run check` for Svelte and TypeScript diagnostics, `npm test` for the model and interaction regression checks, and `npm run build` to produce the static site in `dist/`. `npm run preview` serves the production build locally.

The guide links to individual lessons by URL fragment. The radio calculation is based on the Python project’s `src/radio.py`. The browser routing and timing exercises are illustrative examples. The build includes the original `huong-dan-wsn.html` as a reading fallback.

The frontend uses Svelte 5, Tailwind CSS 4, and locally styled shadcn-svelte components. Each packet hop takes 800 ms on screen. Replaying a transmission keeps recorded readings and battery levels intact. Reduced motion provides a static account of the same route. [shadcn-svelte Card](https://www.shadcn-svelte.com/docs/components/card)
