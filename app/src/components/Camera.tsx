import { useEffect, useRef, useState } from 'react'

type Props = { onRead: (text: string) => void; onError: (message: string) => void; onClose: () => void }

function explain(error: unknown) {
  const name = (error as DOMException).name
  if (name === 'NotAllowedError') return 'Izin kamera ditolak. Izinkan kamera di browser, atau ketik Card ID.'
  if (name === 'NotFoundError') return 'Kamera tidak ditemukan. Ketik Card ID sebagai gantinya.'
  if (name === 'NotReadableError') return 'Kamera sedang dipakai aplikasi lain. Tutup aplikasi itu, lalu coba lagi.'
  return 'Kamera belum bisa dibuka. Ketik Card ID sebagai gantinya.'
}

/** Reads QR codes from the camera until it is removed. Every read is reported, also codes from elsewhere. */
export default function Camera({ onClose, ...handlers }: Props) {
  const video = useRef<HTMLVideoElement>(null)
  const latest = useRef(handlers)
  const [mirrored, setMirrored] = useState(false)
  const [ready, setReady] = useState(false)
  useEffect(() => { latest.current = handlers })

  useEffect(() => {
    let stopped = false, stream: MediaStream | undefined, timer = 0
    async function start() {
      if (!navigator.mediaDevices) return latest.current.onError('Kamera hanya bisa dipakai lewat link HTTPS. Ketik Card ID sebagai gantinya.')
      try {
        const [{ default: jsQR }, media] = await Promise.all([
          import('jsqr'),
          navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } } }),
        ])
        stream = media
        if (stopped) return stop()
        // A laptop camera faces the user, who expects to see a mirror image.
        setMirrored(media.getVideoTracks()[0]!.getSettings().facingMode !== 'environment')
        const view = video.current!, canvas = document.createElement('canvas')
        const context = canvas.getContext('2d', { willReadFrequently: true })!
        view.srcObject = media
        await view.play()
        if (stopped) return
        setReady(true)
        const read = () => {
          const side = Math.min(view.videoWidth, view.videoHeight)
          if (side > 0) {
            // Only the visible square in the middle is read.
            canvas.width = canvas.height = Math.min(side, 720)
            context.drawImage(view, (view.videoWidth - side) / 2, (view.videoHeight - side) / 2, side, side, 0, 0, canvas.width, canvas.width)
            const code = jsQR(context.getImageData(0, 0, canvas.width, canvas.width).data, canvas.width, canvas.width)
            if (code?.data) latest.current.onRead(code.data)
          }
          if (!stopped) timer = window.setTimeout(read, 120)
        }
        read()
      } catch (error) {
        stop()
        if (!stopped) latest.current.onError(explain(error))
      }
    }
    const stop = () => stream?.getTracks().forEach(track => track.stop())
    void start()
    return () => { stopped = true; clearTimeout(timer); stop() }
  }, [])

  return (
    <div className="scan-camera">
      <video ref={video} className={mirrored ? 'mirrored' : undefined} muted playsInline aria-label="Tampilan kamera" />
      <p>{ready ? 'Arahkan QR pelanggan ke dalam kotak.' : 'Membuka kamera…'}</p>
      <button type="button" className="btn" onClick={onClose}>Tutup kamera</button>
    </div>
  )
}
