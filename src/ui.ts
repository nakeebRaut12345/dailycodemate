const focus =
  'outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

const buttonBase = `inline-flex h-11 cursor-pointer items-center justify-center rounded-full border px-3.5 text-sm shadow-sm disabled:cursor-not-allowed disabled:opacity-50 sm:h-9 ${focus}`

export const buttonClass = `${buttonBase} glass-chip border-line text-ink hover:border-accent/45 hover:bg-accent-soft`

export const primaryButtonClass = `${buttonBase} border-accent bg-accent text-accent-fg hover:brightness-105`

export const toolbarClass = 'mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:gap-x-4'

export const actionsClass = 'grid grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:justify-end md:ml-auto'

export const fieldClass = 'flex w-full min-w-0 flex-col gap-1.5 text-[13px] text-muted sm:w-56'

export const narrowFieldClass = 'flex w-full min-w-0 flex-col gap-1.5 text-[13px] text-muted sm:w-24'

export const inputClass = `h-11 w-full min-w-0 rounded-xl border border-line bg-panel px-3 text-sm text-ink sm:h-9 ${focus}`

export const checkClass = 'flex min-h-11 cursor-pointer items-center gap-2 text-sm text-ink sm:min-h-9'

export const bannerErrorClass = 'mb-3.5 rounded-xl border border-line bg-danger-soft px-3 py-2.5 text-sm text-danger'

export const bannerOkClass = 'mb-3.5 rounded-xl border border-line bg-ok-soft px-3 py-2.5 text-sm text-ok'
