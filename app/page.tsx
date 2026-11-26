import { PrimeDetailApp } from '@/components/PrimeDetailApp';
import { buildPanchayatJsonLd, getSiteUrl } from '@/lib/seo';

export default function HomePage() {
  const jsonLd = buildPanchayatJsonLd(getSiteUrl());

  return (
    <>
      <script type="application/ld+json">
        {JSON.stringify(jsonLd).replace(/</g, '\\u003c')}
      </script>
      <PrimeDetailApp />
    </>
  );
}
