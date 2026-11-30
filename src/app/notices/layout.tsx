import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Patna University Notice Board — Latest Exam, Admission & Result Updates',
  description:
    'Check the latest Patna University notices, exam schedules, UG/PG admission circulars, and form dates on the PU Notice Board by Lazy PU.',
  alternates: { canonical: '/notices/' },
  keywords: [
    'Patna University Notice',
    'Patna University Notice Board',
    'PU Patna Latest News',
    'Patna University Exam Date 2026',
    'Patna University Admission Notice',
  ],
};

export default function NoticesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
