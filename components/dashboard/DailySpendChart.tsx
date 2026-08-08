'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { formatSGD } from '@/lib/finance';

// Daily spend across the current month. Handy for spotting the weekend blowouts and
// the payday splurges at a glance. Days with nothing logged still render as gaps so
// the rhythm of a month is visible.
export default function DailySpendChart({
  data,
}: {
  data: { day: string; amount: number }[];
}) {
  const hasData = data.some((d) => d.amount > 0);
  if (!hasData) {
    return (
      <div className="flex h-40 items-center justify-center text-sm text-muted">
        Log a few expenses to see your daily pattern.
      </div>
    );
  }

  return (
    <div className="h-40">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#D1FAE5" vertical={false} />
          <XAxis
            dataKey="day"
            tick={{ fontSize: 10, fill: '#6B7280' }}
            interval={4}
            axisLine={false}
            tickLine={false}
          />
          <YAxis tick={{ fontSize: 10, fill: '#6B7280' }} axisLine={false} tickLine={false} />
          <Tooltip
            formatter={(value: number) => [formatSGD(value), 'Spent']}
            labelFormatter={(l) => `Day ${l}`}
            contentStyle={{ borderRadius: 12, border: '1px solid #D1FAE5', fontSize: 13 }}
          />
          <Bar dataKey="amount" fill="#059669" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
