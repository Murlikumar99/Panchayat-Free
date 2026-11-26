import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { WatchPageClient } from '@/components/WatchPageClient';

export const metadata: Metadata = {
  title: 'Watch Panchayat — Prime Video Player',
  description:
    'Stream Panchayat Season 5 or load any direct, HLS, or embed video URL in the Prime Video player.',
};

export default function WatchPage() {
  return (
    <Suspense
      fallback={
        <div
          role="status"
          aria-label="Loading video player"
          className="flex min-h-screen flex-col items-center justify-center gap-3.5 bg-[#00050d]"
        >
          <div className="relative flex h-16 w-16 items-center justify-center">
            <span
              aria-hidden="true"
              className="absolute inset-1.5 rounded-full border-[3.5px] border-white/15"
            />
            <span
              aria-hidden="true"
              className="absolute inset-1.5 animate-spin rounded-full border-[3.5px] border-transparent border-t-[#2294ff] border-r-[#66b8ff]"
            />
          </div>
          <span className="text-xs font-medium tracking-wide text-white/85">
            Loading video...
          </span>
        </div>
      }
    >
      <WatchPageClient />
    </Suspense>
  );
}
