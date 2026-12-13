'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';

interface KPIData {
  totalJoins: number;
  totalLeaves: number;
  totalLocks: number;
  totalFulfillments: number;
  totalPickups: number;
  avgMembersPerDrop: number;
  successRate: number;
}

export function KPIDashboard() {
  const [kpis, setKpis] = useState<KPIData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchKPIs = async () => {
      try {
        const response = await fetch('/api/admin/kpis');
        if (response.ok) {
          const data = await response.json();
          setKpis(data);
        }
      } catch (error) {
        console.error('Failed to fetch KPIs:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchKPIs();
    
    // Refresh every 30 seconds
    const interval = setInterval(fetchKPIs, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-gray-600">Loading KPIs...</div>
        </CardContent>
      </Card>
    );
  }

  if (!kpis) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Key Performance Indicators</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-5 sm:gap-6">
          <div>
            <div className="text-sm text-gray-600 mb-1">Total Joins</div>
            <div className="font-heading text-2xl font-extrabold text-gray-900">{kpis.totalJoins}</div>
          </div>
          <div>
            <div className="text-sm text-gray-600 mb-1">Total Leaves</div>
            <div className="font-heading text-2xl font-extrabold text-gray-900">{kpis.totalLeaves}</div>
          </div>
          <div>
            <div className="text-sm text-gray-600 mb-1">Batches confirmed</div>
            <div className="font-heading text-2xl font-extrabold text-gray-900">{kpis.totalLocks ?? 0}</div>
          </div>
          <div>
            <div className="text-sm text-gray-600 mb-1">Batches ready / done</div>
            <div className="font-heading text-2xl font-extrabold text-gray-900">{kpis.totalFulfillments ?? 0}</div>
          </div>
          <div>
            <div className="text-sm text-gray-600 mb-1">Pickups</div>
            <div className="font-heading text-2xl font-extrabold text-gray-900">{kpis.totalPickups}</div>
          </div>
          <div>
            <div className="text-sm text-gray-600 mb-1">Avg Members/Drop</div>
            <div className="font-heading text-2xl font-extrabold text-gray-900">
              {kpis.avgMembersPerDrop.toFixed(1)}
            </div>
          </div>
          <div>
            <div className="text-sm text-gray-600 mb-1">Success Rate</div>
            <div className="font-heading text-2xl font-extrabold text-green-600">
              {kpis.successRate.toFixed(1)}%
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
