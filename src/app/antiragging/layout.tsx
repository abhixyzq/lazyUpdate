import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Anti-Ragging Helpline (1800-180-5522) & UGC Affidavit',
  description:
    '24x7 National Anti-Ragging Helpline (1800-180-5522), Police (112), Women Helpline (1091), and official UGC Anti-Ragging Affidavit portal (antiragging.in) on Lazy PU.',
  alternates: { canonical: '/antiragging/' },
  keywords: [
    'Anti Ragging Helpline 1800-180-5522',
    'UGC Anti Ragging Affidavit',
    'Patna University Anti Ragging',
  ],
};

export default function AntiRaggingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
