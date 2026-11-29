import { aboutPortraitUrl, portraitUrl, profile } from '../../content/profile'
import { PointerGlyph } from './Icons'

/**
 * The owner's photograph (src/assets/portrait.* and portrait-about.*). The studio-white
 * background is multiplied into the warm paper tone so the photo sits *in* the page
 * rather than on top of it — the person themselves is untouched.
 * Falls back to a typographic identity card when no photo is present.
 */
export function Portrait({ variant, imgClassName = '' }: { variant: 'hero' | 'about'; imgClassName?: string }) {
  const src = variant === 'hero' ? portraitUrl : aboutPortraitUrl
  if (src) {
    return (
      <div className="h-full w-full bg-[#EFEEE9]">
        <img
          src={src}
          alt={`Portrait of ${profile.name}`}
          className={`h-full w-full object-cover mix-blend-multiply ${imgClassName}`}
          style={{ objectPosition: variant === 'hero' ? '44% 18%' : '45% 16%' }}
          loading={variant === 'hero' ? 'eager' : 'lazy'}
          decoding="async"
          draggable={false}
        />
      </div>
    )
  }
  return <IdentityCard variant={variant} className={imgClassName} />
}

function IdentityCard({ variant, className }: { variant: 'hero' | 'about'; className: string }) {
  const hero = variant === 'hero'
  return (
    <div className={`relative h-full w-full overflow-hidden bg-[#ECEBE6] ${className}`} role="img" aria-label={`${profile.name} — identity card`}>
      <div className="paper-grid absolute inset-0 opacity-70" />
      <div
        className="absolute inset-x-0 bottom-[-0.18em] select-none text-center font-serif italic leading-none tracking-[-0.06em] text-ink"
        style={{ fontSize: hero ? 'clamp(9rem, 19vw, 22rem)' : 'clamp(8rem, 16vw, 18rem)' }}
      >
        {profile.monogram}
      </div>
      <div className="absolute left-5 right-5 top-5 flex items-start justify-between">
        <div>
          <div className="eyebrow !text-ink">Identity / 001</div>
          <div className="mt-2 font-mono text-[11px] leading-[1.6] text-ink-2">
            {profile.name}
            <br />
            B.Tech CSE — PES University
          </div>
        </div>
        <PointerGlyph color="#3478F6" size={16} />
      </div>
      <div className="absolute bottom-5 left-5 font-mono text-[10px] tracking-[0.14em] text-ink-2 uppercase">
        {hero ? 'Full-stack · Applied AI' : 'React · Node.js · Python'}
      </div>
    </div>
  )
}
