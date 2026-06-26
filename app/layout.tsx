import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Founder Radar',
  description: 'AI GTM Intelligence Platform',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased bg-[#F9F9F8] font-sans">
        {children}
      </body>
    </html>
  )
}
