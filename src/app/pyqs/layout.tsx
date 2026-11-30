import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Patna University Previous Year Question Papers (PU PYQs PDF)',
  description:
    'Download Patna University Previous Year Question Papers (PYQs) for B.A, B.Sc, B.Com, BCA, BBA, and Semester 1–8 exams on Lazy PU.',
  alternates: { canonical: '/pyqs/' },
  keywords: [
    'Patna University Previous Year Question Papers',
    'PU PYQs PDF',
    'Patna University Question Paper',
    'PU UG Question Papers',
  ],
};

export default function PyqsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
