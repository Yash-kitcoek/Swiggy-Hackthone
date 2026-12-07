import { Suspense } from 'react';
import { JudgeMode } from '@/components/judge/JudgeMode';

export default function JudgePage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <JudgeMode />
    </Suspense>
  );
}
