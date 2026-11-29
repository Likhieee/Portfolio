import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { cx } from '../../lib/utils'

/**
 * An interactive re-creation of the routing table documented in the Subscription Recovery
 * Agent's README. Runs entirely in the browser — no API calls, no model calls.
 */
type Route = 'rules' | 'llm' | 'suppress' | 'suppress-once'

interface Code {
  code: string
  route: Route
  recoverable: boolean | null
  strategy: string
  why: string
}

const CODES: Code[] = [
  { code: 'INSUFFICIENT_FUNDS', route: 'rules', recoverable: true, strategy: 'Payment link, wait 72 h', why: 'Indian salaries typically credit on the 1st or 7th.' },
  { code: 'BANK_DOWNTIME', route: 'rules', recoverable: true, strategy: 'Silent retry, ≥ 48 h spacing', why: 'Razorpay already auto-retries card charges in pending — no duplicate action needed.' },
  { code: 'CARD_EXPIRED', route: 'rules', recoverable: true, strategy: 'Update-payment-method link', why: 'The card on file needs replacing.' },
  { code: 'UPI_APP_TIMEOUT', route: 'rules', recoverable: true, strategy: 'UPI QR code fallback', why: 'Lower friction than a link — it stays in the same UPI flow.' },
  { code: 'LIMIT_EXCEEDED', route: 'rules', recoverable: true, strategy: 'Payment link, ≥ 48 h spacing', why: 'The daily limit resets on the next calendar day.' },
  { code: 'AUTHENTICATION_REQUIRED', route: 'rules', recoverable: true, strategy: 'Invoice (manual AFA)', why: 'RBI e-mandate AFA above ₹15,000 can’t be auto-charged around.' },
  { code: 'CARD_PERMANENTLY_BLOCKED', route: 'rules', recoverable: false, strategy: 'Escalate to a human', why: 'A bank-side block — no automated path exists.' },
  { code: 'MANDATE_REVOKED', route: 'suppress-once', recoverable: false, strategy: 'One final offer, then permanent suppression', why: 'The customer deliberately opted out — compliance caps this at exactly one attempt, enforced in code.' },
  { code: 'ACCOUNT_CLOSED', route: 'suppress', recoverable: false, strategy: 'Suppress — zero contact', why: 'No valid instrument; outreach would be pointless and poor UX.' },
  { code: 'DISPUTE_RAISED', route: 'suppress', recoverable: false, strategy: 'Suppress — zero contact', why: 'Outreach during an active chargeback dispute is a compliance risk.' },
  { code: 'card_declined', route: 'llm', recoverable: null, strategy: 'Gemini classifies — or escalates conservatively if the model is unavailable', why: 'Generic reasons are deliberately left unmapped and sent to the LLM with the real error description.' },
  { code: 'payment_risk_check_failed', route: 'llm', recoverable: null, strategy: 'Gemini classifies — or escalates conservatively if the model is unavailable', why: 'Ambiguous by nature; guessing would be worse than escalating.' },
]

type Step = 'webhook' | 'suppression' | 'known' | 'engine' | 'strategy' | 'outcome'

function pathFor(c: Code): Step[] {
  if (c.route === 'suppress') return ['webhook', 'suppression', 'outcome']
  if (c.route === 'suppress-once') return ['webhook', 'suppression', 'strategy', 'outcome']
  return ['webhook', 'suppression', 'known', 'engine', 'strategy', 'outcome']
}

function NodeBox({ label, sub, on, tone = '#151515', dim }: { label: string; sub: string; on: boolean; tone?: string; dim?: boolean }) {
  return (
    <div
      className={cx('relative rounded-[8px] border bg-white px-3.5 py-3 transition-all duration-500', dim ? 'opacity-35' : 'opacity-100')}
      style={{ borderColor: on ? tone : '#E8E7E2', boxShadow: on ? `0 0 0 3px ${tone}22` : undefined }}
    >
      <div className="flex items-center gap-2">
        <span className="h-1.5 w-1.5 rounded-full transition-colors duration-500" style={{ background: on ? tone : '#D9D8D2' }} />
        <span className="text-[13px] font-medium tracking-[-0.01em]">{label}</span>
      </div>
      <div className="mt-1 font-mono text-[10px] text-ink-2">{sub}</div>
    </div>
  )
}

