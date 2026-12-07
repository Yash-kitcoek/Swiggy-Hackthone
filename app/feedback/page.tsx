import { Suspense } from 'react';
import { GeneralFeedbackForm } from '@/components/student/GeneralFeedbackForm';

export default function FeedbackPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <main className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-2xl mx-auto px-4">
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-gray-900">Share Your Feedback</h1>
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
