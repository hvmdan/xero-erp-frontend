import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '@/providers/ThemeProvider';
import type { MonthlySalesPoint } from '@/lib/api/dashboard';

function useChartTheme() {
  const { theme } = useTheme();
  return {
    axis: theme === 'dark' ? '#94a3b8' : '#64748b',
    grid: theme === 'dark' ? '#1e293b' : '#e8ecf3',
    tooltipBg: theme === 'dark' ? '#111827' : '#ffffff',
    tooltipBorder: theme === 'dark' ? '#334155' : '#e2e8f0',
    tooltipText: theme === 'dark' ? '#f1f5f9' : '#0f172a',
  };
}

function tooltipStyle(theme: ReturnType<typeof useChartTheme>) {
  return {
    backgroundColor: theme.tooltipBg,
    border: `1px solid ${theme.tooltipBorder}`,
    borderRadius: 10,
    fontSize: 12,
    color: theme.tooltipText,
    boxShadow: '0 8px 24px rgba(15,23,42,0.12)',
  };
}

/** Monthly sales totals rendered as a soft gradient area chart. */
export function MonthlySalesChart({ data }: { data: MonthlySalesPoint[] }) {
  const theme = useChartTheme();
  return (
    <ResponsiveContainer width="100%" height={240}>
      <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
        <defs>
          <linearGradient id="monthlySalesFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6366f1" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme.grid} />
        <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: theme.axis, fontSize: 11 }} />
        <YAxis tickLine={false} axisLine={false} tick={{ fill: theme.axis, fontSize: 11 }} width={52} />
        <Tooltip contentStyle={tooltipStyle(theme)} formatter={(value) => Number(value).toLocaleString()} />
        <Area
          type="monotone"
          dataKey="total"
          name="Sales"
          stroke="#6366f1"
          strokeWidth={2}
          fill="url(#monthlySalesFill)"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

/** Monthly sales totals rendered as bars. */
export function MonthlySalesBarChart({ data }: { data: MonthlySalesPoint[] }) {
  const theme = useChartTheme();
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme.grid} />
        <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: theme.axis, fontSize: 11 }} />
        <YAxis tickLine={false} axisLine={false} tick={{ fill: theme.axis, fontSize: 11 }} width={52} />
        <Tooltip contentStyle={tooltipStyle(theme)} cursor={{ fill: theme.grid, opacity: 0.4 }} />
        <Bar dataKey="total" name="Sales" fill="#6366f1" radius={[4, 4, 0, 0]} maxBarSize={42} />
      </BarChart>
    </ResponsiveContainer>
  );
}
