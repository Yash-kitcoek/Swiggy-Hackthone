import { Suspense } from 'react';
import { ResearchDashboard } from '@/components/research/ResearchDashboard';

export const dynamic = 'force-dynamic';

export default function ResearchPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ResearchDashboard />
    </Suspense>
  );
}