export function RecoveryRouter() {
  const [sel, setSel] = useState<Code>(CODES[0])
  const [step, setStep] = useState(0)
  const path = pathFor(sel)

  useEffect(() => {
    setStep(0)
    const id = window.setInterval(() => setStep((s) => (s < path.length ? s + 1 : s)), 380)
    return () => window.clearInterval(id)
  }, [sel, path.length])

  const lit = new Set(path.slice(0, step))
  const isOn = (s: Step) => lit.has(s)
  const engineTone = sel.route === 'llm' ? '#8758FF' : '#13B89A'
  const outcomeTone = sel.recoverable === true ? '#13B89A' : sel.route.startsWith('suppress') ? '#FF5A70' : '#FF963B'

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="lg:col-span-4">
        <p className="eyebrow !text-ink">1 · Pick a payment failure</p>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {CODES.map((c) => (
            <button
              key={c.code}
              type="button"
              onClick={() => setSel(c)}
              aria-pressed={sel.code === c.code}
              className={cx(
                'rounded-full border px-2.5 py-1 font-mono text-[10.5px] transition-colors',
                sel.code === c.code ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink hover:border-ink/30',
              )}
            >
              {c.code}
            </button>
          ))}
        </div>
        <p className="mt-6 text-[13px] leading-[1.6] text-ink-2">
          Lower-case codes are Razorpay’s generic reasons — the ones the agent hands to an LLM instead of forcing a guess.
        </p>
      </div>

      <div className="lg:col-span-8">
        <p className="eyebrow !text-ink">2 · Watch it route</p>
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-5">
          <NodeBox label="Webhook" sub="HMAC verified" on={isOn('webhook')} />
          <NodeBox label="Suppression" sub="revoked · closed · disputed" on={isOn('suppression')} tone={sel.route.startsWith('suppress') ? '#FF5A70' : '#151515'} />
          <NodeBox label="Known code?" sub={sel.route === 'llm' ? 'no — ambiguous' : 'yes'} on={isOn('known')} dim={sel.route.startsWith('suppress')} />
          <div className="space-y-2">
            <NodeBox label="Rule engine" sub="deterministic" on={isOn('engine') && sel.route === 'rules'} tone="#13B89A" dim={sel.route !== 'rules'} />
            <NodeBox label="Gemini" sub="ambiguous only" on={isOn('engine') && sel.route === 'llm'} tone="#8758FF" dim={sel.route !== 'llm'} />
          </div>
          <NodeBox label="Strategy" sub="stopping rules" on={isOn('strategy')} tone={engineTone} dim={sel.route === 'suppress'} />
        </div>

        <AnimatePresence mode="wait">
          {step >= path.length ? (
            <motion.div
              key={sel.code}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="mt-5 rounded-[10px] border bg-white p-5"
              style={{ borderColor: outcomeTone }}
            >
              <div className="flex flex-wrap items-center gap-3">
                <span className="rounded-full px-2.5 py-1 font-mono text-[10px] text-white" style={{ background: outcomeTone }}>
                  {sel.recoverable === true ? 'Recoverable' : sel.recoverable === false ? 'Not recoverable' : 'Classified by LLM'}
                </span>
                <span className="text-[16px] font-medium tracking-[-0.01em]">{sel.strategy}</span>
              </div>
              <p className="mt-2.5 text-[14px] leading-[1.6] text-ink-soft">{sel.why}</p>
            </motion.div>
          ) : (
            <motion.div key="wait" className="mt-5 rounded-[10px] border border-dashed border-line p-5 font-mono text-[11px] text-ink-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              routing {sel.code}…
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 font-mono text-[10.5px] text-ink-2">
          <span>max 3 attempts</span>
          <span>≥ 48 h between attempts</span>
          <span>₹10k+ → human</span>
          <span>links expire in 48 h</span>
          <span>kill switch</span>
        </div>
      </div>
    </div>
  )
}
