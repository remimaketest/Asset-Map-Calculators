import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'WTM Calculators',
  description: 'Estate Planning & Financial Calculators — WORK•THAT•MATTERS',
  icons: {
    icon: 'https://workthatmatters.co.za/wp-content/uploads/2019/04/cropped-Work-That-Matters-favicon-website-32x32.png',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
