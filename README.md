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

## Website measurement

The [production site](https://vangoah-web.vercel.app/) uses the Vangoah GA4 property (`571121200`) and Vangoah Web stream (`G-E0BQ0YN4BT`). Local and preview hosts skip the tag. The footer lets visitors change their choice. The tag loads only after opt-in, respects Global Privacy Control and Do Not Track, and disables advertising features.

The web stream counts a page load once. History changes, automatic outbound clicks, site search and form tracking are off. The page sends the following custom events with `interaction_target` and `site_language` parameters.

| Event | Meaning |
| --- | --- |
| `demo_open` | Jump to the demo from the header or hero |
| `demo_chapter` | Choose layout, shuffle, preview, edit or Cover Flow |
| `feature_open` | Open a feature screenshot or detail view |
| `language_change` | Switch the site language |
| `release_click` | Jump to the release section before launch |
| `store_click` | Follow an external shop link. Revenue and completed purchases are measured separately by the store. |

Keep the Search Console verification meta tag in the static homepage. If the production hostname changes, update the analytics origin check, canonical URL, `public/robots.txt`, `public/sitemap.xml` and the Google properties together. For a smoke test, accept cookies on the live site and check Realtime for one page view. Check that declining prevents the Google tag from loading on the next visit.
