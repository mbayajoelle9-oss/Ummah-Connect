import './globals.css';
import type { ReactNode } from 'react';
import { Inter, Amiri } from 'next/font/google';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
// Police calligraphique pour les textes en arabe (page de connexion).
const amiri = Amiri({ subsets: ['arabic'], weight: ['400', '700'], variable: '--font-amiri', display: 'swap' });

export const metadata = {
  title: 'Ummah Connect',
  description: 'Gestion, communication et accompagnement des communautés',
  icons: { icon: '/logo.png', apple: '/logo.png' },
};

// Applique le thème avant l'affichage pour éviter le flash clair/sombre.
const themeScript = `try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" className={`${inter.variable} ${amiri.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body className="font-sans">{children}</body>
    </html>
  );
}
