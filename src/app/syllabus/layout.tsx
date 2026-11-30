import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Patna University Syllabus (NEP 4-Year CBCS & Vocational Sem 1–8)',
  description:
    'Complete Patna University syllabus for B.A, B.Sc, B.Com, BCA, BBA, Biotechnology, and Mass Communication (Semester 1 to 8). Unit-wise topics, credits, and PDFs on Lazy PU.',
  alternates: { canonical: '/syllabus/' },
  keywords: [
    'Patna University Syllabus',
    'PU Syllabus PDF',
    'Patna University NEP 4 Year Syllabus',
    'Patna University CBCS Syllabus',
    'Patna University BCA BBA Syllabus',
  ],
};

export default function SyllabusLayout({ children }: { children: React.ReactNode }) {
  return children;
}
