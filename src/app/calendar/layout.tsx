import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Patna University Academic Calendar & Holidays 2026',
  description:
    'View Patna University 2026 academic calendar, gazetted holidays, exam months, and semester schedule on Lazy PU.',
  alternates: { canonical: '/calendar/' },
  keywords: [
    'Patna University Academic Calendar',
    'Patna University Holiday List 2026',
    'PU Patna Calendar',
  ],
};

export default function CalendarLayout({ children }: { children: React.ReactNode }) {
  return children;
}
