'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface RevenueImpactChartProps {
  data: Array<{ restaurant: string; revenue: number; orders: number }>;
}

export function RevenueImpactChart({ data }: RevenueImpactChartProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Revenue by Restaurant</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="restaurant" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="revenue" fill="#8B5CF6" name="Revenue (₹)" />
            <Bar dataKey="orders" fill="#06B6D4" name="Total Orders" />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
