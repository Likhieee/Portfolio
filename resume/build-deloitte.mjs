// Builds resume/Likhith_Kumar_M_Resume.pdf (campus-placement version) from resume/deloitte.html.
//   node resume/build-deloitte.mjs
// Also writes resume/deloitte-preview.png so the layout can be checked at a glance.
import { readFile, access } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(here, '..')
const out = path.join(here, 'Likhith_Kumar_M_Resume.pdf')
const preview = path.join(here, 'deloitte-preview.png')

const candidates = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].filter(Boolean)

async function findBrowser() {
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

// Static Geist files so the PDF embeds standard TrueType text that ATS parsers can read.
const fonts = [
  ['Geist', '@fontsource/geist/files/geist-latin-400-normal.woff2', '400'],
  ['Geist', '@fontsource/geist/files/geist-latin-500-normal.woff2', '500'],
  ['Geist', '@fontsource/geist/files/geist-latin-600-normal.woff2', '600'],
  ['Geist', '@fontsource/geist/files/geist-latin-700-normal.woff2', '700'],
]

const faces = (
  await Promise.all(
    fonts.map(async ([family, file, weight]) => {
      const data = (await readFile(path.join(root, 'node_modules', file))).toString('base64')
      return `@font-face{font-family:'${family}';src:url(data:font/woff2;base64,${data}) format('woff2');font-weight:${weight};font-style:normal;font-display:block}`
    }),
  )
).join('\n')

const html = (await readFile(path.join(here, 'deloitte.html'), 'utf8')).replace('/*FONTS*/', faces)

const browser = await chromium.launch({ executablePath: await findBrowser(), headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 })
  await page.setContent(html, { waitUntil: 'load' })
  await page.evaluate(() => document.fonts.ready)
  const { overflow, spare } = await page.evaluate(() => {
    const last = document.body.lastElementChild.getBoundingClientRect().bottom
    const pad = parseFloat(getComputedStyle(document.body).paddingBottom)
    return { overflow: document.body.scrollHeight - document.body.clientHeight, spare: Math.round(document.body.clientHeight - pad - last) }
  })
  if (overflow > 0) console.warn(`⚠ Content overflows the page by ${overflow}px — trim something to keep it to one page.`)
  else console.log(`Fits on one page (${spare}px spare at the bottom).`)
  await page.screenshot({ path: preview, fullPage: false })
  await page.pdf({ path: out, format: 'A4', printBackground: true, preferCSSPageSize: true })
  console.log(`✓ Wrote ${path.relative(root, out)}`)
} finally {
  await browser.close()
}
