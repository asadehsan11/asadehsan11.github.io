# asadehsan.com

A one-page static site: `index.html`, `styles.css`, `script.js` and `assets/`. There is no build step.

## Replace the portrait

1. Cut the person out of the background and make the picture black and white.
2. Save it as a transparent WebP, **860 x 1072 px**, with the shoulders touching the bottom edge.
3. Remove its metadata and save it over `assets/img/portrait.webp`.

Nothing in the code needs to change if the size stays the same.

## Preview

`python -m http.server 4173`, then open http://localhost:4173/

## Fonts

Mona Sans, under the SIL Open Font License. The licence is in `assets/fonts/`.

## Recordings

`assets/reel/` holds one silent clip per app for wide screens (`bot.mp4`) and one for phones (`bot-m.mp4`), each with a still (`.webp`). To replace a clip, keep the same name and size.
