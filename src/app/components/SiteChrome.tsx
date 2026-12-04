'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { isAdminPath } from '@/src/lib/admin-path';

interface SiteChromeProps {
  header: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}

export default function SiteChrome({ header, footer, children }: SiteChromeProps) {
  const pathname = usePathname();

  if (isAdminPath(pathname)) {
    return <div className="flex-1">{children}</div>;
  }

  return (
    <>
      {header}
      <div className="flex-1">{children}</div>
      {footer}
    </>
  );
}
