'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const router = useRouter();

  useEffect(() => {
    // Redirect to home since LayoutShell handles login screen when unauthenticated
    router.push('/');
  }, [router]);

  return (
    <div className="flex h-screen items-center justify-center bg-stone-50">
      <div className="text-center">
        <p className="text-stone-500">Mengalihkan...</p>
      </div>
    </div>
  );
}
