import { useEffect, useState } from 'react'
import {
  cancelPendingDownload,
  confirmPendingDownload,
  subscribeDownloadPrompt,
  type DownloadPrompt,
} from '../lib/download'
import { TipDownloadModal } from './TipDownloadModal'

export function TipDownloadHost() {
  const [prompt, setPrompt] = useState<DownloadPrompt | null>(null)

  useEffect(() => subscribeDownloadPrompt(setPrompt), [])

  if (!prompt) return null

  return (
    <TipDownloadModal
      downloadLabel={prompt.label}
      downloading={false}
      onClose={cancelPendingDownload}
      onDownload={confirmPendingDownload}
    />
  )
}
