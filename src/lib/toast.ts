export type ToastTone = 'ok' | 'error'

export type ToastMessage = {
  id: number
  message: string
  tone: ToastTone
}

type Listener = (toast: ToastMessage) => void

let listener: Listener | null = null
let nextId = 1

export function showToast(message: string, tone: ToastTone = 'ok') {
  listener?.({ id: nextId, message, tone })
  nextId += 1
}

export function subscribeToast(next: Listener) {
  listener = next
  return () => {
    if (listener === next) listener = null
  }
}
