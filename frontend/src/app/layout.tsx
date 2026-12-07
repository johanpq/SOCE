import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'SOCE | Competições esportivas',
  description: 'Organize e acompanhe competições esportivas.',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  )
}