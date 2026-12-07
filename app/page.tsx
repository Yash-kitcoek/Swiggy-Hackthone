import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';

export default function HomePage() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-primary-50 to-primary-100 flex items-center justify-center p-4">
      <div className="max-w-4xl w-full">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-gray-900 mb-4">
            Swiggy Squad
          </h1>
          <p className="text-xl text-gray-700 mb-2">
            Your campus food squad - Order together, save more
          </p>
          <p className="text-sm text-gray-600">
            Swiggy Food for Thought 2.0 Prototype
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Student Portal */}
          <Card className="hover:shadow-xl transition-shadow">
            <CardContent className="p-8">
              <div className="mb-6">
                <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mb-4">
                  <svg className="w-8 h-8 text-primary-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                  </svg>
                </div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">
                  Student Portal
                </h2>
                <p className="text-gray-600 mb-6">
                  Browse drops, join group orders, and track your meals
                </p>
              </div>
              <Link href="/drops">
                <Button variant="primary" size="lg" fullWidth>
                  Browse Drops
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* Restaurant Portal */}
          <Card className="hover:shadow-xl transition-shadow">
            <CardContent className="p-8">
              <div className="mb-6">
                <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mb-4">
                  <svg className="w-8 h-8 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                </div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">
                  Restaurant Dashboard
                </h2>
                <p className="text-gray-600 mb-6">
                  Manage orders, validate pickup codes, and track fulfillment
                </p>
              </div>
              <Link href="/restaurant">
                <Button variant="primary" size="lg" fullWidth>
                  View Dashboard
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>

        <div className="mt-8 text-center">
          <Link href="/feedback" className="text-primary-600 hover:text-primary-700 text-sm">
            Share Feedback
          </Link>
        </div>
      </div>
    </main>
  );
}

