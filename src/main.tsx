import '@fontsource-variable/geist'
import '@fontsource-variable/geist-mono'
import '@fontsource/instrument-serif/400.css'
import '@fontsource/instrument-serif/400-italic.css'
import './index.css'

import { createRoot } from 'react-dom/client'
import App from './App'
import { initSmoothScroll } from './lib/smooth'

// The intro is staged on the hero — always begin at the top.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
window.scrollTo(0, 0)

// Lenis registers on GSAP's ticker *before* the swarm does, so scroll position is
// always updated before the agents read it — page-locked pointers never lag a frame.
initSmoothScroll()

createRoot(document.getElementById('root')!).render(<App />)
