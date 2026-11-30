import type { Metadata } from 'next';
import { ThemeProvider } from '@/context/ThemeContext';
import { CapacitorInit } from '@/components/CapacitorInit';
import { AppUpdateModal } from '@/components/AppUpdateModal';
import { TelemetryTracker } from '@/components/TelemetryTracker';
import './globals.css';

const SITE_URL = 'https://www.lazyupdate.tech';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Lazy PU | Patna University Syllabus, PYQs, Notices, Results & Student App',
    template: '%s | Lazy PU — Patna University',
  },
  description:
    'Lazy PU is the #1 student companion app & portal for Patna University (PU Patna). Access NEP 4-Year CBCS & Vocational Syllabus (Sem 1–8), Previous Year Question Papers (PYQs), PU Notice Board, Semester Results, SGPA Calculator, Academic Calendar & Student Tools.',
  manifest: '/manifest.json',
  alternates: {
    canonical: '/',
  },
  applicationName: 'Lazy PU',
  category: 'Education',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Lazy PU',
  },
  keywords: [
    'Patna University',
    'Lazy PU',
    'PU Patna',
    'Patna University Syllabus',
    'Patna University Syllabus PDF',
    'Patna University NEP 4 Year Syllabus',
    'Patna University Previous Year Question Papers',
    'PU PYQs',
    'Patna University Notice Board',
    'Patna University Notices Today',
    'Patna University Result',
    'PU UG Result 2026',
    'PU Exam Form 2026',
    'Patna University SGPA Calculator',
    'Patna Science College',
    'Patna College',
    'B.N. College Patna',
    'Magadh Mahila College',
    'Vanijya Mahavidyalaya',
    'Patna University BCA Syllabus',
    'Patna University BBA Syllabus',
    'LazyUpdate.tech',
  ],
  authors: [{ name: 'Lazy PU Team', url: SITE_URL }],
  creator: 'Lazy PU',
  publisher: 'Lazy PU',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: SITE_URL,
    siteName: 'Lazy PU — Patna University Student Companion',
    title: 'Lazy PU | Patna University Syllabus, PYQs, Notices & Results',
    description:
      'Complete Patna University student companion: NEP 4-Year & Vocational Syllabus, Previous Year Question Papers (PYQs), University Notice Board, Results, SGPA Calculator & Tools.',
    images: [
      {
        url: '/icon.png',
        width: 512,
        height: 512,
        alt: 'Lazy PU — Patna University Student Companion App',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Lazy PU | Patna University Syllabus, PYQs, Notices & Results',
    description:
      'Patna University (PU Patna) Syllabus, PYQs, Notices, Results, SGPA Calculator & Student Tools in one ultra-fast app.',
    images: ['/icon.png'],
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#09204e',
};

const structuredData = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Lazy PU — Patna University Student Companion',
    alternateName: ['LazyPU', 'Lazy Update Patna University', 'PU Student Portal'],
    url: SITE_URL,
    description:
      'Independent student companion for Patna University (PU Patna) with NEP 4-Year & Vocational syllabus, PYQs, notices, results, SGPA calculator, and student tools.',
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE_URL}/syllabus/?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  },
  {
    '@context': 'https://schema.org',
    '@type': 'MobileApplication',
    name: 'Lazy PU — Patna University App',
    operatingSystem: 'ANDROID',
    applicationCategory: 'EducationApplication',
    url: SITE_URL,
    downloadUrl: 'https://play.google.com/store/apps/details?id=com.lazypu.app',
    installUrl: 'https://play.google.com/store/apps/details?id=com.lazypu.app',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'INR',
    },
    description:
      'Patna University student companion app for Syllabus (Sem 1-8), Previous Year Question Papers (PYQs), University Notice Board, Results, and SGPA Calculator.',
  },
];

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="mobile-web-app-capable" content="yes" />
        <link rel="icon" href="/icon.png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
      </head>
      <body className="min-h-screen bg-[#faf5ea] text-slate-900 transition-colors selection:bg-[#fde047] selection:text-[#0a2558] flex flex-col antialiased">
        <ThemeProvider>
          <TelemetryTracker />
          <CapacitorInit />
          <AppUpdateModal />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
