# Vangoah web

Independent bilingual product site. The interactive Three.js scene uses a rigged MacBook Pro model. See [model attribution](public/model-credits.txt). The four real app windows were captured with a fresh, isolated library of the sample photos in CREDITS.md. The menu bar is drawn separately. No access to app data is required.

## Local development

Use Node 22.12+ and run `npm ci`, then `npm run dev`. Run `npm run build` and `npm run preview` to check the production site.

## Vercel

Import the repository root, select Vite, build with `npm run build` and publish `dist`. No variables are required for the prelaunch page. Set `VITE_CHECKOUT_URL` to the public HTTPS product page and redeploy when sales start.
