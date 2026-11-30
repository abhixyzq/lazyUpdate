import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Patna University SGPA & CGPA Calculator (NEP CBCS)',
  description:
    'Calculate your Patna University semester SGPA, CGPA, and percentage accurately using the official NEP 4-Year CBCS 10-point grading system.',
  alternates: { canonical: '/sgpa/' },
  keywords: [
    'Patna University SGPA Calculator',
    'PU CGPA Calculator',
    'Patna University Grading System',
  ],
};

export default function SgpaLayout({ children }: { children: React.ReactNode }) {
  return children;
}
