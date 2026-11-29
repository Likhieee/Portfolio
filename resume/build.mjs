// Builds src/assets/resume.pdf from resume/resume.html using your installed Chrome.
//   npm run resume
// Set CHROME_PATH if Chrome lives somewhere else (Edge works too).
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(here, '..')
const out = path.join(root, 'src', 'assets', 'resume.pdf')

const candidates = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].filter(Boolean)

async function findBrowser() {
  const { access } = await import('node:fs/promises')
  for (const c of candidates) {
    try {
      await access(c)
      return c
    } catch {
      /* try next */
    }
  }
  throw new Error('No Chrome/Edge found — set CHROME_PATH to your browser executable.')
}

// Fonts are embedded as data URIs so the PDF looks identical everywhere. Static (non-variable)
// files on purpose: Chrome embeds them as standard TrueType, which applicant-tracking systems
// parse reliably (variable fonts get embedded as Type 3 glyphs).
const fonts = [
  ['Geist', '@fontsource/geist/files/geist-latin-400-normal.woff2', '400', 'normal'],
  ['Geist', '@fontsource/geist/files/geist-latin-500-normal.woff2', '500', 'normal'],
  ['Geist', '@fontsource/geist/files/geist-latin-600-normal.woff2', '600', 'normal'],
  ['Geist', '@fontsource/geist/files/geist-latin-700-normal.woff2', '700', 'normal'],
  ['Geist Mono', '@fontsource/geist-mono/files/geist-mono-latin-400-normal.woff2', '400', 'normal'],
  ['Geist Mono', '@fontsource/geist-mono/files/geist-mono-latin-500-normal.woff2', '500', 'normal'],
  ['Geist Mono', '@fontsource/geist-mono/files/geist-mono-latin-600-normal.woff2', '600', 'normal'],
  ['Instrument Serif', '@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2', '400', 'italic'],
  ['Instrument Serif', '@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2', '400', 'normal'],
]

const faces = (
  await Promise.all(
    fonts.map(async ([family, file, weight, style]) => {
      const data = (await readFile(path.join(root, 'node_modules', file))).toString('base64')
      return `@font-face{font-family:'${family}';src:url(data:font/woff2;base64,${data}) format('woff2');font-weight:${weight};font-style:${style};font-display:block}`
    }),
  )
).join('\n')

const html = (await readFile(path.join(here, 'resume.html'), 'utf8')).replace('/*FONTS*/', faces)

const browser = await chromium.launch({ executablePath: await findBrowser(), headless: true })
try {
  const page = await browser.newPage()
  await page.setContent(html, { waitUntil: 'load' })
  await page.evaluate(() => document.fonts.ready)
  const overflow = await page.evaluate(() => document.body.scrollHeight - document.body.clientHeight)
  if (overflow > 0) console.warn(`⚠ Content overflows the page by ${overflow}px — trim something to keep it to one page.`)
  await page.pdf({ path: out, format: 'A4', printBackground: true, preferCSSPageSize: true })
  console.log(`✓ Wrote ${path.relative(root, out)}`)
} finally {
  await browser.close()
}
