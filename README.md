# asadehsan.com

A one-page static site: `index.html`, `styles.css`, `main.js` (scrolling and buttons), `light.js` (the moving light) and `assets/`. There is no build step.

## Replace the portrait

1. Cut the person out of the background and make the picture black and white.
2. Save it as a transparent WebP, about **1190 x 1087 px**, with the shoulders touching the bottom edge.
3. Remove its metadata and save it over `assets/img/portrait.webp`.

If the new picture sits too large, too small or off centre, change `--me-size` and `--me-x` at the top of `styles.css`. The link preview, `assets/img/link-preview.jpg`, is a separate 1200 x 630 picture and needs a new screenshot of the hero.

## Preview

`python -m http.server 4173`, then open http://localhost:4173/

## Fonts

Mona Sans, under the SIL Open Font License. The licence is in `assets/fonts/`.

## Recordings

`assets/reel/` holds one silent clip per app for wide screens (`bot.mp4`) and one for phones (`bot-m.mp4`), each with a still (`.webp`). To replace a clip, keep the same name and size.

## Scripts

GSAP and ScrollTrigger, in `assets/js/`, under the GSAP standard licence (https://gsap.com/standard-license).
