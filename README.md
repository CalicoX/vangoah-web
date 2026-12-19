# Vangoah web

Independent bilingual product site. The MacBook is procedural Three.js geometry. The four illustrative screens use canvas artwork and the photos in CREDITS.md. No access to app data is required.

## Local development

Use Node 22.12+ and run `npm ci`, then `npm run dev`. Run `npm run build` and `npm run preview` to check the production site.

## Vercel

Import the repository root, select Vite, build with `npm run build` and publish `dist`. No variables are required for the prelaunch page. Set `VITE_CHECKOUT_URL` to the public HTTPS product page and redeploy when sales start.
