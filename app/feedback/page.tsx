import { Suspense } from 'react';
import { GeneralFeedbackForm } from '@/components/student/GeneralFeedbackForm';

export default function FeedbackPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <main className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-2xl mx-auto px-4">
          <div className="mb-6">
            <span className="eyebrow">Feedback</span>
            <h1 className="font-heading text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-800 mt-1">Share your <span className="grad-text">feedback</span></h1>
            <p className="text-gray-600 mt-2">
              Help us improve Swiggy Squad by sharing your experience
            </p>
          </div>
          
          <GeneralFeedbackForm />
        </div>
      </main>
    </Suspense>
  );
}
