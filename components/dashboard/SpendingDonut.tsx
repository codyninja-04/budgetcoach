'use client';

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { BudgetGroup, BUDGET_GROUPS } from '@/lib/types';
import { formatSGD } from '@/lib/finance';

// Spend by budget group as a donut. We roll the 21 fine categories up into the six
// groups so the chart stays readable; the colours match the budget bars above it so
// the eye connects the two views. Total sits in the middle of the ring.
export default function SpendingDonut({ byGroup }: { byGroup: Record<BudgetGroup, number> }) {
  const data = BUDGET_GROUPS.map((g) => ({
    name: g.label,
    value: Math.round((byGroup[g.group] ?? 0) * 100) / 100,
    color: g.color,
  })).filter((d) => d.value > 0);

  const total = data.reduce((s, d) => s + d.value, 0);

  if (data.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center text-sm text-muted">
        No spending logged yet this month.
      </div>
    );
  }

  return (
    <div className="relative h-56">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius={62}
            outerRadius={90}
            paddingAngle={2}
            stroke="none"
          >
            {data.map((d) => (
              <Cell key={d.name} fill={d.color} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value: number, name: string) => [formatSGD(value), name]}
            contentStyle={{
              borderRadius: 12,
              border: '1px solid #D1FAE5',
              fontSize: 13,
            }}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xs text-muted">This month</span>
        <span className="text-xl font-bold tabular text-ink">{formatSGD(total, false)}</span>
      </div>
    </div>
  );
}
