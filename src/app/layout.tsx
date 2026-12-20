import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Gyan Khosh | Daily UPSC CSE Study Intelligence & AI Mentor',
  description: 'Gyan Khosh — real-time, AI-powered daily current affairs mapped to the official UPSC CSE syllabus, Prelims concepts, Mains frameworks, and verified PYQs.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-paper-50 text-navy-900 selection:bg-teal-100 selection:text-teal-900">
        {children}
      </body>
    </html>
  );
}
