'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DemoToolsDrawer } from '@/components/admin/DemoToolsDrawer';
import { KPIDashboard } from '@/components/admin/KPIDashboard';
import { statusLabel, statusTone } from '@/lib/status-label';

interface AdminDashboardProps {
  stats: {
    totalDrops: number;
    activeDrops: number;
    totalRestaurants: number;
    totalCampuses: number;
  };
  recentEvents: Array<{
    id: string;
    type: string;
    timestamp?: Date | string;
    createdAt?: Date | string;
    payload?: any;
    // Events like "drops_listed" have no drop.
    drop: {
      name: string;
      status: string;
    } | null;
  }>;
}

export function AdminDashboard({ stats: initialStats, recentEvents: initialEvents }: AdminDashboardProps) {
  const [showDemoTools, setShowDemoTools] = useState(false);
  const [stats, setStats] = useState(initialStats);
  const [recentEvents, setRecentEvents] = useState(initialEvents);
  const [loading, setLoading] = useState(true);

  // Fetch real stats on mount
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await fetch('/api/admin/stats');
        if (response.ok) {
          const data = await response.json();
          setStats(data.stats);
          setRecentEvents(data.recentEvents);
        }
      } catch (error) {
        console.error('Failed to fetch admin stats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  return (
    <main className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div className="min-w-0">
            <span className="eyebrow">Operations</span>
            <h1 className="font-heading text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-800 mt-1">Admin <span className="grad-text">dashboard</span></h1>
            <p className="text-gray-600 mt-2">System monitoring and management</p>
          </div>
          <Button
            variant="primary"
            onClick={() => setShowDemoTools(true)}
          >
            🛠️ Demo Tools
          </Button>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-6 mb-8">
          <Card>
            <CardContent className="p-1 sm:p-2">
              <div className="text-sm text-gray-600 mb-1">Total Drops</div>
              <div className="font-heading text-2xl sm:text-3xl font-extrabold text-gray-900">{stats.totalDrops}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-1 sm:p-2">
              <div className="text-sm text-gray-600 mb-1">Active Drops</div>
              <div className="font-heading text-2xl sm:text-3xl font-extrabold text-primary-600">{stats.activeDrops}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-1 sm:p-2">
              <div className="text-sm text-gray-600 mb-1">Restaurants</div>
              <div className="font-heading text-2xl sm:text-3xl font-extrabold text-gray-900">{stats.totalRestaurants}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-1 sm:p-2">
              <div className="text-sm text-gray-600 mb-1">Campuses</div>
              <div className="font-heading text-2xl sm:text-3xl font-extrabold text-gray-900">{stats.totalCampuses}</div>
            </CardContent>
          </Card>
        </div>

        {/* KPI Dashboard */}
        <KPIDashboard />

        {/* Recent Events */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle>Recent Events</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentEvents.length === 0 ? (
                <div className="text-center py-8 text-gray-600">No events yet</div>
              ) : (
                recentEvents.map((event) => (
                  <div
                    key={event.id}
                    className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg"
                  >
                    <Badge variant="default" className="shrink-0">{event.type.replace(/_/g, ' ')}</Badge>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-gray-900 truncate">
                        {event.drop?.name ?? event.type.replace(/_/g, ' ')}
                      </div>
                      <div className="text-xs text-gray-600 mt-1">
                        {new Date(event.timestamp ?? event.createdAt ?? Date.now()).toLocaleString()}
                      </div>
                    </div>
                    {event.drop && (
                      <Badge variant={statusTone(event.drop.status)} className="shrink-0 whitespace-nowrap">
                        {statusLabel(event.drop.status)}
                      </Badge>
                    )}
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Demo Tools Drawer */}
      {showDemoTools && (
        <DemoToolsDrawer onClose={() => setShowDemoTools(false)} />
      )}
    </main>
  );
}
