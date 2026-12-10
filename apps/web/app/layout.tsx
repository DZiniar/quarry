import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Quarry — codebase knowledge service',
  description:
    'Tree-sitter parsing, symbol-aware chunks, vector retrieval in Qdrant and grounded answers over a codebase.',
  applicationName: 'Quarry',
  openGraph: {
    title: 'Quarry — codebase knowledge service',
    description:
      'Ask your codebase. Tree-sitter parsing, embeddings and Qdrant retrieval with OpenCode answers.',
    type: 'website',
  },
};

export const viewport: Viewport = {
  themeColor: '#0b0c0e',
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
