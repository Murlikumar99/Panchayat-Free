import React from 'react';
import Link from 'next/link';
import { X } from 'lucide-react';
import { PrimeLoadingSpinner } from '@/components/PrimeLoadingSpinner';

export default function Loading() {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#00050d]"
    >
      {/* Top-Left Close Button matching Prime Video loading screen */}
      <div className="absolute left-4 top-4 sm:left-6 sm:top-6">
        <Link
          href="/"
          aria-label="Close"
          className="flex h-10 w-10 items-center justify-center rounded-full text-white/90 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-6 w-6" strokeWidth={1.9} />
        </Link>
      </div>

      {/* Centered Black Stage Band with Circular White-Gradient Ring Spinner */}
      <div className="flex w-full items-center justify-center bg-black py-24">
        <PrimeLoadingSpinner size={56} strokeWidth={4.5} label="Loading video" />
      </div>
    </div>
  );
}
