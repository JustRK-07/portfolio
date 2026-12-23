<p align="center">
  <a href="https://www.rushabhkalme.me">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="public/images/readme/home-dark.webp" />
      <img src="public/images/readme/home-light.webp" alt="The home page: I'm Rushabh. I build software that talks, reasons and sometimes drives." width="100%" />
    </picture>
  </a>
</p>

<h1 align="center">rushabhkalme.me</h1>

<p align="center">
  My portfolio: eleven projects, and a 3D rover you can drive.<br />
  <a href="https://www.rushabhkalme.me"><b>Visit the site</b></a> ·
  <a href="https://www.rushabhkalme.me/resume/"><b>Resume</b></a> ·
  <a href="https://github.com/JustRK-07"><b>More of my work</b></a>
</p>

<p align="center">
  <a href="https://github.com/JustRK-07/portfolio/actions/workflows/ci.yml"><img src="https://github.com/JustRK-07/portfolio/actions/workflows/ci.yml/badge.svg" alt="Build status" /></a>
</p>

## What's on it

- **A drivable 3D rover.** A model of the Bekaert AGV, drawn in code with three.js over real workshop footage. It follows a tape line until you take over with the arrow keys or on-screen buttons.
- **Eleven case studies.** Each covers the problem, approach, results and limits, with screenshots that open full screen.
- **Light and dark mode.** It follows your device, or the button in the menu.
- **Light to load.** Pages are static HTML. The 3D code loads only when you scroll near the rover, and the rover stays still if your device asks for less motion.

<p align="center">
  <img src="public/images/readme/case.webp" alt="The ADV case study page, with its summary and main screenshot" width="85%" />
</p>

## Run it

You need Node.js 20 or newer.

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # type check, then build
npm run preview  # serve the build
```

Every push to `main` is built and deployed by Vercel.

## Edit it

| To change | Edit |
|---|---|
| A project page | `src/content/projects/<nn>-<slug>.mdx` |
| A project's line on the home page | `src/data/projectShort.ts` |
| A project's title and description in search results | `src/data/projectSeo.ts` |
| Screenshot captions | `src/data/projectImageAlts.ts` |
| Work experience | `src/content/experience/` and the `work` list in `src/pages/index.astro` |
| Patents and awards | `src/content/patents/` and `src/content/achievements/` |
| The 3D rover | `src/scripts/agvModel.ts` |
| Colours and fonts | `src/styles/globals.css` |
| The resume | Replace `public/resume.pdf`, then remake its picture with the command in `src/pages/resume.astro` |
| The link preview image | `scripts/images/banner.html`, saved as `public/og-image.png` |

Project fields are defined in `src/content/config.ts`. After a real change to a project page, update its `updated` date, which also goes into the sitemap.

## Built with

[Astro](https://astro.build), [MDX](https://mdxjs.com), [Tailwind CSS](https://tailwindcss.com), [three.js](https://threejs.org) and [Vercel](https://vercel.com). Set in Fraunces, Inter and JetBrains Mono.

## License

[MIT](./LICENSE). You're welcome to reuse the code. Please replace my projects, resume and photos with your own.
