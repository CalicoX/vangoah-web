# Vangoah web

Bilingual product site for Vangoah on Apple silicon, macOS 13 or later. It runs independently of the Mac app. The site never opens a visitor’s library.

## Tour

- The landing scene uses a [rigged MacBook Pro](public/model-credits.txt). A soft spotlight and reflection fade in before the lid opens. Projected lid and base corners determine the framing. Scroll turns the device once, then transitions to the app recording.
- The native tour in `demo.js` uses `public/vangoah.mp4` at 60 fps. Timestamps, pointer positions and exposure scrubbing refer to the 1240 × 775 pt source window. Recapture and retime the hotspots together.
- The feature cards and editor comparison use real app captures. The extension sheet was captured with the original extension code and an isolated demonstration library. The save action is a walkthrough and does not write to disk.
- The second recording in `public/story/browse.mp4` uses frequent keyframes for reverse and forward scrubbing. Its resting frames and fallback images correspond to the stops in `reel.js`.
- The English copy is the page default. The language switch uses Chinese copy from the page and the interactive modules. Reduced motion disables automatic playback and pinned sequences. All sample media is documented in [CREDITS.md](CREDITS.md).

## Local development

Use Node 22.12+ and run `npm ci`, then `npm run dev`. Run `npm run build` and `npm run preview` to check the production site.

## Vercel

Import the repository root, select Vite, build with `npm run build` and publish `dist`. No variables are required for the prelaunch page. Set `VITE_CHECKOUT_URL` to the public HTTPS product page and redeploy when sales start.
