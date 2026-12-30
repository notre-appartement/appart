import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { AuthProvider } from '@/contexts/AuthContext'
import { ProjectProvider } from '@/contexts/ProjectContext'
import { ThemeProvider } from '@/contexts/ThemeContext'
import AuthGuard from '@/components/AuthGuard'
import ConditionalLayout from '@/components/ConditionalLayout'
import ToastProvider from '@/components/ToastProvider'
import { SITE_DESCRIPTION, SITE_NOM, SITE_URL } from '@/config/site'

const inter = Inter({ subsets: ['latin'] })

const titre = `${SITE_NOM} : cherchez votre appartement à plusieurs`

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: titre, template: `%s | ${SITE_NOM}` },
  description: SITE_DESCRIPTION,
  openGraph: { type: 'website', locale: 'fr_FR', siteName: SITE_NOM, title: titre, description: SITE_DESCRIPTION },
  twitter: { card: 'summary_large_image' },
}

// Évite de montrer l'accueil public à une personne connectée pendant la vérification de sa session
const MASQUER_ACCUEIL = "try{if(localStorage.getItem('currentProjectId'))document.documentElement.classList.add('deja-connecte')}catch(e){}"

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body className={inter.className}>
        <script dangerouslySetInnerHTML={{ __html: MASQUER_ACCUEIL }} />
        <ThemeProvider>
          <AuthProvider>
            <ProjectProvider>
              <AuthGuard>
                <ConditionalLayout>
                  {children}
                </ConditionalLayout>
              </AuthGuard>
            </ProjectProvider>
          </AuthProvider>
          <ToastProvider />
        </ThemeProvider>
      </body>
    </html>
  )
}
