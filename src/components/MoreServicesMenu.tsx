import { useEffect, useRef, useState } from 'react'

const services = [
  {
    href: 'https://dailyusemate.com',
    mark: 'DM',
    title: 'Daily Use Mate',
    description: 'Calculators and everyday tools',
  },
  {
    href: 'https://profile.dailyusemate.com',
    mark: 'RB',
    title: 'Resume Builder',
    description: 'Create and share your resume',
  },
] as const

export function MoreServicesMenu() {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return

    function onPointerDown(event: PointerEvent) {
      if (event.target instanceof Node && rootRef.current?.contains(event.target)) {
        return
      }
      setOpen(false)
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setOpen(false)
      buttonRef.current?.focus()
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        className="promo-link inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-transparent bg-promo px-3.5 text-sm font-extrabold text-promo-ink shadow-[0_0_0_3px_rgb(244_193_77_/_0.32)] outline-none hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-promo"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls="more-services-menu"
        onClick={() => setOpen((current) => !current)}
      >
        More services
        <ChevronIcon open={open} />
      </button>
      {open ? (
        <div
          id="more-services-menu"
          role="menu"
          aria-label="More services"
          className="services-menu absolute right-0 z-30 mt-2 min-w-64 rounded-2xl border border-line p-1.5"
        >
          {services.map((service) => (
            <a
              key={service.href}
              role="menuitem"
              className="flex items-start gap-2.5 rounded-xl px-3 py-2.5 text-ink no-underline outline-none hover:bg-accent-soft focus-visible:bg-accent-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              href={service.href}
              target="_blank"
              rel="noreferrer"
              onClick={() => setOpen(false)}
            >
              <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-promo text-[11px] font-extrabold text-promo-ink">
                {service.mark}
              </span>
              <span>
                <span className="block text-sm font-semibold">{service.title}</span>
                <span className="mt-0.5 block text-[12px] text-muted">{service.description}</span>
              </span>
            </a>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`size-3.5 transition-transform ${open ? 'rotate-180' : ''}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      aria-hidden="true"
    >
      <path d="M6 9.5 12 15.5 18 9.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
