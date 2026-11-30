import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Student Tools — Exam Photo Resizer (<50KB), PDF Maker & QR Generator',
  description:
    'Free offline student tools for Patna University exam forms: compress photo under 50KB & signature under 20KB, create PDFs with live preview, and generate QR codes.',
  alternates: { canonical: '/tools/' },
  keywords: [
    'Patna University Exam Form Photo Resizer',
    'Image Compressor 50KB 20KB',
    'Student PDF Maker',
    'QR Code Maker',
  ],
};

export default function ToolsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
