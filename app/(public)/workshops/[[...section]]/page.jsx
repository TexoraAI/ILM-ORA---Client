import { notFound } from 'next/navigation';
import Client from '../client';

export const dynamic = 'force-dynamic';

const SECTIONS = ['catalog', 'details', 'register', 'confirmation', 'watch', 'dashboard', 'feedback', 'login'];

export function generateMetadata({ params }) {
  // Sub-pages still show sample data, so keep them out of Google for now
  if (params.section) {
    return { title: 'Workshops | ILM ORA', robots: { index: false, follow: true } };
  }
  return {
    alternates: { canonical: 'https://ilmora.texora.ai/workshops' },
    title: 'Explore Live and On-Demand Workshops | ILM ORA',
    description:
      'Browse live and on-demand workshops in AI, development, design, marketing, business and leadership. Search, filter and register in minutes.',
  };
}

export default function Page({ params }) {
  if (params.section && !SECTIONS.includes(params.section[0])) notFound();
  return <Client />;
}