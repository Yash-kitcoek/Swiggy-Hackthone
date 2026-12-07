'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';

interface ParticipationChartProps {
  data: Array<{ date: string; joins: number; leaves: number }>;
}

export function ParticipationChart({ data }: ParticipationChartProps) {
  const chartData = data.map(item => ({
    date: format(new Date(item.date), 'MMM dd'),
    joins: item.joins,
    leaves: item.leaves,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Participation Trend</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line
              type="monotone"
              dataKey="joins"
              stroke="#10B981"
              name="Joins"
              strokeWidth={2}
            />
            <Line
              type="monotone"
              dataKey="leaves"
              stroke="#EF4444"
              name="Leaves"
              strokeWidth={2}
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
