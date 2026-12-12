# Math Tooter 💨

> Multiplication practice — the tooty way.

## Local development

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

## Deploy to Netlify

### Option A — Drag and drop (fastest)

1. Run `npm run build` locally
2. Drag the `dist/` folder to [app.netlify.com/drop](https://app.netlify.com/drop)
3. Done — you'll get a live URL instantly.

### Option B — GitHub + Netlify CI (recommended)

1. Push this project to a GitHub repo
2. Go to [app.netlify.com](https://app.netlify.com) → **Add new site** → **Import from Git**
3. Connect your GitHub repo
4. Netlify auto-detects the `netlify.toml` — build settings are already configured:
   - Build command: `npm run build`
   - Publish directory: `dist`
5. Click **Deploy site**

Every push to `main` will auto-deploy. Pull requests get deploy previews.

### Option C — Netlify CLI

```bash
npm install -g netlify-cli
netlify login
npm run build
netlify deploy --prod --dir=dist
```

## Project structure

```
math-tooter/
├── index.html          # Entry point with mobile viewport meta
├── netlify.toml        # Netlify build + redirect config
├── vite.config.js      # Vite config + PWA (app manifest, offline caching)
├── public/
│   ├── favicon.svg
│   ├── icons/          # Home-screen / app icons
│   └── img/MrToot.webp # Logo mascot
└── src/
    ├── main.jsx        # React root
    ├── index.css       # Global reset
    ├── App.jsx         # Main app + all components
    ├── App.module.css  # Mobile-first CSS modules
    ├── farts.js        # Plays a random fart sound
    └── farts/          # The sound files (MP3)
```

## Home screen and offline

Math Tooter is a PWA (progressive web app):

- **Install:** on iPhone/iPad, open the site in Safari → Share → **Add to Home
  Screen**. On Android, Chrome offers **Install app**. It opens full-screen
  with the Mr. Toot icon.
- **Offline:** after one visit with internet, a service worker keeps a copy of
  everything (page, images, sounds, font), so it works with no connection.
  New deploys are picked up automatically the next time it's opened online.

The logo font (Fredoka One) is bundled via `@fontsource/fredoka-one` rather
than loaded from Google Fonts, so it works offline too.

## Fart sounds

Each correct answer plays a random sound (via the Web Audio API) from `src/farts/` (never the same one
twice in a row). To add one, drop an MP3 in that folder and add an `import` for
it in `src/farts.js`.

Keep files small: mono, ~96 kbps MP3 is plenty. To convert a WAV:

```bash
ffmpeg -i mysound.wav -ac 1 -b:a 96k mysound.mp3
```
