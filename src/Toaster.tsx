import { useEffect, useState } from 'react'
import { subscribeToast, type ToastMessage } from './lib/toast'

export function Toaster() {
  const [toast, setToast] = useState<ToastMessage | null>(null)

  useEffect(() => subscribeToast(setToast), [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 2200)
    return () => window.clearTimeout(timer)
  }, [toast])

  if (!toast) return null

  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4">
      <p
        className={`toast-in pointer-events-auto rounded-lg px-4 py-2.5 text-sm font-medium shadow-lg ${
          toast.tone === 'error' ? 'bg-danger text-panel' : 'bg-ok text-accent-fg'
        }`}
        role="status"
        aria-live="polite"
      >
        {toast.message}
      </p>
    </div>
  )
}
