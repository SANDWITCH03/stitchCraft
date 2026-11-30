# StitchCraft

Learn to sew from scratch with interactive 3D lessons, and turn a photo of a garment into a step-by-step stitching guide (paper pattern or 3D video guide).

This is the first version of the website. The 3D lesson player is real (it runs in the browser with three.js). The "AI" parts are simulated for now: typing a description or uploading a photo picks one of six starter lessons.

## Tech stack (all free)

- **Next.js** (React) for the website
- **three.js** for the 3D lesson player
- **Vercel Hobby plan** for free hosting

## Deploy it for free on Vercel

1. Go to [vercel.com/signup](https://vercel.com/signup) and choose **Continue with GitHub**. Pick the free **Hobby** plan.
2. On your Vercel dashboard, click **Add New… → Project**.
3. Find the **stitchCraft** repository in the list and click **Import**. If it isn't listed, click **Adjust GitHub App Permissions** and give Vercel access to it.
4. Leave every setting as it is (Vercel detects Next.js by itself) and click **Deploy**.
5. After about a minute you get a free link like `stitchcraft-xxxx.vercel.app`. That's your live site.

From then on, every change merged into the `main` branch on GitHub updates the live site automatically.

## Run it on your own computer (optional)

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Where things are

| Path | What it is |
| --- | --- |
| `app/page.jsx` | The page content: every section and its text |
| `app/globals.css` | Colours (maroon theme), fonts (Arial Narrow) and layout |
| `components/Studio.jsx` | The top section: lesson generator and 3D player controls |
| `components/PhotoToGuide.jsx` | Photo-to-pattern section |
| `lib/lessonEngine.js` | The three.js 3D scene and animation |
| `lib/lesson.js` | Lesson steps, timings and captions |
| `lib/projects.js` | Starter projects (fabric, colours, names) |
| `public/*.html` | Log in, sign up, account, forgot password, about, contact and terms pages (plain HTML) |
| `public/assets/` | Shared styles and the sign-in script for those pages |

To change the colours, edit the variables at the top of `app/globals.css`.

## Next steps

- Connect a real AI model that turns a description or photo into a lesson plan (pieces, steps, seam allowances), which the 3D engine then plays.
- Draft real paper patterns from measurements (for example with the open-source FreeSewing library).
- Real accounts and saved progress. Sign-up and log-in work today, but accounts are stored only in the visitor's own browser, so they are a stand-in until a free backend such as Supabase or Firebase is added.

## Photo to PDF sewing guide

The hero card has three ways in, all ending in **Generate PDF**: *Describe it* (free text, matched to a template by keywords), *Upload photos* (front and back required, left and right optional) and *Pick a project*. The PDF is made in the browser with jsPDF; nothing is uploaded. Downloading needs a login: logged-out visitors are sent to log in or sign up, the PDF waits in IndexedDB, and they come back to `/?pdf=ready#studio` to download it (`lib/authClient.js`).

- `lib/guide/sizes.js`: standard size chart (XS to XXL, cm and inches).
- `lib/guide/templates/projects.js`: tote, cushion, skirt, shorts, apron and scrunchie templates.
- `lib/guide/templates/blouse.js`: the sweetheart lace-up blouse template. `draft(m)` turns measurements into pattern pieces, cords and notions; `steps(d)` is the sewing order.
- `lib/guide/templates/gown.js`: the floor-length A-line gown with a pleated wrap bodice, cap sleeves, V back with zip, pleated skirt, belt and bows. Same exports as the blouse. Its reference photos are `public/samples/gown-*.jpg`.
- `lib/guide/layout.js`: places pieces on folded fabric and works out how much to buy.
- `lib/guide/buildPdf.js`: draws the PDF (cover, measurements, fabric, drafting pages, cutting layout, cut pieces, joining map, steps, glossary).
- `lib/guide/photo.js`: in-browser photo helpers. Recognition compares a 64-bit difference hash (dHash) of the front and back photos with the template's reference photos; anything that does not match gets the closest template, and the PDF says so.
- Fonts: Archivo Narrow (SIL OFL, `public/fonts/OFL.txt`), the free match for Arial Narrow.

Rebuild the sample PDF: `node scripts/make-sample-pdf.mjs M public/samples/sample-guide-M.pdf` (blouse), or `node scripts/make-sample-pdf.mjs M public/samples/sample-gown-guide-M.pdf gown` (gown).

To add a garment style, add a template next to `blouse.js` with the same `meta`, `draft` and `steps` exports and register it in `lib/guide/index.js`.
