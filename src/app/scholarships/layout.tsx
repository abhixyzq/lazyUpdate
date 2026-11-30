import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Bihar & Patna University Scholarships (Post Matric, Kanya Utthan & NSP)',
  description:
    'Explore Bihar Post Matric Scholarship, Mukhyamantri Kanya Utthan Yojana (₹50,000), and National Scholarship Portal (NSP) links for Patna University students.',
  alternates: { canonical: '/scholarships/' },
  keywords: [
    'Patna University Scholarship',
    'Bihar Post Matric Scholarship',
    'Kanya Utthan Yojana Graduation',
  ],
};

export default function ScholarshipsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
