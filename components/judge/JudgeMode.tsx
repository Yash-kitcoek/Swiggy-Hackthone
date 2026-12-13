'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export function JudgeMode() {
  const [currentView, setCurrentView] = useState<'overview' | 'walkthrough'>('overview');

  return (
    <main className="min-h-screen py-8">
      <div className="max-w-6xl mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            👨‍⚖️ Judge Mode
          </h1>
          <p className="text-lg text-gray-600">
            Swiggy Squad - Swiggy Food for Thought 2.0
          </p>
        </div>

        {/* Navigation */}
        <div className="flex justify-center gap-4 mb-8">
          <Button
            variant={currentView === 'overview' ? 'primary' : 'outline'}
            onClick={() => setCurrentView('overview')}
          >
            Overview
          </Button>
          <Button
            variant={currentView === 'walkthrough' ? 'primary' : 'outline'}
            onClick={() => setCurrentView('walkthrough')}
          >
            Guided Walkthrough
          </Button>
        </div>

        {/* Content */}
        {currentView === 'overview' ? (
          <div className="space-y-6">
            {/* Problem Statement */}
            <Card>
              <CardHeader>
                <CardTitle>🎯 Problem Statement</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700 mb-3">
                  Delivery fees on individual orders make food delivery expensive for
                  price-sensitive students. (Fee levels and their effect on ordering:
                  PLACEHOLDER - replace with survey data.)
                </p>
                <p className="text-gray-700">
                  <strong>Swiggy Squad</strong> groups orders from the same restaurant and
                  delivery time into "drops", so one delivery fee is split between everyone
                  in the drop. The saving per student is computed from each drop&apos;s own
                  price tiers and shown in its price breakdown.
                </p>
              </CardContent>
            </Card>

            {/* Solution Overview */}
            <Card>
              <CardHeader>
                <CardTitle>💡 Solution Overview</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex gap-3">
                    <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold">
                      1
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-900">Browse Active Drops</h4>
                      <p className="text-sm text-gray-600">
                        Students see upcoming group orders from popular restaurants
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <div className="flex-shrink-0 w-8 h-8 bg-green-100 rounded-full flex items-center justify-center text-green-600 font-bold">
                      2
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-900">Join & Order</h4>
                      <p className="text-sm text-gray-600">
                        Add items to cart and join the drop before cutoff time
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <div className="flex-shrink-0 w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center text-purple-600 font-bold">
                      3
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-900">Tiered Pricing</h4>
                      <p className="text-sm text-gray-600">
                        More members = lower delivery share per person, set by each drop&apos;s tiers
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <div className="flex-shrink-0 w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center text-orange-600 font-bold">
                      4
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-900">Pickup Together</h4>
                      <p className="text-sm text-gray-600">
                        Single delivery to campus, everyone picks up at scheduled time
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Key Features */}
            <Card>
              <CardHeader>
                <CardTitle>✨ Key Features Implemented</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <h4 className="font-semibold text-gray-900 mb-1">Student Experience</h4>
                    <ul className="text-sm text-gray-600 space-y-1">
                      <li>• Browse & join drops</li>
                      <li>• Real-time progress tracking</li>
                      <li>• Tiered pricing display</li>
                      <li>• Leave drop functionality</li>
                      <li>• Pickup codes</li>
                    </ul>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <h4 className="font-semibold text-gray-900 mb-1">Restaurant Dashboard</h4>
                    <ul className="text-sm text-gray-600 space-y-1">
                      <li>• Order aggregation</li>
                      <li>• Pickup code validation</li>
                      <li>• Fulfillment tracking</li>
                      <li>• Real-time updates</li>
                    </ul>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <h4 className="font-semibold text-gray-900 mb-1">Admin Tools</h4>
                    <ul className="text-sm text-gray-600 space-y-1">
                      <li>• KPI dashboard</li>
                      <li>• Demo tools drawer</li>
                      <li>• Drop merge logic</li>
                      <li>• Event tracking</li>
                    </ul>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <h4 className="font-semibold text-gray-900 mb-1">Business Intelligence</h4>
                    <ul className="text-sm text-gray-600 space-y-1">
                      <li>• Analytics & charts</li>
                      <li>• Pilot simulator</li>
                      <li>• GMV tracking</li>
                      <li>• Success metrics</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Business Impact */}
            <Card>
              <CardHeader>
                <CardTitle>📊 Business Impact</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600 mb-4">
                  Not yet measured. These will come from campus survey data and the pilot;
                  the Research page&apos;s pilot model computes them from editable inputs.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <div className="text-lg font-bold text-green-700 mb-1">Computed per drop</div>
                    <div className="text-sm text-green-700">Delivery share saving</div>
                  </div>
                  <div className="text-center p-4 bg-blue-50 rounded-lg">
                    <div className="text-lg font-bold text-blue-700 mb-1">PLACEHOLDER</div>
                    <div className="text-sm text-blue-700">Order frequency change (survey / pilot)</div>
                  </div>
                  <div className="text-center p-4 bg-purple-50 rounded-lg">
                    <div className="text-lg font-bold text-purple-700 mb-1">PLACEHOLDER</div>
                    <div className="text-sm text-purple-700">Avg order value (survey / pilot)</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Quick Links */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Link href="/drops">
                <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                  <CardContent className="p-6 text-center">
                    <div className="text-4xl mb-2">🎓</div>
                    <h3 className="font-semibold text-gray-900">Student Portal</h3>
                    <p className="text-sm text-gray-600 mt-1">Browse and join drops</p>
                  </CardContent>
                </Card>
              </Link>
              <Link href="/admin">
                <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                  <CardContent className="p-6 text-center">
                    <div className="text-4xl mb-2">🛠️</div>
                    <h3 className="font-semibold text-gray-900">Admin Dashboard</h3>
                    <p className="text-sm text-gray-600 mt-1">KPIs and demo tools</p>
                  </CardContent>
                </Card>
              </Link>
              <Link href="/restaurant">
                <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                  <CardContent className="p-6 text-center">
                    <div className="text-4xl mb-2">🍔</div>
                    <h3 className="font-semibold text-gray-900">Restaurant</h3>
                    <p className="text-sm text-gray-600 mt-1">Order fulfillment</p>
                  </CardContent>
                </Card>
              </Link>
              <Link href="/research">
                <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                  <CardContent className="p-6 text-center">
                    <div className="text-4xl mb-2">📈</div>
                    <h3 className="font-semibold text-gray-900">Research</h3>
                    <p className="text-sm text-gray-600 mt-1">Analytics & simulator</p>
                  </CardContent>
                </Card>
              </Link>
            </div>
          </div>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>🚶 Guided Walkthrough</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="p-4 bg-blue-50 rounded-lg">
                  <h3 className="font-semibold text-blue-900 mb-2">Step 1: Student Experience</h3>
                  <p className="text-sm text-blue-800 mb-3">
                    Visit <Link href="/drops" className="underline">Student Portal</Link> to browse active drops
                  </p>
                  <ul className="text-sm text-blue-700 space-y-1">
                    <li>• Click on any drop to see details</li>
                    <li>• Notice the tiered pricing (more members = lower fee)</li>
                    <li>• Click "Join This Drop" to add items</li>
                    <li>• Complete order and get pickup code</li>
                  </ul>
                </div>

                <div className="p-4 bg-green-50 rounded-lg">
                  <h3 className="font-semibold text-green-900 mb-2">Step 2: Restaurant View</h3>
                  <p className="text-sm text-green-800 mb-3">
                    Visit <Link href="/restaurant" className="underline">Restaurant Dashboard</Link> to manage orders
                  </p>
                  <ul className="text-sm text-green-700 space-y-1">
                    <li>• See aggregated order summary</li>
                    <li>• Validate pickup codes</li>
                    <li>• Track fulfillment progress</li>
                  </ul>
                </div>

                <div className="p-4 bg-purple-50 rounded-lg">
                  <h3 className="font-semibold text-purple-900 mb-2">Step 3: Admin Tools</h3>
                  <p className="text-sm text-purple-800 mb-3">
                    Visit <Link href="/admin" className="underline">Admin Dashboard</Link> for management
                  </p>
                  <ul className="text-sm text-purple-700 space-y-1">
                    <li>• View KPIs and metrics</li>
                    <li>• Click "Demo Tools" to test features</li>
                    <li>• Create sample drops</li>
                    <li>• Test drop merge functionality</li>
                  </ul>
                </div>

                <div className="p-4 bg-orange-50 rounded-lg">
                  <h3 className="font-semibold text-orange-900 mb-2">Step 4: Analytics</h3>
                  <p className="text-sm text-orange-800 mb-3">
                    Visit <Link href="/research" className="underline">Research Dashboard</Link> for insights
                  </p>
                  <ul className="text-sm text-orange-700 space-y-1">
                    <li>• View GMV and success rates</li>
                    <li>• See participation charts</li>
                    <li>• Launch pilot simulator</li>
                    <li>• Explore business projections</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </main>
  );
}
