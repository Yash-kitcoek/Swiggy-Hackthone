'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';

interface PilotSimulatorProps {
  onClose: () => void;
}

interface SimulationResult {
  totalStudents: number;
  dropsCreated: number;
  successfulDrops: number;
  totalGMV: number;
  avgSavingsPerStudent: number;
  estimatedROI: number;
}

export function PilotSimulator({ onClose }: PilotSimulatorProps) {
  const [campusSize, setCampusSize] = useState('5000');
  const [adoptionRate, setAdoptionRate] = useState('20');
  const [avgOrdersPerWeek, setAvgOrdersPerWeek] = useState('2');
  const [weeksDuration, setWeeksDuration] = useState('4');
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [simulating, setSimulating] = useState(false);

  const runSimulation = async () => {
    setSimulating(true);
    
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    const students = parseInt(campusSize) * (parseInt(adoptionRate) / 100);
    const totalOrders = students * parseInt(avgOrdersPerWeek) * parseInt(weeksDuration);
    const dropsCreated = Math.ceil(totalOrders / 8); // Avg 8 people per drop
    const successfulDrops = Math.floor(dropsCreated * 0.75); // 75% success rate
    const avgOrderValue = 350;
    const totalGMV = totalOrders * avgOrderValue;
    const savingsPerOrder = 25; // ₹25 average savings per order
    const avgSavingsPerStudent = savingsPerOrder * parseInt(avgOrdersPerWeek) * parseInt(weeksDuration);
    
    // ROI calculation (platform fee 5% of GMV)
    const platformRevenue = totalGMV * 0.05;
    const operationsCost = dropsCreated * 50; // ₹50 per drop operations cost
    const estimatedROI = ((platformRevenue - operationsCost) / operationsCost) * 100;

    setResult({
      totalStudents: Math.floor(students),
      dropsCreated,
      successfulDrops,
      totalGMV,
      avgSavingsPerStudent,
      estimatedROI,
    });

    setSimulating(false);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black bg-opacity-50 transition-opacity"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="absolute left-1/2 top-1/2 transform -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Pilot Simulator</CardTitle>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </CardHeader>
          <CardContent>
            {/* Input Parameters */}
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Campus Size (Students)
                </label>
                <Input
                  type="number"
                  value={campusSize}
                  onChange={(e) => setCampusSize(e.target.value)}
                  placeholder="5000"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Adoption Rate (%)
                </label>
                <Input
                  type="number"
                  value={adoptionRate}
                  onChange={(e) => setAdoptionRate(e.target.value)}
                  placeholder="20"
                  min="1"
                  max="100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Avg Orders Per Student Per Week
                </label>
                <Input
                  type="number"
                  value={avgOrdersPerWeek}
                  onChange={(e) => setAvgOrdersPerWeek(e.target.value)}
                  placeholder="2"
                  step="0.5"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Pilot Duration (Weeks)
                </label>
                <Input
                  type="number"
                  value={weeksDuration}
                  onChange={(e) => setWeeksDuration(e.target.value)}
                  placeholder="4"
                />
              </div>
            </div>

            {/* Run Button */}
            <Button
              variant="primary"
              size="lg"
              fullWidth
              onClick={runSimulation}
              disabled={simulating}
            >
              {simulating ? 'Simulating...' : '🎮 Run Simulation'}
            </Button>

            {/* Results */}
            {result && (
              <div className="mt-6 space-y-3">
                <h3 className="font-semibold text-gray-900 mb-3">
                  Projected Results
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <div className="text-sm text-blue-600 mb-1">Active Students</div>
                    <div className="text-2xl font-bold text-blue-900">
                      {result.totalStudents.toLocaleString()}
                    </div>
                  </div>
                  <div className="p-4 bg-green-50 rounded-lg">
                    <div className="text-sm text-green-600 mb-1">Total GMV</div>
                    <div className="text-2xl font-bold text-green-900">
                      ₹{(result.totalGMV / 100000).toFixed(1)}L
                    </div>
                  </div>
                  <div className="p-4 bg-purple-50 rounded-lg">
                    <div className="text-sm text-purple-600 mb-1">Drops Created</div>
                    <div className="text-2xl font-bold text-purple-900">
                      {result.dropsCreated.toLocaleString()}
                    </div>
                  </div>
                  <div className="p-4 bg-orange-50 rounded-lg">
                    <div className="text-sm text-orange-600 mb-1">Success Rate</div>
                    <div className="text-2xl font-bold text-orange-900">
                      {((result.successfulDrops / result.dropsCreated) * 100).toFixed(0)}%
                    </div>
                  </div>
                  <div className="p-4 bg-pink-50 rounded-lg">
                    <div className="text-sm text-pink-600 mb-1">Avg Savings/Student</div>
                    <div className="text-2xl font-bold text-pink-900">
                      ₹{result.avgSavingsPerStudent}
                    </div>
                  </div>
                  <div className="p-4 bg-cyan-50 rounded-lg">
                    <div className="text-sm text-cyan-600 mb-1">Estimated ROI</div>
                    <div className="text-2xl font-bold text-cyan-900">
                      {result.estimatedROI.toFixed(0)}%
                    </div>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
