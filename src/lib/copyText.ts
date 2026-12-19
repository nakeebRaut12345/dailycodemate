import { showToast } from './toast'

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    showToast('Content copied')
    return true
  } catch {
    showToast('Copy failed', 'error')
    return false
  }
}
