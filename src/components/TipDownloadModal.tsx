import { useEffect, useId, useRef, useState } from 'react'
import { paymentTip } from '../config/paymentTip'

type TipDownloadModalProps = {
  downloadLabel: string
  downloading: boolean
  onClose: () => void
  onDownload: () => void
}

export function TipDownloadModal({
  downloadLabel,
  downloading,
  onClose,
  onDownload,
}: TipDownloadModalProps) {
  const titleId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const downloadButtonRef = useRef<HTMLButtonElement>(null)
  const [qrFailed, setQrFailed] = useState(false)
  const showQr = Boolean(paymentTip.qrSrc) && !qrFailed

  useEffect(() => {
    dialogRef.current?.scrollTo({ top: 0 })
    downloadButtonRef.current?.focus({ preventScroll: true })
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !downloading) onClose()
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [downloading, onClose])

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#1f2430]/35 p-4"
      onClick={() => {
        if (!downloading) onClose()
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="max-h-[calc(100vh-2rem)] w-full max-w-[420px] overflow-y-auto rounded-[28px] border border-[#e5e7eb] bg-white px-6 py-5 text-[#1f2430] shadow-[0_16px_40px_rgb(31_36_48_/_0.16)]"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="m-0 inline-flex rounded-full bg-[#f3e0b8] px-2.5 py-1 text-[11px] font-semibold tracking-[0.16em] text-[#7a4e12] uppercase">
          Optional tip
        </p>
        <div className="mt-3 rounded-2xl border-2 border-[#8fbf62] bg-[#eef8e4] px-3.5 py-3 text-center shadow-[0_8px_18px_rgb(47_107_31_/_0.12)]">
          <p className="m-0 text-[15px] font-bold leading-snug text-[#245c18]">
            We don't save any of your personal data.
          </p>
          <p className="mt-1 mb-0 text-sm leading-relaxed text-[#3d5c32]">
            Download is free, and you can support us yourself with any amount you choose.
          </p>
          <p className="mt-2 mb-0 text-[15px] font-bold leading-snug text-[#245c18]">
            Half of every tip goes to charity.
          </p>
        </div>
        <h2
          id={titleId}
          className="mt-3 mb-3 rounded-xl bg-gradient-to-r from-[#8a4b08] via-[#c47a12] to-[#8a4b08] px-4 py-3 text-center text-[20px] leading-none font-bold tracking-[0.04em] text-white shadow-[0_10px_24px_rgb(138_75_8_/_0.28)]"
        >
          Best Wishes !!!
        </h2>

        {showQr ? (
          <div className="mb-3 flex flex-col items-center gap-2">
            <img
              src={paymentTip.qrSrc}
              alt="Payment QR code"
              className="h-[min(190px,62vw)] w-[min(190px,62vw)] rounded-2xl border-2 border-[#f0d7a4] bg-white object-contain p-2 shadow-[0_10px_24px_rgb(138_75_8_/_0.12)]"
              onError={() => setQrFailed(true)}
            />
            {paymentTip.payeeName ? (
              <p className="m-0 text-sm font-medium">{paymentTip.payeeName}</p>
            ) : null}
            {paymentTip.upiId ? <p className="m-0 text-sm text-[#4b5563]">{paymentTip.upiId}</p> : null}
          </div>
        ) : (
          <p className="mt-0 mb-4 rounded-2xl bg-white/50 px-3 py-3 text-sm text-[#4b5563]">
            The payment QR is not added yet. You can still download the file.
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2.5">
          <button
            type="button"
            className="cursor-pointer rounded-full border border-[#d1d5db] bg-[#f3f4f6] px-3.5 py-2.5 text-[#1f2430] disabled:cursor-wait disabled:opacity-70"
            onClick={onClose}
            disabled={downloading}
          >
            Cancel
          </button>
          <button
            ref={downloadButtonRef}
            type="button"
            className="cursor-pointer rounded-full bg-[#0f766e] px-3.5 py-2.5 font-semibold text-white disabled:cursor-wait disabled:opacity-70"
            onClick={onDownload}
            disabled={downloading}
          >
            {downloading ? 'Preparing download...' : downloadLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
