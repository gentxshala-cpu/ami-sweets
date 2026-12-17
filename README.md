# Ami Sweets, website proposal

A design proposal for Ami Sweets in Prishtina, not the official site. Turn the number, the cake cuts itself into that many slices, then pull the ticket to order.

Live: https://gentxshala-cpu.github.io/ami-sweets/

## Run and change it

Needs Node 18 or newer.

```bash
npm install
npm run build     # writes index.html (one file with everything inside)
npm run check     # type check
```

Open `index.html` in a browser to see the result. Push to `main` and GitHub Pages updates the live link in about a minute.

## Where things are

| What | File |
|---|---|
| Words, cakes, prices, phone number | `src/main.tsx` (the `cakes` list at the top) |
| Colours, fonts, layout, phone layout | `src/page.html` (the `<style>` block; colours are at `:root`) |
| The 3D cake: layers, walnuts, coconut, crumbs, stand | `src/cake.ts` |
| Spin and tap stage, number dial, tear-off ticket | `parts/` (reusable React parts) |
| Logo, cake photo, fonts | `assets/` (`photo.jpg` is the carrot cake picture) |
| Puts everything into one file | `build.mjs` |

Prices come from Ami's Instagram posts (Monaco 18€, Rafaello 20€). The carrot cake has no price, so the page says "pyet n'telefon". Confirm with Ami before going live.

## Credits

Logo and photo: Ami Sweets. Fonts: Poppins (SIL Open Font License), P052 and Z003 (URW, AGPL with font exception), subset to Latin.
Built with React, three.js and esbuild.
