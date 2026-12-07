'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface DropSuccessChartProps {
  data: Array<{ status: string; count: number }>;
}

export function DropSuccessChart({ data }: DropSuccessChartProps) {
  const chartData = data.map(item => ({
    name: item.status,
    count: item.count,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Drops by Status</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="count" fill="#3B82F6" name="Number of Drops" />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
