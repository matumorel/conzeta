import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Elevador de tijera · A00 rev. 2',
  description:
    'Explorá el elevador de tijera en 3D, girá el conjunto y observá el movimiento de los apoyos, los brazos y la transmisión.',
}

export default function ElevadorPage() {
  return (
    <main className="fixed inset-0 z-50 h-dvh w-full overflow-hidden bg-white">
      <iframe
        src="/elevador/index.html"
        title="Elevador de tijera en 3D"
        className="h-full w-full border-0"
        allow="fullscreen"
      />
    </main>
  )
}
