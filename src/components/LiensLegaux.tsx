import Link from 'next/link';
import { PAGES_LEGALES } from '@/config/site';

export function LiensLegaux({ className = '' }: { className?: string }) {
  return (
    <nav aria-label="Informations légales" className={`flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm ${className}`}>
      {PAGES_LEGALES.map(({ href, titre }) => (
        <Link key={href} href={href} className="underline hover:no-underline">{titre}</Link>
      ))}
    </nav>
  );
}
