import React from 'react';
import { DollarSign, TrendingUp, FileText, Plus } from 'lucide-react';
import { useAppContext } from '../store/AppContext';
import { Button } from './ui/Button';
import { AreaChart, Area, XAxis, Tooltip, ResponsiveContainer } from 'recharts';

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  subtext: string;
}

const StatCard: React.FC<StatCardProps> = ({ icon, label, value, subtext }) => (
  <div className="bg-surfaceHigh border border-border rounded-card p-5 flex flex-col gap-4">
    <div className="flex items-center gap-3">
      <div className="p-2 bg-overlay rounded-lg text-textMuted shrink-0 border border-border">
        {icon}
      </div>
      <span className="text-[10px] font-bold text-textFaint uppercase tracking-widest">{label}</span>
    </div>
    <div>
      <div className="text-2xl font-bold text-textMain tracking-tight">{value}</div>
      <div className="text-xs text-textMuted mt-0.5">{subtext}</div>
    </div>
  </div>
);

export const Dashboard: React.FC = () => {
  const { history, settings, createNewBill } = useAppContext();
  const [timeRange, setTimeRange] = React.useState<'7d' | '30d' | 'all'>('30d');

  const filteredHistory = history.filter(bill => {
    if (timeRange === 'all') return true;
    const billDate = new Date(bill.date);
    const now = new Date();
    const diffDays = (now.getTime() - billDate.getTime()) / (1000 * 3600 * 24);
    return diffDays <= (timeRange === '7d' ? 7 : 30);
  });

  const recentBills = [...filteredHistory].slice(0, 10).reverse();

  const chartData = recentBills.map(bill => {
    const total = bill.tasks.reduce((s, t) => s + t.costs.reduce((cs, c) => cs + c.quantity * c.unitCost, 0), 0);
    return {
      name: new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(new Date(bill.date)),
      total,
    };
  });

  const totalEarnings = filteredHistory.reduce((acc, bill) =>
    acc + bill.tasks.reduce((b, t) => b + t.costs.reduce((c, co) => c + co.quantity * co.unitCost, 0), 0), 0);
  const avgPerBill = filteredHistory.length > 0 ? (totalEarnings / filteredHistory.length).toFixed(2) : '0.00';
  const mostRecent = chartData.length > 0 ? chartData[chartData.length - 1].total : 0;

  const fourWeeksAgo = new Date();
  fourWeeksAgo.setDate(fourWeeksAgo.getDate() - 28);
  const monthlyEarnings = history
    .filter(b => new Date(b.date) >= fourWeeksAgo)
    .reduce((acc, bill) => acc + bill.tasks.reduce((b, t) => b + t.costs.reduce((c, co) => c + co.quantity * co.unitCost, 0), 0), 0);

  const sym = settings.currencySymbol;

  return (
    <div className="flex flex-col gap-8 w-full pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border">
        <div>
          <h1 className="text-2xl font-bold text-textMain tracking-tight">Dashboard</h1>
          <p className="text-sm text-textMuted mt-0.5">Your billing performance at a glance</p>
        </div>
        <Button variant="primary" size="md" icon={<Plus className="w-4 h-4" />} onClick={createNewBill}>
          New Bill
        </Button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <StatCard icon={<DollarSign className="w-4 h-4" />} label="Monthly Revenue" value={`${sym}${monthlyEarnings.toFixed(2)}`} subtext="Past 4 weeks" />
        <StatCard icon={<DollarSign className="w-4 h-4" />} label="Filtered Revenue" value={`${sym}${totalEarnings.toFixed(2)}`} subtext={`Based on ${timeRange} range`} />
        <StatCard icon={<TrendingUp className="w-4 h-4" />} label="Avg. Per Bill" value={`${sym}${avgPerBill}`} subtext="Revenue efficiency" />
        <StatCard icon={<FileText className="w-4 h-4" />} label="Volume" value={`${filteredHistory.length} Bills`} subtext="Project throughput" />
      </div>

      {/* Chart */}
      <div className="flex flex-col bg-surfaceHigh border border-border rounded-card overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between px-5 py-4 border-b border-border gap-3">
          <div>
            <h3 className="text-sm font-semibold text-textMain flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-textMuted" />
              Earnings Trend
            </h3>
            <div className="flex gap-1.5 mt-2">
              {(['7d', '30d', 'all'] as const).map((range) => (
                <button
                  key={range}
                  onClick={() => setTimeRange(range)}
                  className={`text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded transition-colors ${timeRange === range
                      ? 'bg-textMain text-black'
                      : 'bg-overlay text-textMuted hover:text-textMain hover:bg-surfaceHigh border border-border'
                    }`}
                >
                  {range === 'all' ? 'All Time' : range.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col items-start sm:items-end">
            <span className="text-[10px] font-bold text-textFaint uppercase tracking-widest">Latest</span>
            <span className="text-lg font-bold text-textMain">{sym}{mostRecent.toFixed(2)}</span>
          </div>
        </div>

        <div className="px-5 pt-4 pb-5 h-64">
          <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
            <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f0f0f0" stopOpacity={0.12} />
                  <stop offset="95%" stopColor="#f0f0f0" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="name"
                axisLine={false} tickLine={false}
                tick={{ fill: '#555555', fontSize: 11, fontWeight: 600 }} dy={10}
              />
              <Tooltip
                contentStyle={{ backgroundColor: '#1c1c1c', border: '1px solid #363636', borderRadius: '10px', fontSize: '12px', padding: '8px 12px', boxShadow: '0 8px 32px rgba(0,0,0,0.7)' }}
                itemStyle={{ color: '#f0f0f0', fontWeight: 600 }}
                labelStyle={{ color: '#909090', marginBottom: '2px', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.06em' }}
                cursor={{ stroke: '#363636', strokeWidth: 1 }}
                formatter={(v: unknown) => [`${sym}${Number(v).toFixed(2)}`, 'Revenue']}
              />
              <Area
                type="monotone" dataKey="total"
                stroke="#f0f0f0" strokeWidth={1.5}
                fillOpacity={1} fill="url(#grad)"
                dot={false}
                activeDot={{ r: 4, fill: '#f0f0f0', stroke: '#000', strokeWidth: 2 }}
                animationDuration={700}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
