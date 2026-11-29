import type { ReactNode } from 'react'
import home from '../../assets/projects/orbit-home.png'
import inquiry from '../../assets/projects/orbit-inquiry.png'

function Chrome({ url, children, className = '' }: { url: string; children: ReactNode; className?: string }) {
  return (
    <div className={`overflow-hidden rounded-[8px] border border-line bg-white shadow-lift ${className}`}>
      <div className="flex items-center gap-1.5 border-b border-line bg-[#FBFBF9] px-3 py-2">
        <span className="h-2 w-2 rounded-full bg-[#E8E7E2]" />
        <span className="h-2 w-2 rounded-full bg-[#E8E7E2]" />
        <span className="h-2 w-2 rounded-full bg-[#E8E7E2]" />
        <span className="ml-3 truncate rounded-full bg-canvas-2 px-3 py-0.5 font-mono text-[9.5px] text-ink-2">{url}</span>
      </div>
      {children}
    </div>
  )
}

/** Real screenshots of the deployed product (captured from the live demo). */
export function OrbitVisual() {
  return (
    <div className="group relative h-full w-full overflow-hidden bg-[#EEF1FB]">
      <div className="absolute left-[5%] top-[7%] w-[78%] transition-transform duration-[1.2s] ease-[cubic-bezier(.16,1,.3,1)] group-hover:-translate-y-2 group-hover:-rotate-[0.6deg]">
        <Chrome url="orbit-inquiry-systems.vercel.app">
          <img src={home} alt="Orbit landing page: “Ask us about admissions, scholarships and concerts.”" loading="lazy" decoding="async" className="block w-full" />
        </Chrome>
      </div>
      <div className="absolute bottom-[-14%] right-[4%] w-[56%] transition-transform duration-[1.2s] ease-[cubic-bezier(.16,1,.3,1)] group-hover:-translate-y-5 group-hover:rotate-[0.8deg]">
        <Chrome url="…/inquiry">
          <img src={inquiry} alt="Orbit inquiry form with a live summary card" loading="lazy" decoding="async" className="block w-full" />
        </Chrome>
      </div>
    </div>
  )
}
