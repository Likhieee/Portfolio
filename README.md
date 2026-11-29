# Portfolio — Likhith Kumar M

My personal portfolio site. It shows my projects, experience and skills, with a few animated sections and a 3D scene.

**Live site:** [https://YOUR-SITE.vercel.app](https://portfolio-mv1n.vercel.app/)

## Built with

React 19, TypeScript, Vite, Tailwind CSS, Framer Motion, GSAP, Three.js (react-three-fiber)

## Run it locally

You need Node.js 18 or newer.

```bash
git clone https://github.com/Likhieee/portfolio.git
cd portfolio
npm install
npm run dev
```

Then open the link it prints, usually http://localhost:5173.

## Other commands

| Command | What it does |
| --- | --- |
| `npm run build` | Type-checks and builds the site into `dist/` |
| `npm run preview` | Serves the built site locally |
| `npm run typecheck` | Runs the TypeScript check only |
| `npm run resume` | Rebuilds the resume PDF (needs a Playwright browser installed) |

## Project structure

```
src/
  components/   page sections and UI pieces
  content/      text and project data
  hooks/        custom React hooks
  swarm/        3D scene
public/         favicon and social preview image
resume/         resume build script
```

## Deploying

The site is hosted on Vercel. Every push to `main` deploys automatically.

- Build command: `npm run build`
- Output directory: `dist`

## Contact

Likhith Kumar M · likhieee156@gmail.com · [LinkedIn](https://linkedin.com/in/likhith-kumar-m-64095a27a) · [GitHub](https://github.com/Likhieee)
