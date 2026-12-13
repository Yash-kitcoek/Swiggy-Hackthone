'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { PilotSimulator } from '@/components/research/PilotSimulator';
import { DropSuccessChart } from '@/components/research/DropSuccessChart';
import { ParticipationChart } from '@/components/research/ParticipationChart';
import { RevenueImpactChart } from '@/components/research/RevenueImpactChart';

export function ResearchDashboard() {
  const [showSimulator, setShowSimulator] = useState(false);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const response = await fetch('/api/research/analytics');
        if (response.ok) {
          const data = await response.json();
          setAnalytics(data);
        }
      } catch (error) {
        console.error('Failed to fetch analytics:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, []);

  return (
    <main className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div className="min-w-0">
            <span className="eyebrow">Research</span>
            <h1 className="font-heading text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-800 mt-1">Research &amp; <span className="grad-text">pilot model</span></h1>
            <p className="text-gray-600 mt-2">
              Business intelligence and pilot simulation tools
            </p>
            <p className="text-sm text-orange-600 font-medium mt-1">
              ⚠️ Note: This dashboard shows SIMULATED/SEEDED demo data - not real survey results
            </p>
          </div>
          <Button
            variant="primary"
            onClick={() => setShowSimulator(true)}
          >
            🎮 Launch Simulator
          </Button>
        </div>

        {loading ? (
          <Card>
            <CardContent className="p-1 sm:p-2">
              <div className="text-center text-gray-600">Loading analytics...</div>
            </CardContent>
          </Card>
        ) : !analytics ? (
          <Card>
            <CardContent className="p-1 sm:p-2">
              <div className="text-center text-gray-600">
                No analytics data available
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {/* Key Metrics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-6">
              <Card>
                <CardContent className="p-1 sm:p-2">
                  <div className="text-sm text-gray-600 mb-1">Total GMV</div>
                  <div className="text-2xl font-bold text-gray-900">
                    ₹{analytics.totalGMV?.toLocaleString() || 0}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-1 sm:p-2">
                  <div className="text-sm text-gray-600 mb-1">Avg Order Value</div>
                  <div className="text-2xl font-bold text-gray-900">
                    ₹{analytics.avgOrderValue?.toFixed(0) || 0}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-1 sm:p-2">
                  <div className="text-sm text-gray-600 mb-1">Success Rate</div>
                  <div className="text-2xl font-bold text-green-600">
                    {analytics.successRate?.toFixed(1) || 0}%
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-1 sm:p-2">
                  <div className="text-sm text-gray-600 mb-1">Total Students</div>
                  <div className="text-2xl font-bold text-gray-900">
                    {analytics.totalStudents || 0}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Charts */}
            <DropSuccessChart data={analytics.dropsByStatus || []} />
            <ParticipationChart data={analytics.participationTrend || []} />
            <RevenueImpactChart data={analytics.revenueByRestaurant || []} />

            {/* Insights */}
            <Card>
              <CardHeader>
                <CardTitle>Key Insights</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <h3 className="font-semibold text-blue-900 mb-2">
                      💡 Demand Consolidation (Illustrative)
                    </h3>
                    <p className="text-sm text-blue-800">
                      Grouping orders may reduce delivery cost per person -  
                      actual savings <strong>to be validated by campus research</strong>
                    </p>
                  </div>
                  <div className="p-4 bg-green-50 rounded-lg">
                    <h3 className="font-semibold text-green-900 mb-2">
                      📊 Average order value (seeded demo data)
                    </h3>
                    <p className="text-sm text-green-800">
                      Drops in this demo average <strong>₹{analytics.avgOrderValue?.toFixed(0) || 0}</strong>{' '}
                      per order. Typical individual order value: PLACEHOLDER - replace with survey data.
                    </p>
                  </div>
                  <div className="p-4 bg-purple-50 rounded-lg">
                    <h3 className="font-semibold text-purple-900 mb-2">
                      🎯 Restaurant win (hypothesis, not yet tested)
                    </h3>
                    <p className="text-sm text-purple-800">
                      Batched orders improve kitchen efficiency and reduce per-order costs
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Pilot Simulator */}
      {showSimulator && (
        <PilotSimulator onClose={() => setShowSimulator(false)} />
      )}
    </main>
  );
}
