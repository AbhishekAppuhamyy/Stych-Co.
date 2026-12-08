import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import { connection } from 'next/server';
export const metadata: Metadata = {
  title: 'stych&co | Customer Storefront',
  description: 'Customer storefront for stych&co.',
};
export default async function Layout({ children }: Readonly<{ children: ReactNode }>) {
  await connection();
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
