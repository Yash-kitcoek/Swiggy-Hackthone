'use client';

import { useState } from 'react';
import { Button } from '../ui/Button';
import { TextArea } from '../ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';

interface FeedbackFormProps {
  membershipId: string;
  onSuccess?: () => void;
}

export function FeedbackForm({ membershipId, onSuccess }: FeedbackFormProps) {
  const [rating, setRating] = useState(0);
  const [issueType, setIssueType] = useState<string>('none');
  const [comment, setComment] = useState('');
  const [wouldOrderAnyway, setWouldOrderAnyway] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (rating === 0) {
      setError('Please select a rating');
      return;
    }

    if (!wouldOrderAnyway) {
      setError('Please answer if you would have ordered anyway');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          membershipId,
          rating,
          issueType: issueType === 'none' ? undefined : issueType,
          comment: comment || undefined,
          wouldOrderAnyway,
        }),
      });

      const data = await res.json();

      if (data.success) {
        setSuccess(true);
        if (onSuccess) onSuccess();
      } else {
        setError(data.error || 'Failed to submit feedback');
      }
    } catch (err) {
      setError('Error submitting feedback');
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-success-100 mb-4">
            <svg className="h-8 w-8 text-success-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Thank You!</h3>
          <p className="text-gray-600">Your feedback helps us improve Campus Table.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>How was your experience?</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Rating */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Overall Rating
            </label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="focus:outline-none transition-transform hover:scale-110"
                >
                  <svg
                    className={`h-10 w-10 ${
                      star <= rating ? 'text-yellow-400 fill-current' : 'text-gray-300'
                    }`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
                    />
                  </svg>
                </button>
              ))}
            </div>
          </div>

          {/* Issue Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Any Issues? (Optional)
            </label>
            <select
              value={issueType}
              onChange={(e) => setIssueType(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="none">No issues</option>
              <option value="late">Food arrived late</option>
              <option value="wrong_item">Wrong item</option>
              <option value="missing_item">Missing item</option>
              <option value="quality">Food quality issue</option>
              <option value="other">Other</option>
            </select>
          </div>

          {/* Comment */}
          <TextArea
            label="Additional Comments (Optional)"
            placeholder="Tell us more about your experience..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
          />

          {/* Cannibalisation Question */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Would you have ordered food today anyway? *
            </label>
            <div className="space-y-2">
              {[
                { value: 'yes', label: 'Yes, I would have ordered from somewhere else' },
                { value: 'no', label: 'No, I only ordered because of this group drop' },
                { value: 'unsure', label: "I'm not sure" },
              ].map((option) => (
                <label key={option.value} className="flex items-center">
                  <input
                    type="radio"
                    name="wouldOrderAnyway"
                    value={option.value}
                    checked={wouldOrderAnyway === option.value}
                    onChange={(e) => setWouldOrderAnyway(e.target.value)}
                    className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300"
                  />
                  <span className="ml-3 text-sm text-gray-700">{option.label}</span>
                </label>
              ))}
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <p className="text-red-800 text-sm">{error}</p>
            </div>
          )}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={submitting}
            disabled={rating === 0 || !wouldOrderAnyway}
          >
            Submit Feedback
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
