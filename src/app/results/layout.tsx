import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Patna University Result 2026 — UG, PG & Vocational Semester Results',
  description:
    'Check Patna University (PU Patna) UG, PG, and Vocational semester exam results, marksheets, and direct Samarth result links on Lazy PU.',
  alternates: { canonical: '/results/' },
  keywords: [
    'Patna University Result',
    'PU Result 2026',
    'Patna University UG Result',
    'Patna University Semester Result',
  ],
};

export default function ResultsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
